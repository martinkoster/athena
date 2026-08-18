use serde_json::Value;
use tauri::AppHandle;
use crate::core::settings;

#[tauri::command]
pub fn get_settings(app: AppHandle, key: String) -> Result<Option<String>, String> {
    settings::get(&app, &key).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn set_setting(app: AppHandle, key: String, value: Value) -> Result<(), String> {
    settings::set(&app, &key, &value).map_err(|e| e.to_string())
}
