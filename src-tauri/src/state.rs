use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::Mutex;
use redis::aio::MultiplexedConnection;

use crate::models::ConnectionConfig;

pub struct AppState {
    pub connections: HashMap<String, MultiplexedConnection>,
    pub configs: HashMap<String, ConnectionConfig>,
}

impl AppState {
    pub fn new() -> Self {
        Self {
            connections: HashMap::new(),
            configs: HashMap::new(),
        }
    }
}

pub type SharedState = Arc<Mutex<AppState>>;

pub fn create_state() -> SharedState {
    Arc::new(Mutex::new(AppState::new()))
}
