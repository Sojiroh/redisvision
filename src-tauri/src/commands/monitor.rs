use tauri::State;

use crate::models::{ServerInfo, SlowLogEntry};
use crate::state::SharedState;

#[tauri::command]
pub async fn get_server_info(
    connection_id: String,
    state: State<'_, SharedState>,
) -> Result<ServerInfo, String> {
    let mut app_state = state.lock().await;
    let conn = app_state
        .connections
        .get_mut(&connection_id)
        .ok_or("Connection not found")?;

    let info: String = redis::cmd("INFO")
        .arg("all")
        .query_async(conn)
        .await
        .map_err(|e| e.to_string())?;

    Ok(parse_info(&info))
}

fn parse_info(info_str: &str) -> ServerInfo {
    let mut map = std::collections::HashMap::new();
    for line in info_str.lines() {
        if let Some((k, v)) = line.split_once(':') {
            map.insert(k.trim().to_string(), v.trim().to_string());
        }
    }
    ServerInfo {
        redis_version: map.get("redis_version").cloned().unwrap_or_default(),
        uptime_in_seconds: map.get("uptime_in_seconds").and_then(|v| v.parse().ok()).unwrap_or(0),
        connected_clients: map.get("connected_clients").and_then(|v| v.parse().ok()).unwrap_or(0),
        used_memory_human: map.get("used_memory_human").cloned().unwrap_or_default(),
        total_commands_processed: map.get("total_commands_processed").and_then(|v| v.parse().ok()).unwrap_or(0),
        instantaneous_ops_per_sec: map.get("instantaneous_ops_per_sec").and_then(|v| v.parse().ok()).unwrap_or(0),
        keyspace_hits: map.get("keyspace_hits").and_then(|v| v.parse().ok()).unwrap_or(0),
        keyspace_misses: map.get("keyspace_misses").and_then(|v| v.parse().ok()).unwrap_or(0),
        role: map.get("role").cloned().unwrap_or_default(),
    }
}

#[tauri::command]
pub async fn get_slowlog(
    connection_id: String,
    count: Option<u64>,
    state: State<'_, SharedState>,
) -> Result<Vec<SlowLogEntry>, String> {
    let mut app_state = state.lock().await;
    let conn = app_state
        .connections
        .get_mut(&connection_id)
        .ok_or("Connection not found")?;

    let cnt = count.unwrap_or(25);
    let raw: Vec<redis::Value> = redis::cmd("SLOWLOG")
        .arg("GET")
        .arg(cnt)
        .query_async(conn)
        .await
        .map_err(|e| e.to_string())?;

    let mut entries = Vec::new();
    for item in raw {
        if let redis::Value::Array(parts) = item {
            if parts.len() >= 4 {
                let id = extract_i64(&parts[0]);
                let timestamp = extract_i64(&parts[1]);
                let duration = extract_i64(&parts[2]);
                let command = extract_string_array(&parts[3]);
                let client_addr = if parts.len() > 4 { extract_string(&parts[4]) } else { String::new() };
                let client_name = if parts.len() > 5 { extract_string(&parts[5]) } else { String::new() };
                entries.push(SlowLogEntry {
                    id,
                    timestamp,
                    duration_micros: duration,
                    command,
                    client_addr,
                    client_name,
                });
            }
        }
    }

    Ok(entries)
}

fn extract_i64(v: &redis::Value) -> i64 {
    match v {
        redis::Value::Int(n) => *n,
        _ => 0,
    }
}

fn extract_string(v: &redis::Value) -> String {
    match v {
        redis::Value::BulkString(b) => String::from_utf8_lossy(b).to_string(),
        redis::Value::SimpleString(s) => s.clone(),
        _ => String::new(),
    }
}

fn extract_string_array(v: &redis::Value) -> Vec<String> {
    match v {
        redis::Value::Array(items) => items.iter().map(extract_string).collect(),
        _ => vec![],
    }
}
