# DESIGN-005 — Ollama-Integration

**Version:** 1.0.0  
**Datum:** 2026-06-16  
**Status:** Freigegeben  
**Anforderungen:** REQ-002 (FR-205), REQ-004 (FR-401 ff.), REQ-005 (FR-502)

---

## Überblick

Ollama läuft als Tauri-Sidecar-Prozess. Die Rust-Schicht im Core-Prozess verwaltet seinen Lebenszyklus und kommuniziert mit ihm über HTTP auf `127.0.0.1:11434`. Der Renderer bekommt Ollama nie direkt zu sehen.

---

## Sidecar-Konfiguration (tauri.conf.json)

```json
{
  "bundle": {
    "externalBin": [
      "binaries/ollama"
    ]
  }
}
```

Tauri bündelt plattformspezifische Binaries nach dem Schema `ollama-{target-triple}[.exe]` im Verzeichnis `src-tauri/binaries/`. Das richtige Binary wird zur Laufzeit automatisch ausgewählt.

---

## Sidecar-Lifecycle (Rust)

```rust
// src-tauri/src/core/ollama.rs

const OLLAMA_PORT: u16 = 11434;
const HEALTH_TIMEOUT_SECS: u64 = 10;

pub fn start_sidecar(app: &AppHandle) -> Result<()> {
    let (_, child) = app
        .shell()
        .sidecar("ollama")?
        .args(["serve"])
        .env("OLLAMA_MODELS", models_dir(app))   // Modell-Pfad überschreiben
        .env("OLLAMA_HOST", "127.0.0.1:11434")   // Nur Loopback
        .spawn()?;

    // Handle in AppState speichern für späteres Beenden
    app.manage(OllamaState { child: Mutex::new(child) });
    wait_for_health()?;
    Ok(())
}

fn wait_for_health() -> Result<()> {
    // Pollt GET http://127.0.0.1:11434/api/version
    // bis 200 OK oder HEALTH_TIMEOUT_SECS überschritten
}

pub fn stop_sidecar(app: &AppHandle) {
    // Beim Window-Close-Event aufgerufen
    if let Some(state) = app.try_state::<OllamaState>() {
        let _ = state.child.lock().unwrap().kill();
    }
}
```

**Umgebungsvariablen:**
- `OLLAMA_MODELS`: Zeigt auf `{UserDataDir}/athena/models/` — Ollama sucht Modelle dort
- `OLLAMA_HOST`: `127.0.0.1:11434` — kein Bind auf externe Interfaces

---

## Modell laden

Bevor ein Modell für Inferenz genutzt werden kann, muss es in Ollama registriert sein. Ollama erwartet ein `Modelfile` für GGUF-Dateien, die nicht über `ollama pull` bezogen wurden.

```rust
// src-tauri/src/registry/commands.rs

pub async fn set_active_model(model_id: String, app: AppHandle) -> Result<()> {
    let model = db::get_model_state(&model_id)?;

    // Modelfile für Ollama generieren
    let modelfile = format!("FROM {}", model.file_path);
    
    // POST /api/create  (registriert das Modell unter model_id als Ollama-Tag)
    ollama_api::create_model(&model_id, &modelfile).await?;

    // Modell vorwärmen (optional): POST /api/generate mit leerem Prompt
    // → Modell wird in den RAM geladen

    db::set_active_model(&model_id)?;
    Ok(())
}
```

---

## Chat-Completion (Streaming)

```rust
// src-tauri/src/chat/ollama_api.rs

pub async fn stream_chat(
    app: AppHandle,
    conversation_id: String,
    messages: Vec<OllamaMessage>,
    model_id: String,
) -> Result<String> {
    let client = reqwest::Client::new();
    let mut response = client
        .post("http://127.0.0.1:11434/api/chat")
        .json(&json!({
            "model": model_id,
            "messages": messages,
            "stream": true
        }))
        .send()
        .await?;

    let mut full_content = String::new();

    while let Some(chunk) = response.chunk().await? {
        let line = std::str::from_utf8(&chunk)?;
        if let Ok(delta) = serde_json::from_str::<OllamaChatDelta>(line) {
            let token = delta.message.content;
            full_content.push_str(&token);

            // Token an Renderer emittieren
            app.emit("chat:token", TokenPayload { token })?;

            if delta.done { break; }
        }
    }

    // Abbruch-Signal prüfen
    app.emit("chat:done", ())?;
    Ok(full_content)
}
```

**Ollama-Response-Format (NDJSON):**
```json
{"model":"mistral","message":{"role":"assistant","content":"Hallo"},"done":false}
{"model":"mistral","message":{"role":"assistant","content":" Welt"},"done":false}
{"model":"mistral","message":{"role":"assistant","content":"!"},"done":true}
```

---

## Generierung abbrechen

Der Nutzer kann eine laufende Generierung abbrechen (FR-502):

```rust
// Globaler Abbruch-Token via tokio CancellationToken
// Gespeichert in AppState, gesetzt durch Command 'abort_generation'

#[tauri::command]
pub async fn abort_generation(state: State<'_, ChatState>) {
    state.cancellation_token.lock().await.cancel();
}
```

Das `stream_chat`-Future prüft den Token bei jedem Chunk. Nach Abbruch:
- Bereits gestreamter Text wird in der DB gespeichert
- `chat:done`-Event wird emittiert

---

## Task-AI-Ratschlag (kein Streaming)

```rust
// src-tauri/src/tasks/commands.rs

#[tauri::command]
pub async fn get_ai_advice(task_id: String) -> Result<String> {
    let task = db::get_task(&task_id)?;
    let prompt = build_advice_prompt(&task);  // Template aus resources/prompts/task_advice.{lang}.txt

    let response = reqwest::Client::new()
        .post("http://127.0.0.1:11434/api/generate")
        .json(&json!({
            "model": active_model_id(),
            "prompt": prompt,
            "stream": false
        }))
        .send()
        .await?
        .json::<OllamaGenerateResponse>()
        .await?;

    Ok(response.response)
}
```

Prompt-Templates liegen unter `src-tauri/resources/prompts/`:

```
src-tauri/resources/prompts/
├── task_advice.de.txt
└── task_advice.en.txt
```

Beispiel `task_advice.de.txt`:
```
Du bist ein hilfreicher Arbeitsassistent. 
Analysiere die folgende Aufgabe und gib einen konkreten nächsten Schritt, 
eine Aufwandsschätzung und mögliche Hindernisse an.

Aufgabe: {{title}}
Beschreibung: {{description}}
Fälligkeit: {{due_date}}

Antworte auf Deutsch in maximal 150 Wörtern.
```

---

## Kontext-Management (Chat)

Das Kontextfenster ist modellabhängig (aus `manifest.json`, Feld `contextLength`). Das Schema wird in REQ-004/DESIGN-003 erweitert um dieses Feld.

Kürzen-Strategie (FR-508): Älteste Nachrichten werden aus dem gesendeten Kontext entfernt, beginnend nach dem System-Prompt. Die SQLite-Tabelle `messages` behält alle Nachrichten vollständig.

```rust
fn truncate_to_context_window(
    messages: &[OllamaMessage],
    system_prompt: &str,
    max_tokens: usize,
) -> Vec<OllamaMessage> {
    // Token-Schätzung: 1 Token ≈ 4 Zeichen (Annäherung)
    // System-Prompt immer vorne
    // Vom Ende nach vorne aufbauen bis max_tokens erreicht
}
```

---

## Fehlerszenarien

| Szenario | Verhalten |
|---|---|
| Ollama startet nicht (Binary fehlt) | App zeigt Fehlerseite mit Diagnosehinweis |
| Ollama antwortet nicht nach 10 s | Health-Check Timeout → Fehlermeldung im Onboarding |
| Modell nicht geladen (`model not found`) | `invoke`-Error → UI zeigt "Modell nicht verfügbar, bitte in Registry prüfen" |
| Inferenz-Timeout (> 120 s, kein Token) | CancellationToken wird gesetzt, Fehlermeldung in Chat-Bubble |
| Ollama stürzt während Streaming ab | `reqwest`-Stream-Error wird abgefangen → `chat:done` trotzdem emittiert |
