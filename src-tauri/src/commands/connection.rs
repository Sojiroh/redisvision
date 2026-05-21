use tauri::State;
use tauri_plugin_store::StoreExt;
use uuid::Uuid;

use crate::models::{ConnectionConfig, ServerInfo};
use crate::state::SharedState;

const STORE_FILE: &str = "connections.json";
const STORE_KEY: &str = "configs";

fn load_configs(app: &tauri::AppHandle) -> Vec<ConnectionConfig> {
    let Ok(store) = app.store(STORE_FILE) else { return vec![] };
    store
        .get(STORE_KEY)
        .and_then(|v| serde_json::from_value(v).ok())
        .unwrap_or_default()
}

fn save_configs(app: &tauri::AppHandle, configs: &[ConnectionConfig]) {
    let Ok(store) = app.store(STORE_FILE) else { return };
    store.set(STORE_KEY, serde_json::json!(configs));
    let _ = store.save();
}

fn build_connection_info(config: &ConnectionConfig) -> redis::ConnectionInfo {
    redis::ConnectionInfo {
        addr: redis::ConnectionAddr::Tcp(config.host.clone(), config.port),
        redis: redis::RedisConnectionInfo {
            db: config.db as i64,
            username: config.username.clone().filter(|u| !u.is_empty()),
            password: config.password.clone().filter(|p| !p.is_empty()),
            protocol: redis::ProtocolVersion::RESP2,
        },
    }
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
pub async fn test_connection(config: ConnectionConfig) -> Result<ServerInfo, String> {
    let client = redis::Client::open(build_connection_info(&config)).map_err(|e| e.to_string())?;
    let mut conn = client
        .get_multiplexed_async_connection()
        .await
        .map_err(|e| format!("Connection failed: {}", e))?;

    let info: String = redis::cmd("INFO")
        .arg("all")
        .query_async(&mut conn)
        .await
        .map_err(|e| e.to_string())?;

    Ok(parse_info(&info))
}

#[tauri::command]
pub async fn connect(
    app: tauri::AppHandle,
    mut config: ConnectionConfig,
    state: State<'_, SharedState>,
) -> Result<String, String> {
    if config.id.is_empty() {
        config.id = Uuid::new_v4().to_string();
    }

    let client = redis::Client::open(build_connection_info(&config)).map_err(|e| e.to_string())?;
    let conn = client
        .get_multiplexed_async_connection()
        .await
        .map_err(|e| format!("Connection failed: {}", e))?;

    let id = config.id.clone();

    // Persist: upsert this config in the saved list
    let mut saved = load_configs(&app);
    if let Some(existing) = saved.iter_mut().find(|c| c.id == id) {
        *existing = config.clone();
    } else {
        saved.push(config.clone());
    }
    save_configs(&app, &saved);

    let mut app_state = state.lock().await;
    app_state.connections.insert(id.clone(), conn);
    app_state.configs.insert(id.clone(), config);

    Ok(id)
}

#[tauri::command]
pub async fn get_saved_configs(app: tauri::AppHandle) -> Result<Vec<ConnectionConfig>, String> {
    Ok(load_configs(&app))
}

#[tauri::command]
pub async fn delete_saved_config(
    app: tauri::AppHandle,
    connection_id: String,
    state: State<'_, SharedState>,
) -> Result<(), String> {
    let mut saved = load_configs(&app);
    saved.retain(|c| c.id != connection_id);
    save_configs(&app, &saved);

    let mut app_state = state.lock().await;
    app_state.connections.remove(&connection_id);
    app_state.configs.remove(&connection_id);

    Ok(())
}

#[tauri::command]
pub async fn disconnect(
    connection_id: String,
    state: State<'_, SharedState>,
) -> Result<(), String> {
    let mut app_state = state.lock().await;
    app_state.connections.remove(&connection_id);
    app_state.configs.remove(&connection_id);
    Ok(())
}

#[tauri::command]
pub async fn list_connections(state: State<'_, SharedState>) -> Result<Vec<ConnectionConfig>, String> {
    let app_state = state.lock().await;
    Ok(app_state.configs.values().cloned().collect())
}

#[tauri::command]
pub async fn select_db(
    connection_id: String,
    db: u8,
    state: State<'_, SharedState>,
) -> Result<(), String> {
    let mut app_state = state.lock().await;
    let conn = app_state
        .connections
        .get_mut(&connection_id)
        .ok_or("Connection not found")?;

    redis::cmd("SELECT")
        .arg(db)
        .query_async::<()>(conn)
        .await
        .map_err(|e| e.to_string())
}
