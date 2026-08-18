use rusqlite::params;
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};
use crate::core::db::DbState;
use super::{manifest, model};

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct DownloadError {
    model_id: String,
    error: String,
}

#[tauri::command]
pub fn get_active_model(app: AppHandle) -> Result<Option<String>, String> {
    model::get_active_model_id(&app).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn list_models(app: AppHandle) -> Result<serde_json::Value, String> {
    let manifest = manifest::load_embedded().map_err(|e| e.to_string())?;
    let states = model::list_model_states(&app).map_err(|e| e.to_string())?;

    let combined: Vec<serde_json::Value> = manifest.models.iter().map(|m| {
        let state = states.iter().find(|s| s.model_id == m.id);
        serde_json::json!({ "manifest": m, "state": state })
    }).collect();

    Ok(serde_json::json!(combined))
}

#[tauri::command]
pub async fn download_model(app: AppHandle, model_id: String) -> Result<(), String> {
    let manifest = manifest::load_embedded().map_err(|e| e.to_string())?;
    let m = manifest.models.iter()
        .find(|m| m.id == model_id)
        .ok_or_else(|| format!("Modell '{}' nicht im Manifest", model_id))?
        .clone();

    // Sofort auf 'downloading' setzen, damit die UI reagiert
    {
        let db = app.state::<DbState>();
        let conn = db.0.lock().unwrap();
        conn.execute(
            "INSERT INTO model_state (model_id, download_state) VALUES (?1, 'downloading') \
             ON CONFLICT(model_id) DO UPDATE SET download_state='downloading'",
            params![model_id],
        ).map_err(|e| e.to_string())?;
    }

    let models_dir = app.path().app_data_dir()
        .map_err(|e| e.to_string())?
        .join("models")
        .join(&model_id);
    let dest = models_dir.join(&m.source.filename).to_string_lossy().to_string();
    let url = format!(
        "https://huggingface.co/{}/resolve/main/{}",
        m.source.repo, m.source.filename
    );
    let hf_token = if m.source.requires_auth {
        crate::core::keystore::get_hf_token()
    } else {
        None
    };

    // Hintergrund-Task starten — Kommando kehrt sofort zurück
    let app2 = app.clone();
    let mid = model_id.clone();
    tokio::spawn(async move {
        if let Err(e) = tokio::fs::create_dir_all(&models_dir).await {
            let _ = app2.emit("registry:download-error", DownloadError {
                model_id: mid.clone(),
                error: e.to_string(),
            });
            set_download_state(&app2, &mid, "not_installed");
            return;
        }

        match super::downloader::download_model(
            app2.clone(), mid.clone(), url, dest.clone(), m.size_bytes, hf_token,
        ).await {
            Ok(_) => {
                {
                    let db = app2.state::<DbState>();
                    let conn = db.0.lock().unwrap();
                    let _ = conn.execute(
                        "UPDATE model_state \
                         SET installed_version=?1, file_path=?2, file_size_bytes=?3, \
                             downloaded_at=?4, download_state='installed' \
                         WHERE model_id=?5",
                        params![
                            m.model_version,
                            dest,
                            m.size_bytes as i64,
                            chrono::Utc::now().to_rfc3339(),
                            mid
                        ],
                    );
                }
                let _ = app2.emit("registry:download-complete", &mid);
            }
            Err(e) => {
                set_download_state(&app2, &mid, "not_installed");
                let _ = app2.emit("registry:download-error", DownloadError {
                    model_id: mid,
                    error: e.to_string(),
                });
            }
        }
    });

    Ok(())
}

fn set_download_state(app: &AppHandle, model_id: &str, state: &str) {
    let db = app.state::<DbState>();
    let conn = db.0.lock().unwrap();
    let _ = conn.execute(
        "UPDATE model_state SET download_state=?1 WHERE model_id=?2",
        params![state, model_id],
    );
}

#[tauri::command]
pub fn abort_download() -> Result<(), String> {
    // TODO M2-12: CancellationToken implementieren
    Ok(())
}

#[tauri::command]
pub fn delete_model(app: AppHandle, model_id: String) -> Result<(), String> {
    let state = app.state::<DbState>();
    let file_path: Option<String> = {
        let conn = state.0.lock().unwrap();
        conn.query_row(
            "SELECT file_path FROM model_state WHERE model_id=?1",
            params![model_id],
            |r| r.get(0),
        ).ok()
    };

    if let Some(path) = file_path {
        let _ = std::fs::remove_file(&path);
        if let Some(dir) = std::path::Path::new(&path).parent() {
            let _ = std::fs::remove_dir(dir);
        }
    }

    let conn = state.0.lock().unwrap();
    conn.execute("DELETE FROM model_state WHERE model_id=?1", params![model_id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub async fn set_active_model(app: AppHandle, model_id: String) -> Result<(), String> {
    model::set_active(&app, &model_id).map_err(|e| e.to_string())?;

    // Ollama Modelfile registrieren (non-fatal)
    let manifest = manifest::load_embedded().map_err(|e| e.to_string())?;
    if let Some(m) = manifest.models.iter().find(|m| m.id == model_id) {
        let file_path = {
            let db = app.state::<DbState>();
            let conn = db.0.lock().unwrap();
            conn.query_row(
                "SELECT file_path FROM model_state WHERE model_id=?1",
                params![model_id],
                |r| r.get::<_, Option<String>>(0),
            ).ok().flatten()
        };
        if let Some(path) = file_path {
            let modelfile = format!("FROM {path}");
            let _ = reqwest::Client::new()
                .post("http://127.0.0.1:11434/api/create")
                .json(&serde_json::json!({ "name": m.ollama_tag, "modelfile": modelfile }))
                .send().await;
        }
    }
    Ok(())
}

#[tauri::command]
pub async fn check_for_updates(app: AppHandle) -> Result<bool, String> {
    let url = crate::core::settings::get(&app, "registry.manifest_url")
        .map_err(|e| e.to_string())?
        .unwrap_or_else(|| {
            "https://raw.githubusercontent.com/YOUR_ORG/athena/main/manifest/models.json".into()
        });

    match manifest::fetch_remote(&url).await {
        Ok(remote) => {
            if let Ok(data_dir) = app.path().app_data_dir() {
                let cached = data_dir.join("models").join("manifest.json");
                let _ = std::fs::write(
                    cached,
                    serde_json::to_string_pretty(&remote).unwrap_or_default(),
                );
            }
            Ok(true)
        }
        Err(_) => Ok(false),
    }
}
