# DESIGN-001 — Technology Stack

**Version:** 1.0.0  
**Datum:** 2026-06-16  
**Status:** Freigegeben  
**Anforderungen:** REQ-003 (NFR-301 bis NFR-307)

---

## Entschiedener Stack

### Desktop-Framework: Tauri 2

| Eigenschaft | Wert |
|---|---|
| Version | 2.x (latest stable) |
| Sprache (Backend) | Rust (stable toolchain) |
| Renderer | System-WebView (WebView2 / WKWebView / WebKitGTK) |
| IPC | Tauri Commands + Tauri Events |

**Begründung:**
- Kein gebündeltes Chromium → Installer ~5 MB statt ~150 MB (Electron)
- Native Binaries für Windows, macOS, Linux aus einem Codebase
- Rust-Backend bietet direkte OS-Integration (Keystore, Prozessverwaltung) ohne Node.js-Layer
- Tauri 2 hat stabile Plugin-API für Sidecar-Prozesse

### Frontend

| Bibliothek | Version | Zweck |
|---|---|---|
| React | 18.x | UI-Komponentensystem |
| TypeScript | 5.x | Typsicherheit |
| Vite | 5.x | Build-Tool / Dev-Server |
| React Router | 6.x | Client-seitiges Routing (Module als Routes) |
| Zustand | 4.x | Globaler UI-State (aktives Modell, Einstellungen) |
| TanStack Query | 5.x | Asynchroner Server-State (Tasks, Conversations, Registry) |
| Tailwind CSS | 3.x | Utility-first Styling |
| lucide-react | latest | Icon-Set (konsistent, tree-shakeable) |
| react-markdown | 9.x | Markdown-Rendering in Chat-Antworten |
| react-syntax-highlighter | 15.x | Code-Highlighting in Markdown-Blöcken |

**Begründung React + Vite:** Größtes Ökosystem, bestgeprüfte Tauri-Integration, breite Entwicklerbekanntheit.

### Backend (Rust Crates)

| Crate | Version | Zweck |
|---|---|---|
| `tauri` | 2.x | Desktop-Framework-Core |
| `tauri-plugin-shell` | 2.x | Ollama-Sidecar starten/beenden |
| `rusqlite` | 0.31.x | SQLite-Datenbankzugriff |
| `rusqlite` (Feature `bundled-sqlcipher`) | — | SQLCipher AES-256-Verschlüsselung |
| `refinery` | 0.8.x | Datenbankmigrationen (versioniert) |
| `reqwest` | 0.12.x | HTTP-Client (Manifest-Download, Modell-Download) |
| `keyring` | 2.x | OS-Keystore (Win Credential Manager / macOS Keychain / libsecret) |
| `serde` / `serde_json` | 1.x | JSON-Serialisierung (Manifest, IPC-Payloads) |
| `uuid` | 1.x | UUID-Generierung für IDs |
| `tokio` | 1.x | Async-Runtime |
| `sha2` | 0.10.x | SHA-256 für Modell-Prüfsummen |
| `futures-util` | 0.3.x | Stream-Verarbeitung (Ollama SSE) |
| `anyhow` | 1.x | Fehlerbehandlung |

### Inferenz-Engine: Ollama

| Eigenschaft | Wert |
|---|---|
| Deployment | Tauri Sidecar (gebündeltes Binary pro Plattform) |
| Kommunikation | HTTP REST + SSE, `http://127.0.0.1:11434` |
| Modell-Format | GGUF (Q4_K_M, Q5_K_M, Q8_0) |
| Modell-Speicherort | `{UserDataDir}/athena/models/` |

Ollama-Binaries werden als Tauri-Sidecar pro Zielplattform gebündelt:

| Plattform | Binary-Name |
|---|---|
| Windows x64 | `ollama-x86_64-pc-windows-msvc.exe` |
| macOS x64 | `ollama-x86_64-apple-darwin` |
| macOS ARM64 | `ollama-aarch64-apple-darwin` |
| Linux x64 | `ollama-x86_64-unknown-linux-gnu` |

### Datenbank: SQLite + SQLCipher

| Eigenschaft | Wert |
|---|---|
| Dateiname | `athena.db` |
| Speicherort | `{UserDataDir}/athena/athena.db` |
| Verschlüsselung | SQLCipher, AES-256-CBC |
| Schlüsselableitung | PBKDF2-HMAC-SHA256, 600 000 Iterationen |
| Schlüssel-Storage | OS-Keystore via `keyring` Crate |
| Migration | `refinery` (SQL-Dateien unter `src-tauri/migrations/`) |

### Testing

| Ebene | Werkzeug |
|---|---|
| Rust Unit- und Integrationstests | `cargo test` |
| React Komponententests | Vitest + Testing Library |
| End-to-End | Tauri WebDriver (Phase 1: manuell) |

### CI/CD

| Schritt | Werkzeug |
|---|---|
| Build-Matrix (Win/macOS/Linux) | GitHub Actions |
| Manifest-Schema-Validierung | `ajv` (JSON Schema) in CI |
| Installer-Signing | plattformspezifisch (Code-Signing-Zertifikat) |
| Release | GitHub Releases (Installer + `models.json` als Asset) |

---

## Bewusst nicht gewählt

| Alternative | Warum nicht |
|---|---|
| Electron | ~150 MB Overhead, gebündeltes Chromium, höherer RAM-Verbrauch |
| Python-Backend | Schwierigere Distribution, langsamere Startzeit |
| llama.cpp direkt | Weniger Modell-Unterstützung, kein vorgefertigter Modell-Manager |
| LM Studio | Nicht einbettbar als Bibliothek; separate Anwendung |
| WPF / .NET | Nur Windows; kein Cross-Platform |
