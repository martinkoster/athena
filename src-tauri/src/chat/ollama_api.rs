use anyhow::Result;
use futures_util::StreamExt;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter};

#[derive(Serialize, Deserialize)]
struct OllamaMessage {
    role: String,
    content: String,
}

#[derive(Deserialize)]
struct OllamaChatDelta {
    message: OllamaMessage,
    done: bool,
}

#[derive(Serialize, Clone)]
struct TokenPayload {
    token: String,
    conversation_id: String,
}

pub async fn stream_chat(
    app: AppHandle,
    conversation_id: String,
    messages: Vec<(String, String)>,
    model_id: String,
) -> Result<String> {
    let ollama_messages: Vec<OllamaMessage> = messages
        .into_iter()
        .map(|(role, content)| OllamaMessage { role, content })
        .collect();

    let response = reqwest::Client::new()
        .post("http://127.0.0.1:11434/api/chat")
        .json(&serde_json::json!({
            "model": model_id,
            "messages": ollama_messages,
            "stream": true
        }))
        .send()
        .await?;

    let mut full_content = String::new();
    let mut stream = response.bytes_stream();

    while let Some(chunk) = stream.next().await {
        let chunk = chunk?;
        let line = std::str::from_utf8(&chunk)?;
        if let Ok(delta) = serde_json::from_str::<OllamaChatDelta>(line) {
            let token = delta.message.content.clone();
            full_content.push_str(&token);
            app.emit("chat:token", TokenPayload {
                token,
                conversation_id: conversation_id.clone(),
            })?;
            if delta.done {
                break;
            }
        }
    }

    app.emit("chat:done", conversation_id.clone())?;
    Ok(full_content)
}
