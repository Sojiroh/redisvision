use tauri::State;

use crate::state::SharedState;

#[tauri::command]
pub async fn execute_command(
    connection_id: String,
    raw_command: String,
    state: State<'_, SharedState>,
) -> Result<String, String> {
    let mut app_state = state.lock().await;
    let conn = app_state
        .connections
        .get_mut(&connection_id)
        .ok_or("Connection not found")?;

    let parts: Vec<&str> = raw_command.split_whitespace().collect();
    if parts.is_empty() {
        return Err("Empty command".to_string());
    }

    let mut cmd = redis::cmd(parts[0]);
    for arg in &parts[1..] {
        cmd.arg(arg);
    }

    let result: redis::Value = cmd.query_async(conn).await.map_err(|e| e.to_string())?;
    Ok(format_redis_value(&result, 0))
}

fn format_redis_value(value: &redis::Value, depth: usize) -> String {
    let indent = "  ".repeat(depth);
    match value {
        redis::Value::Nil => "(nil)".to_string(),
        redis::Value::Int(n) => format!("(integer) {}", n),
        redis::Value::BulkString(b) => {
            String::from_utf8_lossy(b).to_string()
        }
        redis::Value::SimpleString(s) => s.clone(),
        redis::Value::Okay => "OK".to_string(),
        redis::Value::Array(items) => {
            if items.is_empty() {
                return "(empty array)".to_string();
            }
            items
                .iter()
                .enumerate()
                .map(|(i, v)| format!("{}{}){} {}", indent, i + 1, ")", format_redis_value(v, depth + 1)))
                .collect::<Vec<_>>()
                .join("\n")
        }
        redis::Value::Map(pairs) => {
            pairs
                .iter()
                .enumerate()
                .map(|(i, (k, v))| {
                    format!(
                        "{}{}) {}\n{}   {}",
                        indent,
                        i * 2 + 1,
                        format_redis_value(k, depth + 1),
                        indent,
                        format_redis_value(v, depth + 1)
                    )
                })
                .collect::<Vec<_>>()
                .join("\n")
        }
        redis::Value::Double(f) => format!("(double) {}", f),
        redis::Value::Boolean(b) => format!("(boolean) {}", b),
        redis::Value::BigNumber(n) => format!("(bignum) {}", n),
        redis::Value::VerbatimString { format: _, text } => text.clone(),
        redis::Value::Push { kind: _, data } => {
            data.iter()
                .map(|v| format_redis_value(v, depth))
                .collect::<Vec<_>>()
                .join("\n")
        }
        redis::Value::ServerError(e) => format!("(error) {:?}", e),
        redis::Value::Attribute { data, .. } => format_redis_value(data, depth),
        redis::Value::Set(items) => {
            if items.is_empty() {
                return "(empty set)".to_string();
            }
            items
                .iter()
                .enumerate()
                .map(|(i, v)| format!("{}{}){} {}", indent, i + 1, ")", format_redis_value(v, depth + 1)))
                .collect::<Vec<_>>()
                .join("\n")
        }
    }
}
