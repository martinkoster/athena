# Athena — Implementierungs-Roadmap

**Stand:** 2026-06-16  
**Projektgerüst:** abgeschlossen ✅

---

## Meilenstein-Übersicht

```
M0  Projektgerüst          ████████████████  ✅ abgeschlossen
M1  App-Grundgerüst läuft  ░░░░░░░░░░░░░░░░  ⬜ offen
M2  Modell-Registry         ░░░░░░░░░░░░░░░░  ⬜ offen  (benötigt M1)
M3  Task Manager            ░░░░░░░░░░░░░░░░  ⬜ offen  (benötigt M2)
M4  Chatbot                 ░░░░░░░░░░░░░░░░  ⬜ offen  (benötigt M2)
M5  Einstellungen           ░░░░░░░░░░░░░░░░  ⬜ offen  (benötigt M1)
M6  Onboarding              ░░░░░░░░░░░░░░░░  ⬜ offen  (benötigt M2, M5)
M7  Qualität & Schliff      ░░░░░░░░░░░░░░░░  ⬜ offen  (benötigt M3, M4)
M8  Distribution & Build    ░░░░░░░░░░░░░░░░  ⬜ offen  (benötigt M7)
```

**Empfohlene Reihenfolge:** M1 → M2 → M3 + M4 (parallel) → M5 → M6 → M7 → M8

---

## M1 — App-Grundgerüst läuft

**Ziel:** `npm run tauri dev` zeigt die App-Shell. Datenbank initialisiert sich, Ollama-Sidecar startet, alle 4 Module sind navigierbar.

**Definition of Done:** Die App öffnet sich, die Seitenleiste zeigt alle Module, Klicken wechselt die Ansicht (Platzhalter-Inhalte sind OK). Keine Fehler in der Rust-Konsole beim Start.

| Ticket | Beschreibung | Anforderung | Größe |
|---|---|---|---|
| M1-01 | Node.js LTS, Rust (rustup), VS C++ Build Tools installieren | SETUP.md | S |
| M1-02 | `npm install` durchführen, ersten erfolgreichen Dev-Build verifizieren | — | S |
| M1-03 | Placeholder-Icons erstellen (PNG 32×32, 128×128, ICO, ICNS) damit Tauri nicht crasht | NFR-305 | S |
| M1-04 | Ollama-Binary für Windows herunterladen → `src-tauri/binaries/ollama-x86_64-pc-windows-msvc.exe` | FR-205 | M |
| M1-05 | Ollama-Sidecar-Start verifizieren: Health-Check `GET /api/version` erfolgreich | FR-205 | M |
| M1-06 | DB-Initialisierung verifizieren: `athena.db` wird erstellt, Migration V1 läuft durch | NFR-304 | M |
| M1-07 | SQLCipher-Schlüssel: Keystore-Integration auf Windows testen (Credential Manager) | NFR-304 | M |
| M1-08 | App-Shell gerendert: Top Bar, Sidebar, Content-Bereich, alle 4 Module navigierbar | DESIGN-004 | S |
| M1-09 | i18n verifizieren: DE-Texte in Sidebar, EN-Fallback funktioniert | NFR-308 | S |

---

## M2 — Modell-Registry

**Ziel:** Nutzer kann Modelle aus dem Manifest sehen, herunterladen und aktivieren. Das aktive Modell erscheint im Top Bar.

**Definition of Done:** Mindestens ein Modell kann vollständig heruntergeladen, verifiziert und aktiviert werden. Der Download-Fortschritt ist sichtbar. Das aktive Modell wird korrekt im Top Bar angezeigt.

| Ticket | Beschreibung | Anforderung | Größe |
|---|---|---|---|
| M2-01 | Manifest-Deserialisierung verifizieren: `list_models` Command liefert korrekte Daten | FR-401 | S |
| M2-02 | Registry-Seite: Modellkarten mit Name, Familie, Quantisierung, Größe, RAM-Anforderung | FR-403 | M |
| M2-03 | Status-Badges: `Nicht installiert` / `Installiert` / `Aktiv` / `Update verfügbar` | FR-403 | S |
| M2-04 | Schloss-Icon für `requiresAuth: true` Modelle | FR-403, FR-403 | S |
| M2-05 | Filter-Leiste: nach Familie, CPU-geeignet, Status | FR-403 | M |
| M2-06 | Download starten: Hintergrunddownload via `download_model` Command | FR-404 | M |
| M2-07 | Fortschrittsbalken: Tauri-Event `registry:download-progress` empfangen und anzeigen | FR-404 | M |
| M2-08 | SHA-256-Verifikation nach Download (Rust-Backend) | FR-405 | M |
| M2-09 | Modell aktivieren: `set_active_model` Command + Ollama Modelfile registrieren | FR-407 | M |
| M2-10 | Aktives Modell im Top Bar anzeigen (aus Zustand-Store, wird beim Start aus DB geladen) | FR-407 | S |
| M2-11 | Modell entfernen: Button + Bestätigungsdialog | FR-408 | S |
| M2-12 | Download abbrechen (Pause / Resume) | FR-404 | L |
| M2-13 | "Auf Updates prüfen" Button: Remote-Manifest laden, Diff anzeigen | FR-406 | M |
| M2-14 | HF-Token-Eingabefeld (Vorschau für Einstellungen): Token im OS-Keystore speichern | FR-403 | M |

---

## M3 — Task Manager

**Ziel:** Vollständige Aufgabenverwaltung. Aufgaben erstellen, bearbeiten, löschen, Status wechseln, filtern/sortieren. KI-Ratschlag pro Aufgabe.

**Definition of Done:** Alle FR-101 bis FR-108 (REQ-001) sind implementiert und manuell getestet. KI-Ratschlag liefert eine Antwort vom aktiven Modell.

| Ticket | Beschreibung | Anforderung | Größe |
|---|---|---|---|
| M3-01 | Task-Liste: Card- oder Tabellen-Layout mit Titel, Status, Priorität, Fälligkeitsdatum | FR-101, FR-105 | M |
| M3-02 | Überfällige Tasks rot hervorheben; heute fällige Tasks gelb markieren | FR-106 | S |
| M3-03 | Task erstellen: Formular (Titel Pflicht, Beschreibung, Priorität, Datum) | FR-101 | M |
| M3-04 | Task bearbeiten: Modal oder Inline-Edit mit allen Feldern | FR-102 | M |
| M3-05 | Task löschen: Bestätigungsdialog | FR-103 | S |
| M3-06 | Status schnell ändern: Dropdown oder Klick-Zyklus (`Offen → In Bearbeitung → Erledigt`) | FR-104 | S |
| M3-07 | Erledigte Tasks ausblenden / einblenden (Toggle) | FR-104, FR-105 | S |
| M3-08 | Filtern: nach Status, Priorität, Fälligkeitszeitraum (überfällig / heute / Woche / alle) | FR-105 | M |
| M3-09 | Sortieren: nach Fälligkeitsdatum, Priorität, Erstellungsdatum | FR-105 | S |
| M3-10 | Kontext-Menü / Schnellaktionen per Button-Leiste oder Rechtsklick | FR-108 | S |
| M3-11 | KI-Ratschlag: Button pro Task, Ladezustand während Inference | FR-107 | M |
| M3-12 | KI-Ratschlag: Anzeige inline unter der Aufgabe | FR-107 | S |
| M3-13 | KI-Ratschlag: Re-Generate-Button | FR-107 | S |
| M3-14 | Kein-Modell-aktiv-Hinweis: KI-Buttons deaktivieren + Link zur Registry | NFR-304 | S |
| M3-15 | Leerzustand: "Keine Aufgaben" mit "Erste Aufgabe erstellen"-CTA | FR-105 | S |

---

## M4 — Chatbot

**Ziel:** Vollständige Konversationsfunktion. Nachrichten senden, Antworten streamen, Konversationen persistieren, Markdown rendern.

**Definition of Done:** Alle FR-501 bis FR-511 (REQ-005) sind implementiert und manuell getestet. Streaming zeigt Token-für-Token. Code-Blöcke haben Syntax-Highlighting. Konversationen überleben einen App-Neustart.

| Ticket | Beschreibung | Anforderung | Größe |
|---|---|---|---|
| M4-01 | Chat-Layout: Konversations-Sidebar (links) + Chat-Bereich (rechts) | FR-505 | M |
| M4-02 | Konversationsliste: Titel, Datum, verwendetes Modell | FR-505 | S |
| M4-03 | Neue Konversation starten (Button, verwendet aktives Modell) | FR-501 | S |
| M4-04 | Konversation öffnen / fortsetzen | FR-505 | S |
| M4-05 | Konversation umbenennen (Doppelklick auf Titel) | FR-506 | S |
| M4-06 | Konversation löschen (mit Bestätigung) | FR-507 | S |
| M4-07 | Nachrichteneingabe: Eingabefeld, Enter = Senden, Shift+Enter = Zeilenumbruch | FR-502 | S |
| M4-08 | Nachrichten-Blasen: Nutzer rechts, Assistent links | FR-502 | S |
| M4-09 | Streaming: Tauri-Events `chat:token` empfangen → temporäre Assistent-Blase aufbauen | FR-502 | L |
| M4-10 | `chat:done` Event: temporäre Blase durch persistierten Text aus DB ersetzen | FR-502 | M |
| M4-11 | Abort-Button während aktiver Generierung | FR-502 | M |
| M4-12 | Markdown-Rendering: Fett, Kursiv, Listen, Überschriften, Blockquotes, Tabellen | FR-503 | M |
| M4-13 | Code-Blöcke: Syntax-Highlighting (react-syntax-highlighter) | FR-503 | M |
| M4-14 | "Kopieren"-Button pro Code-Block | FR-503 | S |
| M4-15 | "Kopieren"-Button pro Antwort (Plaintext) | FR-510 | S |
| M4-16 | Auto-Titel aus erster Nutzernachricht (Backend bereits implementiert) | FR-506 | S |
| M4-17 | Kontextfenster-Indikator: Hinweisbanner wenn Limit nahezu erreicht | FR-508 | M |
| M4-18 | System-Prompt pro Konversation: optionaler Eingabe-Collapse beim Erstellen | FR-509 | M |
| M4-19 | Modell-Anzeige im Chat-Header | FR-501 | S |
| M4-20 | Leerzustand: "Kein aktives Gespräch" mit CTA | FR-511 | S |
| M4-21 | Fehler-Bubble bei fehlgeschlagener Inference | FR-511 | S |

---

## M5 — Einstellungen

**Ziel:** Alle konfigurierbaren Werte sind über die Einstellungsseite zugänglich und werden persistent gespeichert.

**Definition of Done:** Jede Einstellung kann geändert werden, überlebt einen Neustart und wirkt sich korrekt auf die App aus.

| Ticket | Beschreibung | Anforderung | Größe |
|---|---|---|---|
| M5-01 | Einstellungsseite mit Sektionen: Allgemein, KI, Netzwerk | DESIGN-003 | S |
| M5-02 | Sprachauswahl DE / EN — Änderung sofort wirksam (i18n-Reload) | NFR-308 | S |
| M5-03 | Theme-Auswahl: Hell / Dunkel / System (Tailwind `dark:`-Klassen) | NFR-304 | M |
| M5-04 | HF-Token: Eingabe, Anzeige (maskiert), Löschen — gespeichert im OS-Keystore | FR-403 | M |
| M5-05 | Proxy-Konfiguration: Modus (System / Manuell / Kein) + optionale URL + Credentials | FR-411 | L |
| M5-06 | Proxy-Credentials im OS-Keystore (nicht in `settings`-Tabelle) | FR-411, NFR-304 | M |
| M5-07 | Standard-System-Prompt für Chat (Freitext-Textarea) | FR-509 | S |
| M5-08 | App-Version anzeigen (aus `tauri.conf.json`) | — | S |
| M5-09 | Manifest-Update-URL (ausklappbar / "Erweitert"-Sektion) | FR-401 | S |

---

## M6 — Onboarding-Assistent

**Ziel:** Beim ersten Start durchläuft der Nutzer einen 4-Schritte-Assistenten. Danach ist die App sofort nutzbar.

**Definition of Done:** Neuer Nutzer kann Athena ohne Vorkenntnisse in Betrieb nehmen. Nach dem Onboarding ist mindestens ein Modell aktiv.

| Ticket | Beschreibung | Anforderung | Größe |
|---|---|---|---|
| M6-01 | Onboarding-Guard: beim ersten Start (Flag `onboarding.completed = false`) zu `/onboarding` | FR-409 | S |
| M6-02 | Schritt 1: Sprachauswahl DE / EN, Vorauswahl aus System-Locale | FR-409, NFR-308 | S |
| M6-03 | Schritt 2: Hardware-Erkennung — verfügbarer RAM und GPU-Typ ermitteln (Rust) | FR-409 | M |
| M6-04 | Schritt 2: Modell-Empfehlungskarten basierend auf Hardware | FR-409 | M |
| M6-05 | Schritt 3: Modell herunterladen mit Fortschrittsbalken und Fehlerbehandlung | FR-409 | M |
| M6-06 | Schritt 3: Hinweis bei fehlender Internetverbindung | FR-409 | S |
| M6-07 | Schritt 4: "Athena ist bereit" — Navigation zu `/tasks`, Flag setzen | FR-409 | S |
| M6-08 | Onboarding aus Einstellungen erneut starten | FR-409 | S |

---

## M7 — Qualität & Schliff

**Ziel:** Produktionsreife UX. Fehlerbehandlung ist vollständig, Dark Mode funktioniert, Barrierefreiheit ist grundlegend sichergestellt.

**Definition of Done:** Kein Feature zeigt einen weißen Bildschirm bei Fehlern. Dark Mode ist vollständig. Alle interaktiven Elemente sind per Tastatur erreichbar.

| Ticket | Beschreibung | Anforderung | Größe |
|---|---|---|---|
| M7-01 | Dark Mode vollständig: alle Komponenten mit `dark:`-Tailwind-Klassen versehen | NFR-308 | L |
| M7-02 | Error Boundary in App-Shell: zeigt Fehlerseite mit Neustart-Option | DESIGN-004 | S |
| M7-03 | Ollama nicht verfügbar: einmaliger Hinweis beim Start + inline in KI-Features | FR-207, FR-511 | S |
| M7-04 | Kein aktives Modell: Hinweis in Tasks + Chat mit Link zur Registry | FR-207, FR-511 | S |
| M7-05 | Skeleton-Loader für Listen (Tasks, Konversationen, Modelle) | — | M |
| M7-06 | Toast-Benachrichtigungen: "Aufgabe erstellt", "Kopiert!", "Modell aktiviert", etc. | — | M |
| M7-07 | ARIA-Labels für alle Icon-only-Buttons (Sidebar, Toolbar) | NFR-307 | S |
| M7-08 | Focus-Trap in allen Modals und Dialogen | NFR-307 | S |
| M7-09 | Tab-Reihenfolge verifizieren (alle interaktiven Elemente erreichbar) | NFR-307 | M |
| M7-10 | Proxy-Einstellungen im HTTP-Client nutzen (reqwest `ProxyConfig` aus Settings laden) | FR-411 | M |
| M7-11 | Performance: TanStack Query Cache warm halten, unnötige Re-Renders vermeiden | NFR-303 | M |
| M7-12 | Startzeit messen und unter 5 Sekunden halten | NFR-303 | S |

---

## M8 — Distribution & Build

**Ziel:** Produktions-Installer für Windows, macOS und Linux. CI/CD-Pipeline für automatisierte Builds.

**Definition of Done:** `npm run tauri build` produziert einen signierten, installierbaren Installer für alle 3 Plattformen. GitHub Actions Build-Matrix läuft fehlerfrei durch.

| Ticket | Beschreibung | Anforderung | Größe |
|---|---|---|---|
| M8-01 | Ollama-Binaries für alle Plattformen beschaffen und unter `src-tauri/binaries/` ablegen | NFR-301 | M |
| M8-02 | App-Icons in allen Auflösungen erstellen (256×256 PNG → ICO/ICNS generieren) | NFR-305 | S |
| M8-03 | SHA-256-Prüfsummen der GGUF-Dateien berechnen und in `manifest/models.json` eintragen | FR-405 | M |
| M8-04 | Windows-Build: `npm run tauri build` → `.exe`-Installer verifizieren | NFR-301 | M |
| M8-05 | macOS-Build: `.dmg`-Installer verifizieren (Intel + Apple Silicon) | NFR-301 | M |
| M8-06 | Linux-Build: `.AppImage` und/oder `.deb` verifizieren | NFR-301 | M |
| M8-07 | GitHub Actions Build-Matrix: Win/macOS/Linux parallel bauen | DESIGN-001 | L |
| M8-08 | CI: Manifest-Schema-Validierung (`ajv` oder `jsonschema`) | FR-401 | S |
| M8-09 | CI: TypeScript-Typecheck und `cargo check` als Pflicht-Schritte | NFR-306 | S |
| M8-10 | Code-Signing Windows (Authenticode-Zertifikat) | NFR-305 | L |
| M8-11 | Code-Signing macOS (Apple Developer ID + Notarisierung) | NFR-305 | L |
| M8-12 | Release-Workflow: Installer + `manifest/models.json` als GitHub-Release-Assets veröffentlichen | FR-401 | M |

---

## Abhängigkeitsdiagramm

```
M1 (Grundgerüst)
 └── M2 (Registry)
      ├── M3 (Tasks)      ─┐
      └── M4 (Chatbot)    ─┤
                           ├── M7 (Qualität)
M1 ──── M5 (Settings) ────┤        │
              │             │        └── M8 (Distribution)
              └── M6 (Onboarding) ──┘
```

---

## Ticket-Größen

| Symbol | Bedeutung | Typische Dauer (Richtwert) |
|---|---|---|
| S | Small — einfache Änderung, klare Lösung | < 2 Stunden |
| M | Medium — mehrere Komponenten, etwas Abstimmung | 2–6 Stunden |
| L | Large — komplex, mehrere Schichten oder Unsicherheiten | > 6 Stunden |

---

## Ticket-Zählung pro Meilenstein

| Meilenstein | S | M | L | Gesamt |
|---|---|---|---|---|
| M1 | 4 | 4 | 0 | **9** |
| M2 | 4 | 8 | 1 | **14** |
| M3 | 7 | 4 | 0 | **15** |
| M4 | 12 | 6 | 2 | **21** |
| M5 | 5 | 3 | 1 | **9** |
| M6 | 4 | 3 | 0 | **8** |
| M7 | 5 | 5 | 1 | **12** |
| M8 | 3 | 5 | 3 | **12** |
| **Gesamt** | **44** | **38** | **8** | **100** |
