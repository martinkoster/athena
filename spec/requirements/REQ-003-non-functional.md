# REQ-003 — Nicht-funktionale Anforderungen

**Version:** 0.3.0  
**Datum:** 2026-06-16  
**Status:** Freigegeben — alle offenen Fragen geschlossen

---

## NFR-301 — Plattformunterstützung

Die Anwendung muss nativ auf folgenden Betriebssystemen laufen:

| Plattform | Architekturen | Priorität |
|---|---|---|
| Windows 10 / 11 | x64 | Primär |
| macOS 13+ | x64 (Intel), ARM64 (Apple Silicon) | Primär |
| Linux (Ubuntu 22.04+, Debian 12+) | x64 | Sekundär |

- Jede Plattform erhält einen nativen Installer (`.exe` / `.dmg` / `.AppImage` oder `.deb`).
- Die Funktionalität ist auf allen Plattformen identisch.

## NFR-302 — Hardware-Mindestanforderungen

- Die Anwendung läuft auf Geräten **ohne dedizierte GPU** (CPU-only Inferenz via GGUF-Quantisierung).
- GPU-Beschleunigung (NVIDIA CUDA, Apple Metal) wird automatisch genutzt, sofern vorhanden.

| Komponente | Minimum | Empfohlen |
|---|---|---|
| RAM | 8 GB | 16 GB |
| Disk (App + 1 Modell) | 8 GB frei | 20 GB frei |
| CPU | x64, 4 Kerne | x64, 8+ Kerne |
| GPU | nicht erforderlich | NVIDIA RTX / Apple M-Series |

> Hinweis: Auf 8 GB RAM-Geräten werden ausschließlich kleine quantisierte Modellvarianten (≤ 7B Q4) empfohlen.

## NFR-303 — Performance

- Anwendungsstart (ohne Inferenz): < 5 Sekunden.
- UI-Interaktionen (Aufgaben anlegen, filtern, navigieren): < 200 ms.
- Erster generierter Token bei Inferenz (CPU, 7B Q4): < 15 Sekunden.
- Leerlauf-RAM-Verbrauch (Anwendung, ohne aktives Modell): < 200 MB.

## NFR-304 — Datenschutz & Sicherheit

- Keinerlei Netzwerkkommunikation nach außen im normalen Betrieb.
- Ausnahme: explizit vom Nutzer angestoßene Modell-Update-Prüfung (nur HTTPS, nur Modell-Metadaten / Binärdateien).
- Alle gespeicherten Daten (Tasks, Einstellungen, Modell-Registry) liegen im lokalen Nutzerprofil-Verzeichnis.
- Keine Telemetrie, keine Crash-Reports, keine Nutzungsstatistiken.

**Lokale Datenverschlüsselung:**
- Die SQLite-Datenbank wird mit **SQLCipher** verschlüsselt (AES-256-CBC).
- Der Verschlüsselungsschlüssel wird maschinenbezogen abgeleitet: Kombination aus gerätespezifischer Hardware-ID und einem appspezifischen Salt, deriviert via PBKDF2-HMAC-SHA256.
- Der abgeleitete Schlüssel wird im **OS-Keystore** gespeichert (Windows Credential Manager, macOS Keychain, Linux libsecret).
- Die Verschlüsselung ist für den Nutzer vollständig transparent — kein Passwort erforderlich.
- Schutzziel: Schutz der Daten bei direktem Dateisystemzugriff (z. B. Gerätediebstahl, gestohlene Disk).
- Der HF-API-Token (sofern konfiguriert) wird ebenfalls ausschließlich im OS-Keystore gespeichert, nie in Konfigurationsdateien im Klartext.

## NFR-305 — Modularität

- Das Kern-Framework (Shell, Navigation, Einstellungen, KI-Router, Modell-Registry) ist von den Feature-Modulen getrennt.
- Ein neues Feature-Modul kann hinzugefügt werden, ohne bestehende Module zu verändern.
- Module kommunizieren über ein definiertes internes Event-Bus-Interface oder Plugin-API.
- Phase-1-Modul (Task Manager) ist das erste Referenzmodul für diese Architektur.

## NFR-306 — Installierbarkeit & Updates

- Installer erfordert keine Admin-Rechte (User-scope Installation).
- Die Anwendung kann sich selbst aktualisieren (App-Updates).
- Modell-Updates werden separat über die Modell-Registry verwaltet (siehe REQ-004).
- Deinstallation hinterlässt keine Reste außerhalb des Installationsverzeichnisses.

## NFR-307 — Wartbarkeit & Testbarkeit

- Geschäftslogik (Task-Verwaltung, Prompt-Bau, Registry-Logik) ist unit-testbar und von UI-Code getrennt.
- Alle funktionalen Anforderungen aus `spec/requirements` sind als Akzeptanzkriterien in automatisierten Tests abbildbar.

## NFR-308 — Lokalisierung

- Unterstützte Sprachen: **Deutsch** und **Englisch** (beide standardmäßig enthalten).
- Alle UI-Strings sind externalisiert (keine hartkodierten Texte im Code); neue Sprachen können durch Hinzufügen einer Übersetzungsdatei ergänzt werden.
- KI-Output-Sprache wird im System-Prompt entsprechend der gewählten UI-Sprache gesetzt.

**Sprachauswahl:**
- Beim ersten Start wählt der Nutzer die Sprache explizit im Onboarding-Assistenten.
- Als Vorauswahl wird die Systemsprache des Betriebssystems vorgeschlagen (DE wenn System-Locale `de-*`, sonst EN).
- Die Sprache kann jederzeit in den Einstellungen geändert werden; die Änderung gilt sofort ohne Neustart.

---

## Offene Fragen

Keine offenen Fragen. Alle Anforderungen in diesem Dokument sind freigegeben.
