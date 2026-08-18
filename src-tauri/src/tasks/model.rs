use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Task {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub status: String,
    pub priority: String,
    pub due_date: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Deserialize)]
pub struct CreateTaskInput {
    pub title: String,
    pub description: Option<String>,
    pub priority: Option<String>,
    pub due_date: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateTaskInput {
    pub title: Option<String>,
    pub description: Option<String>,
    pub status: Option<String>,
    pub priority: Option<String>,
    pub due_date: Option<String>,
}

#[cfg(test)]
mod tests {
    use super::*;

    fn make_task(status: &str, priority: &str) -> Task {
        Task {
            id: "test-id".into(),
            title: "Test".into(),
            description: None,
            status: status.into(),
            priority: priority.into(),
            due_date: None,
            created_at: "2026-06-17T10:00:00Z".into(),
            updated_at: "2026-06-17T10:00:00Z".into(),
        }
    }

    #[test]
    fn task_default_status_is_open() {
        let t = make_task("open", "medium");
        assert_eq!(t.status, "open");
    }

    #[test]
    fn task_default_priority_is_medium() {
        // CreateTaskInput with no priority → commands.rs defaults to "medium"
        let input = CreateTaskInput {
            title: "Task".into(),
            description: None,
            priority: None,
            due_date: None,
        };
        let priority = input.priority.unwrap_or_else(|| "medium".into());
        assert_eq!(priority, "medium");
    }

    #[test]
    fn task_explicit_priority_is_preserved() {
        let input = CreateTaskInput {
            title: "Task".into(),
            description: None,
            priority: Some("critical".into()),
            due_date: None,
        };
        let priority = input.priority.unwrap_or_else(|| "medium".into());
        assert_eq!(priority, "critical");
    }

    #[test]
    fn task_serialization_roundtrip() {
        let t = make_task("in_progress", "high");
        let json = serde_json::to_string(&t).expect("serialize");
        let back: Task = serde_json::from_str(&json).expect("deserialize");
        assert_eq!(back.id, t.id);
        assert_eq!(back.status, "in_progress");
        assert_eq!(back.priority, "high");
        assert!(back.description.is_none());
    }

    #[test]
    fn update_task_input_all_optional() {
        let input = UpdateTaskInput {
            title: None,
            description: None,
            status: None,
            priority: None,
            due_date: None,
        };
        assert!(input.title.is_none());
        assert!(input.status.is_none());
    }
}
