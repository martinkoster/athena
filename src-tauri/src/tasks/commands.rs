use rusqlite::params;
use tauri::AppHandle;
use tauri::Manager;
use uuid::Uuid;
use crate::core::db::DbState;
use super::model::{CreateTaskInput, Task, UpdateTaskInput};

fn now() -> String {
    chrono::Utc::now().to_rfc3339()
}

#[tauri::command]
pub fn list_tasks(app: AppHandle) -> Result<Vec<Task>, String> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    let mut stmt = conn
        .prepare("SELECT id,title,description,status,priority,due_date,created_at,updated_at FROM tasks ORDER BY due_date ASC, created_at DESC")
        .map_err(|e| e.to_string())?;
    let tasks = stmt
        .query_map([], |row| Ok(Task {
            id: row.get(0)?,
            title: row.get(1)?,
            description: row.get(2)?,
            status: row.get(3)?,
            priority: row.get(4)?,
            due_date: row.get(5)?,
            created_at: row.get(6)?,
            updated_at: row.get(7)?,
        }))
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;
    Ok(tasks)
}

#[tauri::command]
pub fn create_task(app: AppHandle, input: CreateTaskInput) -> Result<Task, String> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    let task = Task {
        id: Uuid::new_v4().to_string(),
        title: input.title,
        description: input.description,
        status: "open".into(),
        priority: input.priority.unwrap_or_else(|| "medium".into()),
        due_date: input.due_date,
        created_at: now(),
        updated_at: now(),
    };
    conn.execute(
        "INSERT INTO tasks (id,title,description,status,priority,due_date,created_at,updated_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8)",
        params![task.id, task.title, task.description, task.status, task.priority, task.due_date, task.created_at, task.updated_at],
    ).map_err(|e| e.to_string())?;
    Ok(task)
}

#[tauri::command]
pub fn update_task(app: AppHandle, id: String, input: UpdateTaskInput) -> Result<Task, String> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    let updated_at = now();
    conn.execute(
        "UPDATE tasks SET title=COALESCE(?1,title), description=COALESCE(?2,description), status=COALESCE(?3,status), priority=COALESCE(?4,priority), due_date=COALESCE(?5,due_date), updated_at=?6 WHERE id=?7",
        params![input.title, input.description, input.status, input.priority, input.due_date, updated_at, id],
    ).map_err(|e| e.to_string())?;
    let task = conn.query_row(
        "SELECT id,title,description,status,priority,due_date,created_at,updated_at FROM tasks WHERE id=?1",
        params![id],
        |row| Ok(Task {
            id: row.get(0)?, title: row.get(1)?, description: row.get(2)?,
            status: row.get(3)?, priority: row.get(4)?, due_date: row.get(5)?,
            created_at: row.get(6)?, updated_at: row.get(7)?,
        }),
    ).map_err(|e| e.to_string())?;
    Ok(task)
}

#[tauri::command]
pub fn delete_task(app: AppHandle, id: String) -> Result<(), String> {
    let state = app.state::<DbState>();
    let conn = state.0.lock().unwrap();
    conn.execute("DELETE FROM tasks WHERE id=?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub async fn get_ai_advice(app: AppHandle, task_id: String) -> Result<String, String> {
    let state = app.state::<DbState>();
    let task = {
        let conn = state.0.lock().unwrap();
        conn.query_row(
            "SELECT id,title,description,status,priority,due_date,created_at,updated_at FROM tasks WHERE id=?1",
            params![task_id],
            |row| Ok(Task {
                id: row.get(0)?, title: row.get(1)?, description: row.get(2)?,
                status: row.get(3)?, priority: row.get(4)?, due_date: row.get(5)?,
                created_at: row.get(6)?, updated_at: row.get(7)?,
            }),
        ).map_err(|e| e.to_string())?
    };

    let prompt_template = include_str!("../../resources/prompts/task_advice.de.txt");
    let prompt = prompt_template
        .replace("{{title}}", &task.title)
        .replace("{{description}}", task.description.as_deref().unwrap_or("—"))
        .replace("{{due_date}}", task.due_date.as_deref().unwrap_or("Kein Datum"));

    let active_model = crate::registry::model::get_active_model_id(&app)
        .map_err(|e| e.to_string())?
        .ok_or("Kein aktives Modell")?;

    let response = reqwest::Client::new()
        .post("http://127.0.0.1:11434/api/generate")
        .json(&serde_json::json!({ "model": active_model, "prompt": prompt, "stream": false }))
        .send()
        .await
        .map_err(|e| e.to_string())?
        .json::<serde_json::Value>()
        .await
        .map_err(|e| e.to_string())?;

    Ok(response["response"].as_str().unwrap_or("").to_string())
}
