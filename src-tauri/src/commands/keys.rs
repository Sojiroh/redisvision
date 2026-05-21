use tauri::State;

use crate::models::{KeyInfo, KeyValue, ScanResult, StreamEntry};
use crate::state::SharedState;

#[tauri::command]
pub async fn scan_keys(
    connection_id: String,
    pattern: Option<String>,
    count: Option<u64>,
    cursor: Option<u64>,
    type_filter: Option<String>,
    state: State<'_, SharedState>,
) -> Result<ScanResult, String> {
    let mut app_state = state.lock().await;
    let conn = app_state
        .connections
        .get_mut(&connection_id)
        .ok_or("Connection not found")?;

    let pat = pattern.unwrap_or_else(|| "*".to_string());
    let cnt = count.unwrap_or(100);
    let cur = cursor.unwrap_or(0);

    let mut scan_cmd = redis::cmd("SCAN");
    scan_cmd.arg(cur).arg("MATCH").arg(&pat).arg("COUNT").arg(cnt);

    if let Some(ref t) = type_filter {
        scan_cmd.arg("TYPE").arg(scan_type_arg(t));
    }

    let (next_cursor, raw_keys): (u64, Vec<String>) = scan_cmd
        .query_async(conn)
        .await
        .map_err(|e| e.to_string())?;

    let keys = fetch_key_metadata(conn, raw_keys).await?;

    let total = keys.len();
    Ok(ScanResult {
        cursor: next_cursor,
        keys,
        total_returned: total,
    })
}

async fn fetch_key_metadata(
    conn: &mut redis::aio::MultiplexedConnection,
    raw_keys: Vec<String>,
) -> Result<Vec<KeyInfo>, String> {
    if raw_keys.is_empty() {
        return Ok(Vec::new());
    }

    let mut pipe = redis::pipe();
    for key in &raw_keys {
        pipe.cmd("TYPE").arg(key);
        pipe.cmd("TTL").arg(key);
        pipe.cmd("MEMORY").arg("USAGE").arg(key);
        pipe.cmd("OBJECT").arg("ENCODING").arg(key);
    }

    let values: Vec<redis::Value> = pipe
        .query_async(conn)
        .await
        .map_err(|e| e.to_string())?;

    Ok(raw_keys
        .into_iter()
        .zip(values.chunks(4))
        .map(|(key, chunk)| {
            let key_type = chunk
                .get(0)
                .and_then(|v| redis::from_redis_value::<String>(v).ok())
                .unwrap_or_else(|| "unknown".to_string());
            let ttl = chunk
                .get(1)
                .and_then(|v| redis::from_redis_value::<i64>(v).ok())
                .unwrap_or(-1);
            let size = chunk
                .get(2)
                .and_then(|v| redis::from_redis_value::<u64>(v).ok())
                .unwrap_or(0);
            let encoding = chunk
                .get(3)
                .and_then(|v| redis::from_redis_value::<String>(v).ok())
                .unwrap_or_else(|| "unknown".to_string());

            KeyInfo {
                key,
                key_type: normalize_key_type(&key_type),
                ttl,
                size,
                encoding,
            }
        })
        .collect())
}

#[tauri::command]
pub async fn get_key_info(
    connection_id: String,
    key: String,
    state: State<'_, SharedState>,
) -> Result<KeyInfo, String> {
    let mut app_state = state.lock().await;
    let conn = app_state
        .connections
        .get_mut(&connection_id)
        .ok_or("Connection not found")?;

    let key_type: String = redis::cmd("TYPE")
        .arg(&key)
        .query_async(conn)
        .await
        .map_err(|e| e.to_string())?;

    let ttl: i64 = redis::cmd("TTL")
        .arg(&key)
        .query_async(conn)
        .await
        .unwrap_or(-1);

    let size: u64 = redis::cmd("MEMORY")
        .arg("USAGE")
        .arg(&key)
        .query_async(conn)
        .await
        .unwrap_or(0);

    let encoding: String = redis::cmd("OBJECT")
        .arg("ENCODING")
        .arg(&key)
        .query_async(conn)
        .await
        .unwrap_or_else(|_| "unknown".to_string());

    Ok(KeyInfo {
        key,
        key_type,
        ttl,
        size,
        encoding,
    })
}

#[tauri::command]
pub async fn get_key_value(
    connection_id: String,
    key: String,
    state: State<'_, SharedState>,
) -> Result<KeyValue, String> {
    let mut app_state = state.lock().await;
    let conn = app_state
        .connections
        .get_mut(&connection_id)
        .ok_or("Connection not found")?;

    let key_type: String = redis::cmd("TYPE")
        .arg(&key)
        .query_async(conn)
        .await
        .map_err(|e| e.to_string())?;

    match key_type.as_str() {
        "string" => {
            let val: String = redis::cmd("GET")
                .arg(&key)
                .query_async(conn)
                .await
                .map_err(|e| e.to_string())?;
            Ok(KeyValue::String(val))
        }
        "hash" => {
            let pairs: Vec<String> = redis::cmd("HGETALL")
                .arg(&key)
                .query_async(conn)
                .await
                .map_err(|e| e.to_string())?;
            let fields: Vec<(String, String)> = pairs
                .chunks(2)
                .filter_map(|c| {
                    if c.len() == 2 {
                        Some((c[0].clone(), c[1].clone()))
                    } else {
                        None
                    }
                })
                .collect();
            Ok(KeyValue::Hash(fields))
        }
        "list" => {
            let items: Vec<String> = redis::cmd("LRANGE")
                .arg(&key)
                .arg(0i64)
                .arg(-1i64)
                .query_async(conn)
                .await
                .map_err(|e| e.to_string())?;
            Ok(KeyValue::List(items))
        }
        "set" => {
            let members: Vec<String> = redis::cmd("SMEMBERS")
                .arg(&key)
                .query_async(conn)
                .await
                .map_err(|e| e.to_string())?;
            Ok(KeyValue::Set(members))
        }
        "zset" => {
            let raw: Vec<String> = redis::cmd("ZRANGE")
                .arg(&key)
                .arg(0i64)
                .arg(-1i64)
                .arg("WITHSCORES")
                .query_async(conn)
                .await
                .map_err(|e| e.to_string())?;
            let members: Vec<(String, f64)> = raw
                .chunks(2)
                .filter_map(|c| {
                    if c.len() == 2 {
                        c[1].parse::<f64>().ok().map(|score| (c[0].clone(), score))
                    } else {
                        None
                    }
                })
                .collect();
            Ok(KeyValue::ZSet(members))
        }
        "stream" => {
            let raw: Vec<redis::Value> = redis::cmd("XRANGE")
                .arg(&key)
                .arg("-")
                .arg("+")
                .arg("COUNT")
                .arg(100u64)
                .query_async(conn)
                .await
                .map_err(|e| e.to_string())?;

            let entries = parse_stream_entries(raw);
            Ok(KeyValue::Stream(entries))
        }
        "ReJSON-RL" | "ReJSON_RL" | "json" => {
            let json: String = redis::cmd("JSON.GET")
                .arg(&key)
                .query_async(conn)
                .await
                .map_err(|e| e.to_string())?;
            Ok(KeyValue::Json(json))
        }
        _ => Err(format!("Unsupported key type: {}", key_type)),
    }
}

fn scan_type_arg(t: &str) -> &str {
    match t {
        "json" | "ReJSON_RL" | "ReJSON-RL" => "ReJSON-RL",
        _ => t,
    }
}

fn normalize_key_type(t: &str) -> String {
    match t {
        "ReJSON-RL" | "ReJSON_RL" => "json".to_string(),
        _ => t.to_string(),
    }
}

fn parse_stream_entries(raw: Vec<redis::Value>) -> Vec<StreamEntry> {
    let mut entries = Vec::new();
    for entry in raw {
        if let redis::Value::Array(parts) = entry {
            if parts.len() >= 2 {
                let id = match &parts[0] {
                    redis::Value::BulkString(b) => String::from_utf8_lossy(b).to_string(),
                    redis::Value::SimpleString(s) => s.clone(),
                    _ => continue,
                };
                let fields = if let redis::Value::Array(field_vals) = &parts[1] {
                    field_vals
                        .chunks(2)
                        .filter_map(|c| {
                            if c.len() == 2 {
                                let k = match &c[0] {
                                    redis::Value::BulkString(b) => String::from_utf8_lossy(b).to_string(),
                                    redis::Value::SimpleString(s) => s.clone(),
                                    _ => return None,
                                };
                                let v = match &c[1] {
                                    redis::Value::BulkString(b) => String::from_utf8_lossy(b).to_string(),
                                    redis::Value::SimpleString(s) => s.clone(),
                                    _ => return None,
                                };
                                Some((k, v))
                            } else {
                                None
                            }
                        })
                        .collect()
                } else {
                    vec![]
                };
                entries.push(StreamEntry { id, fields });
            }
        }
    }
    entries
}

#[tauri::command]
pub async fn set_key_value(
    connection_id: String,
    key: String,
    value: String,
    ttl: Option<i64>,
    state: State<'_, SharedState>,
) -> Result<(), String> {
    let mut app_state = state.lock().await;
    let conn = app_state
        .connections
        .get_mut(&connection_id)
        .ok_or("Connection not found")?;

    redis::cmd("SET")
        .arg(&key)
        .arg(&value)
        .query_async::<()>(conn)
        .await
        .map_err(|e| e.to_string())?;

    if let Some(t) = ttl {
        if t > 0 {
            redis::cmd("EXPIRE")
                .arg(&key)
                .arg(t)
                .query_async::<()>(conn)
                .await
                .map_err(|e| e.to_string())?;
        }
    }

    Ok(())
}

#[tauri::command]
pub async fn delete_keys(
    connection_id: String,
    keys: Vec<String>,
    state: State<'_, SharedState>,
) -> Result<u64, String> {
    let mut app_state = state.lock().await;
    let conn = app_state
        .connections
        .get_mut(&connection_id)
        .ok_or("Connection not found")?;

    let mut cmd = redis::cmd("DEL");
    for key in &keys {
        cmd.arg(key);
    }

    let deleted: u64 = cmd.query_async(conn).await.map_err(|e| e.to_string())?;
    Ok(deleted)
}

#[tauri::command]
pub async fn rename_key(
    connection_id: String,
    old_key: String,
    new_key: String,
    state: State<'_, SharedState>,
) -> Result<(), String> {
    let mut app_state = state.lock().await;
    let conn = app_state
        .connections
        .get_mut(&connection_id)
        .ok_or("Connection not found")?;

    redis::cmd("RENAME")
        .arg(&old_key)
        .arg(&new_key)
        .query_async::<()>(conn)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn set_ttl(
    connection_id: String,
    key: String,
    ttl: i64,
    state: State<'_, SharedState>,
) -> Result<(), String> {
    let mut app_state = state.lock().await;
    let conn = app_state
        .connections
        .get_mut(&connection_id)
        .ok_or("Connection not found")?;

    if ttl < 0 {
        redis::cmd("PERSIST")
            .arg(&key)
            .query_async::<()>(conn)
            .await
            .map_err(|e| e.to_string())
    } else {
        redis::cmd("EXPIRE")
            .arg(&key)
            .arg(ttl)
            .query_async::<()>(conn)
            .await
            .map_err(|e| e.to_string())
    }
}
