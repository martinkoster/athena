# DESIGN-002 — Modul-System

**Version:** 1.0.0  
**Datum:** 2026-06-16  
**Status:** Freigegeben  
**Anforderungen:** REQ-000 (Modularität), REQ-003 (NFR-305)

---

## Ziel

Ein neues Feature-Modul kann hinzugefügt werden, **ohne bestehenden Code zu verändern** — ausgenommen zwei explizite Registrierungsstellen (eine im Frontend, eine im Backend). Das Modul-System ist kein dynamisches Plugin-System zur Laufzeit; Module werden zur Build-Zeit eingebunden.

---

## Frontend-Modul-System

### ModuleDefinition-Interface

Jedes Modul exportiert genau eine `ModuleDefinition`-Konstante aus seiner `index.ts`:

```typescript
// src/core/module-registry.ts

import type { RouteObject } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

export interface ModuleDefinition {
  id: string;               // Eindeutiger Bezeichner, z. B. 'tasks'
  labelKey: string;         // i18n-Key für den Anzeigenamen, z. B. 'modules.tasks.label'
  icon: LucideIcon;         // Lucide-Icon-Komponente
  defaultPath: string;      // Startpfad des Moduls, z. B. '/tasks'
  routes: RouteObject[];    // React Router v6 Route-Objekte
  order: number;            // Position in der Seitenleiste (aufsteigend)
}
```

### Registrierungsstelle Frontend

Alle Module werden an **einer** Stelle registriert:

```typescript
// src/core/modules.ts  ← EINZIGE Stelle, die bei neuem Modul geändert wird

import { tasksModule }    from '../modules/tasks';
import { chatModule }     from '../modules/chat';
import { registryModule } from '../modules/registry';

export const MODULES: ModuleDefinition[] = [
  tasksModule,    // order: 1
  chatModule,     // order: 2
  registryModule, // order: 3
];
```

### App Shell

Die App Shell liest `MODULES` und baut daraus Seitenleiste und Router dynamisch auf:

```typescript
// src/core/AppShell.tsx

import { MODULES } from './modules';

// Seitenleiste: iteriert MODULES, rendert pro Modul einen NavLink
// Router: flacht alle module.routes zusammen und übergibt sie an createBrowserRouter
```

Die App Shell selbst enthält keine modul-spezifische Logik.

### Verzeichnisstruktur eines Moduls

```
src/modules/{name}/
├── index.ts          ← ModuleDefinition-Export (Pflicht)
├── routes.tsx        ← Route-Definitionen (Pflicht)
├── components/       ← Modul-interne React-Komponenten
├── hooks/            ← Modul-interne Custom Hooks
├── api.ts            ← Tauri-Command-Wrapper (invoke-Aufrufe)
└── store.ts          ← Modul-lokaler Zustand (optional, Zustand-Slice)
```

Modul-interne Dateien dürfen **nicht** von anderen Modulen direkt importiert werden. Gemeinsam genutzte Komponenten und Utilities leben in `src/shared/`.

### Shared-Layer

```
src/shared/
├── components/       ← UI-Bausteine (Button, Card, Dialog, Spinner, …)
├── hooks/            ← Gemeinsame Hooks (useDebounce, useKeystore, …)
└── i18n/             ← Übersetzungsdateien (de.json, en.json)
```

---

## Backend-Modul-System (Rust)

### Registrierungsstelle Backend

Tauri-Commands werden an **einer** Stelle registriert:

```rust
// src-tauri/src/lib.rs  ← EINZIGE Stelle, die bei neuem Modul geändert wird

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            // tasks
            tasks::commands::create_task,
            tasks::commands::list_tasks,
            tasks::commands::update_task,
            tasks::commands::delete_task,
            tasks::commands::get_ai_advice,
            // chat
            chat::commands::create_conversation,
            chat::commands::list_conversations,
            chat::commands::get_conversation,
            chat::commands::delete_conversation,
            chat::commands::send_message,
            chat::commands::abort_generation,
            // registry
            registry::commands::list_models,
            registry::commands::download_model,
            registry::commands::delete_model,
            registry::commands::set_active_model,
            registry::commands::check_for_updates,
            // core
            core::commands::get_settings,
            core::commands::set_setting,
        ])
        .setup(|app| {
            core::db::init(app)?;
            core::ollama::start_sidecar(app)?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Fehler beim Starten der Anwendung");
}
```

### Verzeichnisstruktur Backend

```
src-tauri/src/
├── lib.rs             ← Registrierungsstelle (Builder + invoke_handler)
├── main.rs            ← Einstiegspunkt (ruft lib::run())
├── core/
│   ├── mod.rs
│   ├── commands.rs    ← Settings-Commands
│   ├── db.rs          ← SQLite/SQLCipher Initialisierung + Verbindungspool
│   ├── keystore.rs    ← OS-Keystore (Schlüsselableitung, Token-Storage)
│   ├── ollama.rs      ← Sidecar starten/stoppen, Health-Check
│   └── settings.rs    ← Settings-Logik
├── tasks/
│   ├── mod.rs
│   ├── model.rs       ← Task-Datenstruktur + DB-Queries
│   └── commands.rs    ← Tauri-Commands
├── chat/
│   ├── mod.rs
│   ├── model.rs       ← Conversation/Message-Datenstruktur + DB-Queries
│   ├── ollama_api.rs  ← Ollama /api/chat Integration + SSE-Streaming
│   └── commands.rs    ← Tauri-Commands
└── registry/
    ├── mod.rs
    ├── manifest.rs    ← Manifest laden, parsen, cachen
    ├── downloader.rs  ← HTTP-Download mit Fortschritt + Resume
    ├── model.rs       ← Model-State + DB-Queries
    └── commands.rs    ← Tauri-Commands
```

---

## Neues Modul hinzufügen — Schritt-für-Schritt

### Frontend (4 Schritte)

1. Verzeichnis `src/modules/{name}/` anlegen mit `index.ts`, `routes.tsx`, Komponenten.
2. `index.ts` exportiert eine `ModuleDefinition`-Konstante.
3. In `src/core/modules.ts` den Import und den Array-Eintrag hinzufügen.
4. i18n-Keys in `src/shared/i18n/de.json` und `en.json` ergänzen.

### Backend (3 Schritte)

1. Verzeichnis `src-tauri/src/{name}/` anlegen mit `mod.rs`, `model.rs`, `commands.rs`.
2. In `src-tauri/src/lib.rs` das Modul deklarieren (`mod {name};`) und Commands in `invoke_handler!` eintragen.
3. SQL-Migrations-Datei in `src-tauri/migrations/` für neue Tabellen hinzufügen.

**Kein anderer bestehender Code wird verändert.**

---

## Event-Bus zwischen Modulen

Module kommunizieren **nicht** direkt miteinander. Der einzige legale Kanal ist:

- **Globaler Zustand (Zustand):** Lesend, z. B. aktives Modell aus `settingsStore`
- **Tauri-Events (Core → Renderer):** Für asynchrone Benachrichtigungen, z. B. `registry:model-activated`

Ein Modul darf **keine** internen API-Funktionen eines anderen Moduls importieren.

---

## Phase-1-Module

| ID | Label (DE) | Pfad | Order |
|---|---|---|---|
| `tasks` | Aufgaben | `/tasks` | 1 |
| `chat` | Chat | `/chat` | 2 |
| `registry` | Modelle | `/models` | 3 |
| `settings` | Einstellungen | `/settings` | 4 |

`registry` und `settings` sind keine Feature-Module im engeren Sinne, folgen aber derselben Struktur und sind über dieselbe Seitenleiste erreichbar.
