mod commands;
mod models;
mod state;

use commands::{cli, connection, keys, monitor};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(target_os = "linux")]
    {
        // WebKitGTK can render a blank surface on some Wayland/GBM setups.
        std::env::set_var("WEBKIT_DISABLE_COMPOSITING_MODE", "1");
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }

    let app_state = state::create_state();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .manage(app_state)
        .invoke_handler(tauri::generate_handler![
            // connection
            connection::test_connection,
            connection::connect,
            connection::disconnect,
            connection::list_connections,
            connection::select_db,
            connection::get_saved_configs,
            connection::delete_saved_config,
            // keys
            keys::scan_keys,
            keys::get_key_info,
            keys::get_key_value,
            keys::set_key_value,
            keys::delete_keys,
            keys::rename_key,
            keys::set_ttl,
            // cli
            cli::execute_command,
            // monitor
            monitor::get_server_info,
            monitor::get_slowlog,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
