use rusqlite::params;
use tauri::{AppHandle, Manager};
use uuid::Uuid;
use crate::core::db::DbState;
use super::model::{Conversation, CreateConversationInput, Message};

fn now() -> String { chrono::Utc::now().to_rfc3339() }

fn title_from_content(content: &str) -> String {
    content.chars().take(60).collect()
}

#[tauri::command]
pub fn list_conversations(app: AppHandle) -> Result<Vec<Conversation>, String> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    let mut stmt = conn.prepare(
        "SELECT id,title,model_id,system_prompt,created_at,updated_at FROM conversations ORDER BY updated_at DESC"
    ).map_err(|e| e.to_string())?;
    let convs = stmt.query_map([], |row| Ok(Conversation {
        id: row.get(0)?, title: row.get(1)?, model_id: row.get(2)?,
        system_prompt: row.get(3)?, created_at: row.get(4)?, updated_at: row.get(5)?,
    })).map_err(|e| e.to_string())?
    .collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;
    Ok(convs)
}

#[tauri::command]
pub fn create_conversation(app: AppHandle, input: CreateConversationInput) -> Result<Conversation, String> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    let conv = Conversation {
        id: Uuid::new_v4().to_string(),
        title: "Neues Gespräch".into(),
        model_id: input.model_id,
        system_prompt: input.system_prompt.unwrap_or_default(),
        created_at: now(),
        updated_at: now(),
    };
    conn.execute(
        "INSERT INTO conversations (id,title,model_id,system_prompt,created_at,updated_at) VALUES (?1,?2,?3,?4,?5,?6)",
        params![conv.id, conv.title, conv.model_id, conv.system_prompt, conv.created_at, conv.updated_at],
    ).map_err(|e| e.to_string())?;
    Ok(conv)
}

#[tauri::command]
pub fn get_conversation(app: AppHandle, id: String) -> Result<Conversation, String> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    conn.query_row(
        "SELECT id,title,model_id,system_prompt,created_at,updated_at FROM conversations WHERE id=?1",
        params![id],
        |row| Ok(Conversation {
            id: row.get(0)?, title: row.get(1)?, model_id: row.get(2)?,
            system_prompt: row.get(3)?, created_at: row.get(4)?, updated_at: row.get(5)?,
        }),
    ).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_conversation(app: AppHandle, id: String) -> Result<(), String> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    conn.execute("DELETE FROM conversations WHERE id=?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn list_messages(app: AppHandle, conversation_id: String) -> Result<Vec<Message>, String> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    let mut stmt = conn.prepare(
        "SELECT id,conversation_id,role,content,created_at FROM messages WHERE conversation_id=?1 ORDER BY created_at ASC"
    ).map_err(|e| e.to_string())?;
    let msgs = stmt.query_map(params![conversation_id], |row| Ok(Message {
        id: row.get(0)?, conversation_id: row.get(1)?,
        role: row.get(2)?, content: row.get(3)?, created_at: row.get(4)?,
    })).map_err(|e| e.to_string())?
    .collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;
    Ok(msgs)
}

#[tauri::command]
pub async fn send_message(app: AppHandle, conversation_id: String, content: String) -> Result<(), String> {
    let (model_id, messages) = {
        let state = app.state::<DbState>();
        let conn = state.0.lock().unwrap();

        // Nutzernachricht speichern
        let msg_id = Uuid::new_v4().to_string();
        let ts = now();
        conn.execute(
            "INSERT INTO messages (id,conversation_id,role,content,created_at) VALUES (?1,?2,'user',?3,?4)",
            params![msg_id, conversation_id, content, ts],
        ).map_err(|e| e.to_string())?;

        // Gesprächstitel aus erster Nachricht setzen
        let count: i64 = conn.query_row(
            "SELECT COUNT(*) FROM messages WHERE conversation_id=?1", params![conversation_id], |r| r.get(0)
        ).unwrap_or(0);
        if count == 1 {
            let title = title_from_content(&content);
            conn.execute("UPDATE conversations SET title=?1 WHERE id=?2", params![title, conversation_id])
                .map_err(|e| e.to_string())?;
        }

        let model_id = conn.query_row(
            "SELECT model_id FROM conversations WHERE id=?1", params![conversation_id], |r| r.get::<_, String>(0)
        ).map_err(|e| e.to_string())?;

        let mut stmt = conn.prepare(
            "SELECT role,content FROM messages WHERE conversation_id=?1 ORDER BY created_at ASC"
        ).map_err(|e| e.to_string())?;
        let messages: Vec<(String, String)> = stmt.query_map(params![conversation_id], |r| {
            Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?))
        }).map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())?;

        (model_id, messages)
    };

    let full_response = super::ollama_api::stream_chat(app.clone(), conversation_id.clone(), messages, model_id)
        .await.map_err(|e| e.to_string())?;

    // Antwort persistieren
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    let reply_id = Uuid::new_v4().to_string();
    let ts = now();
    conn.execute(
        "INSERT INTO messages (id,conversation_id,role,content,created_at) VALUES (?1,?2,'assistant',?3,?4)",
        params![reply_id, conversation_id, full_response, ts],
    ).map_err(|e| e.to_string())?;
    conn.execute("UPDATE conversations SET updated_at=?1 WHERE id=?2", params![ts, conversation_id])
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn rename_conversation(app: AppHandle, id: String, title: String) -> Result<(), String> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    conn.execute(
        "UPDATE conversations SET title=?1, updated_at=?2 WHERE id=?3",
        params![title, now(), id],
    ).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn abort_generation() -> Result<(), String> {
    // TODO: CancellationToken implementieren
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::title_from_content;

    #[test]
    fn title_from_short_message() {
        assert_eq!(title_from_content("Hello"), "Hello");
    }

    #[test]
    fn title_from_exactly_60_chars() {
        let s = "a".repeat(60);
        assert_eq!(title_from_content(&s), s);
    }

    #[test]
    fn title_truncates_at_60_chars() {
        let s = "a".repeat(80);
        let result = title_from_content(&s);
        assert_eq!(result.chars().count(), 60);
    }

    #[test]
    fn title_handles_unicode_correctly() {
        // Each emoji is one Unicode scalar value — should count as 1 char
        let s = "😀".repeat(80);
        let result = title_from_content(&s);
        assert_eq!(result.chars().count(), 60);
    }

    #[test]
    fn title_from_empty_string() {
        assert_eq!(title_from_content(""), "");
    }
}
