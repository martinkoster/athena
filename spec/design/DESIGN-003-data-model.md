# DESIGN-003 — Datenmodell

**Version:** 1.0.0  
**Datum:** 2026-06-16  
**Status:** Freigegeben  
**Anforderungen:** REQ-001, REQ-003 (NFR-304), REQ-004, REQ-005

---

## Überblick

Alle persistenten Daten liegen in einer einzigen SQLite-Datei (`athena.db`), verschlüsselt mit SQLCipher (AES-256). Migrationen werden mit `refinery` versioniert und automatisch beim App-Start angewendet.

**Datei-Pfade:**

| Betriebssystem | Pfad |
|---|---|
| Windows | `%APPDATA%\athena\athena.db` |
| macOS | `~/Library/Application Support/athena/athena.db` |
| Linux | `~/.local/share/athena/athena.db` |

---

## Schema

### Tabelle: `tasks`

Anforderung: REQ-001 (FR-101 bis FR-106)

```sql
CREATE TABLE tasks (
    id          TEXT    NOT NULL PRIMARY KEY,   -- UUID v4
    title       TEXT    NOT NULL,
    description TEXT,                           -- nullable
    status      TEXT    NOT NULL DEFAULT 'open'
                        CHECK (status IN ('open', 'in_progress', 'done')),
    priority    TEXT    NOT NULL DEFAULT 'medium'
                        CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    due_date    TEXT,                           -- ISO 8601 Datum (YYYY-MM-DD), nullable
    created_at  TEXT    NOT NULL,               -- ISO 8601 UTC Timestamp
    updated_at  TEXT    NOT NULL                -- ISO 8601 UTC Timestamp
);

CREATE INDEX idx_tasks_status    ON tasks(status);
CREATE INDEX idx_tasks_due_date  ON tasks(due_date);
CREATE INDEX idx_tasks_priority  ON tasks(priority);
```

**Wertedomänen:**

| Feld | Mögliche Werte |
|---|---|
| `status` | `open` · `in_progress` · `done` |
| `priority` | `low` · `medium` · `high` · `critical` |
| `due_date` | `YYYY-MM-DD` oder `NULL` |

---

### Tabelle: `conversations`

Anforderung: REQ-005 (FR-504 bis FR-507)

```sql
CREATE TABLE conversations (
    id            TEXT    NOT NULL PRIMARY KEY,  -- UUID v4
    title         TEXT    NOT NULL,
    model_id      TEXT    NOT NULL,              -- Referenz auf models.json id-Feld
    system_prompt TEXT    NOT NULL DEFAULT '',
    created_at    TEXT    NOT NULL,              -- ISO 8601 UTC Timestamp
    updated_at    TEXT    NOT NULL               -- ISO 8601 UTC Timestamp (letzte Nachricht)
);

CREATE INDEX idx_conversations_updated_at ON conversations(updated_at DESC);
```

---

### Tabelle: `messages`

Anforderung: REQ-005 (FR-502, FR-504)

```sql
CREATE TABLE messages (
    id              TEXT    NOT NULL PRIMARY KEY,  -- UUID v4
    conversation_id TEXT    NOT NULL
                            REFERENCES conversations(id) ON DELETE CASCADE,
    role            TEXT    NOT NULL
                            CHECK (role IN ('user', 'assistant')),
    content         TEXT    NOT NULL,              -- Markdown-Text
    created_at      TEXT    NOT NULL               -- ISO 8601 UTC Timestamp
);

CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at ASC);
```

---

### Tabelle: `model_state`

Anforderung: REQ-004 (FR-411)

```sql
CREATE TABLE model_state (
    model_id           TEXT    NOT NULL PRIMARY KEY,  -- Manifest id-Feld
    installed_version  TEXT,                          -- NULL wenn nicht installiert
    file_path          TEXT,                          -- Absoluter Pfad zur GGUF-Datei
    file_size_bytes    INTEGER,
    sha256             TEXT,
    downloaded_at      TEXT,                          -- ISO 8601 UTC Timestamp
    is_active          INTEGER NOT NULL DEFAULT 0     -- 0 = inaktiv, 1 = aktiv
                               CHECK (is_active IN (0, 1)),
    download_state     TEXT    NOT NULL DEFAULT 'not_installed'
                               CHECK (download_state IN (
                                   'not_installed',
                                   'downloading',
                                   'paused',
                                   'installed',
                                   'update_available'
                               ))
);
```

**Invariante:** Genau ein Eintrag hat `is_active = 1`. Diese Invariante wird auf Applikationsebene erzwungen (kein DB-Constraint, da SQLite kein partielles UNIQUE über gefilterte Rows hat).

---

### Tabelle: `settings`

Anforderung: REQ-002, REQ-003 (NFR-308), REQ-004 (FR-403, FR-411)

```sql
CREATE TABLE settings (
    key     TEXT NOT NULL PRIMARY KEY,
    value   TEXT NOT NULL  -- JSON-kodierter Wert
);
```

**Vordefinierte Schlüssel:**

| Key | Typ | Standardwert | Beschreibung |
|---|---|---|---|
| `ui.language` | `"de"` \| `"en"` | `"de"` | Aktive UI-Sprache |
| `ui.theme` | `"light"` \| `"dark"` \| `"system"` | `"system"` | Farbschema |
| `chat.default_system_prompt` | string | `""` | Globaler Standard-System-Prompt |
| `registry.manifest_url` | string | Build-Konstante | Update-URL für `models.json` |
| `network.proxy_mode` | `"system"` \| `"manual"` \| `"none"` | `"system"` | Proxy-Modus |
| `network.proxy_url` | string | `""` | Manueller Proxy (nur bei `"manual"`) |
| `onboarding.completed` | boolean | `false` | Onboarding abgeschlossen? |

Proxy-Credentials und HF-Token werden **nicht** in dieser Tabelle gespeichert, sondern im OS-Keystore.

---

## OS-Keystore-Einträge

Gespeichert via `keyring` Crate, Service-Name `athena`:

| Key | Inhalt |
|---|---|
| `db_encryption_key` | 32-Byte-Schlüssel (Base64) für SQLCipher |
| `hf_token` | Optionaler Hugging-Face-API-Token |
| `proxy_password` | Optionales Proxy-Passwort (nur bei `network.proxy_mode = "manual"`) |

---

## Migrationen

Migrationen liegen unter `src-tauri/migrations/` als nummerierte SQL-Dateien:

```
src-tauri/migrations/
├── V1__initial_schema.sql     ← Erstellt alle 5 Tabellen
└── V2__...sql                 ← Zukünftige Änderungen
```

`refinery` führt noch nicht angewendete Migrationen automatisch beim App-Start aus. Rückwärts-Migrationen sind nicht vorgesehen (Athena hat keine In-Place-Downgrade-Anforderung).

---

## Rust-Datenstrukturen (Auszug)

```rust
// src-tauri/src/tasks/model.rs
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Task {
    pub id:          String,
    pub title:       String,
    pub description: Option<String>,
    pub status:      TaskStatus,
    pub priority:    TaskPriority,
    pub due_date:    Option<String>,  // YYYY-MM-DD
    pub created_at:  String,
    pub updated_at:  String,
}

#[derive(Debug, Serialize, Deserialize, Clone, sqlx::Type)]
#[serde(rename_all = "snake_case")]
pub enum TaskStatus   { Open, InProgress, Done }

#[derive(Debug, Serialize, Deserialize, Clone, sqlx::Type)]
#[serde(rename_all = "snake_case")]
pub enum TaskPriority { Low, Medium, High, Critical }
```

```rust
// src-tauri/src/chat/model.rs
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Conversation {
    pub id:            String,
    pub title:         String,
    pub model_id:      String,
    pub system_prompt: String,
    pub created_at:    String,
    pub updated_at:    String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Message {
    pub id:              String,
    pub conversation_id: String,
    pub role:            MessageRole,
    pub content:         String,
    pub created_at:      String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "snake_case")]
pub enum MessageRole { User, Assistant }
```

---

## TypeScript-Typen (Auszug)

Die Frontend-Typen spiegeln die Rust-Strukturen 1:1 wider und werden in `src/shared/types.ts` definiert:

```typescript
export type TaskStatus   = 'open' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface Task {
  id:          string;
  title:       string;
  description: string | null;
  status:      TaskStatus;
  priority:    TaskPriority;
  due_date:    string | null;   // YYYY-MM-DD
  created_at:  string;
  updated_at:  string;
}

export type MessageRole = 'user' | 'assistant';

export interface Message {
  id:              string;
  conversation_id: string;
  role:            MessageRole;
  content:         string;
  created_at:      string;
}

export interface Conversation {
  id:            string;
  title:         string;
  model_id:      string;
  system_prompt: string;
  created_at:    string;
  updated_at:    string;
}
```
