use anyhow::Result;
use rusqlite::params;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};
use crate::core::db::DbState;

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct ModelState {
    pub model_id: String,
    pub installed_version: Option<String>,
    pub file_path: Option<String>,
    pub file_size_bytes: Option<i64>,
    pub sha256: Option<String>,
    pub downloaded_at: Option<String>,
    pub is_active: bool,
    pub download_state: String,
}

pub fn get_active_model_id(app: &AppHandle) -> Result<Option<String>> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    let result = conn.query_row(
        "SELECT model_id FROM model_state WHERE is_active=1 LIMIT 1",
        [],
        |row| row.get::<_, String>(0),
    );
    match result {
        Ok(id) => Ok(Some(id)),
        Err(rusqlite::Error::QueryReturnedNoRows) => Ok(None),
        Err(e) => Err(e.into()),
    }
}

pub fn list_model_states(app: &AppHandle) -> Result<Vec<ModelState>> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    let mut stmt = conn.prepare(
        "SELECT model_id,installed_version,file_path,file_size_bytes,sha256,downloaded_at,is_active,download_state FROM model_state"
    )?;
    let states = stmt.query_map([], |row| Ok(ModelState {
        model_id: row.get(0)?,
        installed_version: row.get(1)?,
        file_path: row.get(2)?,
        file_size_bytes: row.get(3)?,
        sha256: row.get(4)?,
        downloaded_at: row.get(5)?,
        is_active: row.get::<_, i32>(6)? == 1,
        download_state: row.get(7)?,
    }))?
    .collect::<Result<Vec<_>, _>>()?;
    Ok(states)
}

pub fn set_active(app: &AppHandle, model_id: &str) -> Result<()> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    conn.execute("UPDATE model_state SET is_active=0", [])?;
    conn.execute("INSERT OR IGNORE INTO model_state (model_id,download_state) VALUES (?1,'not_installed')", params![model_id])?;
    conn.execute("UPDATE model_state SET is_active=1 WHERE model_id=?1", params![model_id])?;
    Ok(())
}
