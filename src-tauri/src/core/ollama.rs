use anyhow::Result;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};
use tauri_plugin_shell::ShellExt;

const OLLAMA_PORT: u16 = 11434;
const HEALTH_TIMEOUT_SECS: u64 = 15;

/// Startet den Ollama-Sidecar. Schlägt der Start fehl (Binary fehlt, Timeout),
/// wird nur gewarnt — die App läuft ohne KI-Funktionen weiter.
pub fn start_sidecar(app: &AppHandle) {
    if let Err(e) = try_start(app) {
        eprintln!("[Athena] Ollama konnte nicht gestartet werden: {e}");
        eprintln!("[Athena] KI-Funktionen sind deaktiviert bis Ollama verfügbar ist.");
    }
}

fn try_start(app: &AppHandle) -> Result<()> {
    let models_dir = app.path().app_data_dir()?.join("models");
    std::fs::create_dir_all(&models_dir)?;

    let (_rx, _child) = app
        .shell()
        .sidecar("ollama")?
        .args(["serve"])
        .env("OLLAMA_MODELS", models_dir.to_string_lossy().as_ref())
        .env("OLLAMA_HOST", format!("127.0.0.1:{}", OLLAMA_PORT))
        .spawn()?;

    wait_for_health()
}

fn wait_for_health() -> Result<()> {
    let url = format!("http://127.0.0.1:{}/api/version", OLLAMA_PORT);
    let start = Instant::now();
    loop {
        if let Ok(resp) = reqwest::blocking::get(&url) {
            if resp.status().is_success() {
                return Ok(());
            }
        }
        if start.elapsed() > Duration::from_secs(HEALTH_TIMEOUT_SECS) {
            anyhow::bail!("Ollama Health-Check Timeout nach {}s", HEALTH_TIMEOUT_SECS);
        }
        std::thread::sleep(Duration::from_millis(500));
    }
}

pub fn is_running() -> bool {
    let url = format!("http://127.0.0.1:{}/api/version", OLLAMA_PORT);
    reqwest::blocking::get(url)
        .map(|r| r.status().is_success())
        .unwrap_or(false)
}
