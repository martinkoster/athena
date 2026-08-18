use anyhow::Result;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Manifest {
    pub manifest_version: String,
    pub generated_at: String,
    pub minimum_app_version: String,
    pub models: Vec<ManifestModel>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct ManifestModelSource {
    #[serde(rename = "type")]
    pub source_type: String,
    pub repo: String,
    pub filename: String,
    pub requires_auth: bool,
    pub auth_hint: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct ManifestModel {
    pub id: String,
    pub family: String,
    pub display_name: String,
    pub description: String,
    pub model_version: String,
    pub format: String,
    pub quantization: String,
    pub size_bytes: u64,
    pub source: ManifestModelSource,
    pub sha256: String,
    pub min_ram_bytes: u64,
    pub recommended_for_cpu_only: bool,
    pub languages: Vec<String>,
    pub tags: Vec<String>,
    pub ollama_tag: String,
    pub deprecated: bool,
}

const EMBEDDED_MANIFEST: &str = include_str!("../../../manifest/models.json");

pub fn load_embedded() -> Result<Manifest> {
    serde_json::from_str(EMBEDDED_MANIFEST).map_err(Into::into)
}

pub async fn fetch_remote(url: &str) -> Result<Manifest> {
    let text = reqwest::get(url).await?.text().await?;
    serde_json::from_str(&text).map_err(Into::into)
}
