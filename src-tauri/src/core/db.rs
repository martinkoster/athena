use anyhow::Result;
use rusqlite::Connection;
use std::sync::Mutex;
use tauri::{AppHandle, Manager};

pub struct DbState(pub Mutex<Connection>);

pub fn init(app: &AppHandle) -> Result<()> {
    let data_dir = app.path().app_data_dir()?;
    std::fs::create_dir_all(&data_dir)?;
    let db_path = data_dir.join("athena.db");

    let key = crate::core::keystore::get_or_create_db_key()?;
    let conn = Connection::open(&db_path)?;
    conn.execute_batch(&format!("PRAGMA key = '{}';", key))?;
    conn.execute_batch("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;")?;

    run_migrations(&conn)?;

    app.manage(DbState(Mutex::new(conn)));
    Ok(())
}

fn run_migrations(conn: &Connection) -> Result<()> {
    // Refinery migrations werden hier eingebunden (siehe migrations/)
    // Für den Scaffold: Initiales Schema direkt ausführen
    conn.execute_batch(include_str!("../../migrations/V1__initial_schema.sql"))?;
    Ok(())
}
