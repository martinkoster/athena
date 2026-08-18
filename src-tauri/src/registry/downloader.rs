use anyhow::Result;
use tauri::{AppHandle, Emitter};
use serde::Serialize;

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct DownloadProgress {
    pub model_id: String,
    pub downloaded_bytes: u64,
    pub total_bytes: u64,
}

pub async fn download_model(
    app: AppHandle,
    model_id: String,
    url: String,
    dest_path: String,
    total_size: u64,
    hf_token: Option<String>,
) -> Result<()> {
    let mut req = reqwest::Client::new().get(&url);
    if let Some(token) = hf_token {
        req = req.header("Authorization", format!("Bearer {}", token));
    }

    let mut response = req.send().await?;
    let mut file = tokio::fs::File::create(&dest_path).await?;
    let mut downloaded = 0u64;

    while let Some(chunk) = response.chunk().await? {
        use tokio::io::AsyncWriteExt;
        file.write_all(&chunk).await?;
        downloaded += chunk.len() as u64;
        app.emit("registry:download-progress", DownloadProgress {
            model_id: model_id.clone(),
            downloaded_bytes: downloaded,
            total_bytes: total_size,
        })?;
    }

    Ok(())
}
