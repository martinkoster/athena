# DESIGN-000 — Systemarchitektur

**Version:** 1.0.0  
**Datum:** 2026-06-16  
**Status:** Freigegeben  
**Anforderungen:** REQ-000, REQ-002, REQ-003, REQ-004

---

## Überblick

Athena ist eine Tauri-2-Desktop-Anwendung mit einem Rust-Backend und einem React/TypeScript-Frontend. Alle Prozesse laufen lokal; kein externer Dienst wird im Normalbetrieb kontaktiert.

---

## Prozess-Modell

Die Anwendung besteht zur Laufzeit aus drei Prozessen:

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Athena Desktop App                           │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │               Renderer-Prozess  (WebView / Chromium)         │  │
│  │                React + TypeScript + Vite                     │  │
│  │                                                              │  │
│  │  ┌───────────┐ ┌───────────┐ ┌────────────┐ ┌───────────┐  │  │
│  │  │   Tasks   │ │   Chat    │ │  Modell-   │ │Einstellg. │  │  │
│  │  │   Modul   │ │   Modul   │ │  Registry  │ │           │  │  │
│  │  └─────┬─────┘ └─────┬─────┘ └─────┬──────┘ └─────┬─────┘  │  │
│  │        └─────────────┴─────────────┴───────────────┘        │  │
│  │                    App Shell + Router                        │  │
│  └───────────────────────────┬──────────────────────────────────┘  │
│                              │  Tauri IPC (invoke / listen)        │
│  ┌───────────────────────────▼──────────────────────────────────┐  │
│  │                 Core-Prozess  (Rust / Tauri 2)               │  │
│  │                                                              │  │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────────┐  │  │
│  │  │  tasks/  │ │  chat/   │ │registry/ │ │     core/     │  │  │
│  │  │ commands │ │ commands │ │ commands │ │  db · settings│  │  │
│  │  └──────────┘ └──────────┘ └──────────┘ │  keystore     │  │  │
│  │                                          │  ollama       │  │  │
│  └──────────────────────┬───────────────────┴───────┬───────┘  │  │
│                         │                           │           │  │
│  ┌──────────────────────▼──────────┐  ┌────────────▼─────────┐ │  │
│  │     Ollama Sidecar-Prozess      │  │  SQLite-Datei        │ │  │
│  │     http://127.0.0.1:11434      │  │  (SQLCipher AES-256) │ │  │
│  │  ┌──────────────────────────┐   │  │                      │ │  │
│  │  │  Aktives Modell (GGUF)   │   │  │  tasks               │ │  │
│  │  └──────────────────────────┘   │  │  conversations       │ │  │
│  └─────────────────────────────────┘  │  messages            │ │  │
│                                       │  model_state         │ │  │
│                                       │  settings            │ │  │
│                                       └──────────────────────┘ │  │
└─────────────────────────────────────────────────────────────────┘
```

### Prozess 1 — Renderer (WebView)

- Führt die React-Anwendung aus
- Kommuniziert mit dem Core-Prozess ausschließlich über Tauri IPC
- Kein direkter Dateisystem- oder Netzwerkzugriff

### Prozess 2 — Core (Rust / Tauri 2)

- Verwaltet Datenbank, Einstellungen, OS-Keystore, Ollama-Lifecycle
- Exponiert Tauri-Commands (RPC-artig: `invoke`) und Tauri-Events (Push: `emit`) an den Renderer
- Kommuniziert mit Ollama über `localhost`-HTTP

### Prozess 3 — Ollama Sidecar

- Wird von Tauri beim App-Start gestartet, beim App-Ende beendet
- Läuft vollständig lokal; nur über `127.0.0.1:11434` erreichbar
- Hält das aktive Modell im RAM

---

## Kommunikationsflüsse

### Tauri IPC — Invoke (Request/Response)

```
Renderer                    Core (Rust)
   │                            │
   │── invoke("create_task") ──►│
   │                            │── DB write
   │◄── Ok(task) ───────────────│
```

Wird verwendet für: CRUD-Operationen, Einstellungen lesen/schreiben, Registry-Zustand, Modell aktivieren.

### Tauri IPC — Events (Push / Streaming)

```
Core (Rust)                 Renderer
   │                            │
   │  [Ollama SSE stream]        │
   │── emit("chat:token") ──────►│  (pro Token)
   │── emit("chat:token") ──────►│
   │── emit("chat:done")  ──────►│
```

Wird verwendet für: Chat-Streaming, Download-Fortschritt, Modell-Ladestatus.

### Ollama HTTP (intern, Rust → Sidecar)

```
Core (Rust)                 Ollama (:11434)
   │                            │
   │── POST /api/chat ──────────►│
   │◄── SSE stream (tokens) ────│
```

Der Renderer bekommt den Ollama-HTTP-Verkehr nie direkt zu sehen.

---

## Starten und Beenden der Anwendung

**Startsequenz:**
1. Tauri startet Core-Prozess
2. Core öffnet/erstellt SQLite-Datenbank (SQLCipher-Schlüssel aus OS-Keystore)
3. Core startet Ollama-Sidecar (`ollama serve`)
4. Core wartet auf Ollama Health (`GET /api/version`) — max. 10 Sekunden
5. Core signalisiert Renderer: "bereit"
6. Renderer lädt aktives Modell aus Einstellungen und zeigt App-Shell

**Beendsequenz:**
1. Tauri empfängt Schließen-Signal
2. Core sendet SIGTERM an Ollama-Sidecar
3. Core schließt Datenbankverbindung
4. Prozess endet

---

## Netzwerkisolation

Ausgehende Verbindungen sind auf zwei explizite Szenarien beschränkt:

| Szenario | Ziel | Auslöser |
|---|---|---|
| Manifest-Update-Check | `raw.githubusercontent.com` | Manuell durch Nutzer |
| Modell-Download | `huggingface.co` | Manuell durch Nutzer |

Alle anderen ausgehenden Verbindungen sind nicht vorgesehen. Ollama kommuniziert nur mit `127.0.0.1`.

---

## Verzeichnisstruktur (Projektebene)

```
athena/
├── manifest/
│   └── models.json              ← Modell-Registry-Manifest (gepflegt vom Team)
├── spec/
│   ├── requirements/
│   └── design/
├── src/                         ← React/TypeScript Frontend
│   ├── core/
│   ├── modules/
│   └── shared/
├── src-tauri/                   ← Rust Backend
│   ├── src/
│   ├── binaries/                ← Ollama-Sidecar-Binaries (pro Plattform)
│   └── tauri.conf.json
└── package.json
```
