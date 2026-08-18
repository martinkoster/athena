mod core;
mod tasks;
mod chat;
mod registry;

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            // core
            core::commands::get_settings,
            core::commands::set_setting,
            // tasks
            tasks::commands::list_tasks,
            tasks::commands::create_task,
            tasks::commands::update_task,
            tasks::commands::delete_task,
            tasks::commands::get_ai_advice,
            // chat
            chat::commands::list_conversations,
            chat::commands::create_conversation,
            chat::commands::get_conversation,
            chat::commands::delete_conversation,
            chat::commands::list_messages,
            chat::commands::send_message,
            chat::commands::rename_conversation,
            chat::commands::abort_generation,
            // registry
            registry::commands::get_active_model,
            registry::commands::list_models,
            registry::commands::download_model,
            registry::commands::abort_download,
            registry::commands::delete_model,
            registry::commands::set_active_model,
            registry::commands::check_for_updates,
        ])
        .setup(|app| {
            core::db::init(app.handle())?;
            core::ollama::start_sidecar(app.handle());
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Fehler beim Starten der Anwendung");
}
