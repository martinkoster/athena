use anyhow::Result;
use rusqlite::params;
use serde_json::Value;
use tauri::{AppHandle, Manager};
use crate::core::db::DbState;

pub fn get(app: &AppHandle, key: &str) -> Result<Option<String>> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    let result = conn.query_row(
        "SELECT value FROM settings WHERE key = ?1",
        params![key],
        |row| row.get::<_, String>(0),
    );
    match result {
        Ok(v) => Ok(Some(v)),
        Err(rusqlite::Error::QueryReturnedNoRows) => Ok(None),
        Err(e) => Err(e.into()),
    }
}

pub fn set(app: &AppHandle, key: &str, value: &Value) -> Result<()> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    conn.execute(
        "INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)",
        params![key, value.to_string()],
    )?;
    Ok(())
}
