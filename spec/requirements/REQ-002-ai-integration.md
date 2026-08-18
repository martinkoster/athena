# REQ-002 — Lokale KI-Integration

**Version:** 0.2.0  
**Datum:** 2026-06-16  
**Status:** Freigegeben (alle kritischen offenen Fragen geschlossen)

---

## Funktionale Anforderungen

### FR-201 — Lokale Inferenz (kein Internet im Betrieb)

- Die KI-Inferenz findet ausschließlich auf dem lokalen Gerät statt.
- Im normalen Betrieb darf keinerlei Netzwerkkommunikation nach außen stattfinden.
- Ausnahme: explizit vom Nutzer angestoßene Modell-Updates (siehe REQ-004).
- Die Anwendung ist nach der Ersteinrichtung vollständig offline nutzbar.

### FR-202 — Unterstützte Modell-Familien

Die Anwendung unterstützt folgende Modell-Familien out-of-the-box:

| Modell-Familie | Beispiel-Modelle | Quelle |
|---|---|---|
| Mistral | Mistral 7B Instruct, Mistral Small | Hugging Face / Ollama |
| Meta LLaMA | LLaMA 3.1 (8B, 70B), LLaMA 3.2 | Hugging Face / Ollama |
| Microsoft Phi | Phi-3 Mini, Phi-4 Mini | Hugging Face / Ollama |
| Google Gemma | Gemma 2 (2B, 9B) | Hugging Face / Ollama |
| Alibaba Qwen | Qwen2.5 (3B, 7B, 14B) | Hugging Face / Ollama |
| DeepSeek | DeepSeek-R1 Distill (7B, 14B) | Hugging Face / Ollama |
| OpenAI GPT-OSS | GPT-4o Mini OSS (und zukünftige Releases) | Hugging Face / Ollama |

> GPT-OSS bezeichnet OpenAIs open-source Modelle (lokal betreibbar, kein API-Call, kein Datentransfer nach außen). Sie sind mit Standard-Inference-Engines kompatibel.

### FR-203 — Modellauswahl in der Anwendung

- Der Nutzer kann das aktive Modell über die Modell-Registry-Seite oder ein Schnellauswahl-Dropdown wechseln.
- Die Anwendung zeigt für jedes Modell an: Name, Version, Größe (auf Disk), Status (verfügbar / herunterladbar / aktualisierbar).
- Ein Modellwechsel ist ohne Neustart der Anwendung möglich.
- Das zuletzt verwendete Modell wird beim nächsten Start automatisch geladen.

### FR-204 — Modell-Bereitstellung

**Erststart-Download:**
- Der Installer enthält nur die Anwendung, die eingebettete Inference-Engine (Ollama) und das eingebettete Basis-Manifest (JSON mit Hugging-Face-URLs aller bekannten Modelle).
- Modell-Binaries werden **nicht** in den Installer eingebettet (zu groß: 2–70 GB pro Modell).
- Beim ersten Start lädt der Nutzer über den Onboarding-Assistenten mindestens ein Modell herunter (Internet erforderlich).
- Die Anwendung weiß dank des eingebetteten Manifests bereits beim ersten Start, welche Modelle verfügbar sind und woher sie bezogen werden (Hugging Face).

**Modell-Updates nach Ersteinrichtung:**
- Die Anwendung kann auf explizite Nutzeranfrage online nach Updates für installierte Modelle prüfen (siehe REQ-004, FR-406).
- Nach einem Update kehrt die Anwendung in den Offline-Modus zurück.
- Updates werden ausschließlich vom Nutzer angestoßen, niemals automatisch im Hintergrund.

### FR-205 — Inferenz-Engine

- Die Anwendung bündelt **Ollama** als Inferenz-Engine (läuft als lokaler Hintergrundprozess, `localhost` only).
- Ollama wird beim App-Start automatisch gestartet und beim App-Ende beendet.
- CPU-Inferenz wird vollständig unterstützt (kein dediziertes GPU erforderlich, siehe NFR-302).
- GPU-Beschleunigung (CUDA für NVIDIA, Metal für Apple Silicon) wird automatisch genutzt, sofern vorhanden.
- Quantisierte Modellvarianten (GGUF Q4/Q5/Q8) werden bevorzugt, um RAM-Bedarf zu senken.

### FR-206 — Prompt-Management

- System-Prompts für KI-Funktionen (z. B. Aufgaben-Ratschlag) sind im Quellcode als konfigurierbare Templates versioniert.
- Die Sprache des KI-Outputs wird im System-Prompt explizit vorgegeben (Deutsch / Englisch gemäß UI-Sprache).
- Prompts sind je Modul isoliert und können ohne Änderung anderer Module angepasst werden.

### FR-207 — Fehlerbehandlung bei KI-Aufrufen

- Ist kein Modell geladen oder Ollama nicht erreichbar, zeigt die Anwendung eine verständliche Fehlermeldung mit Lösungshinweis.
- Zeitüberschreitungen bei der Inferenz (> 120 Sekunden) werden abgefangen; der Nutzer kann den Vorgang abbrechen.
- Ein laufender Inferenz-Request kann jederzeit vom Nutzer abgebrochen werden.

---

## Geschlossene offene Fragen

| ID | Frage | Antwort |
|---|---|---|
| OF-201 | Proprietäre OpenAI-API? | Nein. Nur lokal betreibbare Open-Source-Modelle, inkl. OpenAI GPT-OSS. |
| OF-202 | Modell-Bereitstellung? | Erststart-Download via integrierter Modell-Registry; Installer enthält kein Modell-Binary. |
| OF-203 | Mindest-Hardware? | CPU-only muss unterstützt werden. GPU optional. |
| OF-204 | Eigener Inference-Server? | Ollama wird von Athena gebündelt und automatisch verwaltet. |
| OF-205 | "Build-Zeit" = CI/CD oder Erststart? | Erststart-Download. Installer enthält nur App + Ollama + eingebettetes Manifest. |

## Offene Fragen

Keine kritischen offenen Fragen für REQ-002. Restliche Punkte: siehe REQ-004 (OF-406, OF-407).
