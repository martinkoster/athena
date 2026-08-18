# REQ-004 — Modell-Registry

**Version:** 0.3.0  
**Datum:** 2026-06-16  
**Status:** Freigegeben — alle offenen Fragen geschlossen

---

## Überblick

Die Modell-Registry ist eine zentrale Kern-Komponente von Athena. Sie verwaltet den vollständigen Lebenszyklus aller KI-Modelle: Bekanntmachung (via Manifest), Download von Hugging Face, Integritätsprüfung, Versionierung und Aktivierung.

Die Anwendung wird mit einem eingebetteten Basis-Manifest ausgeliefert, sodass alle bekannten Modelle bereits beim Erststart sichtbar sind — ohne Internetverbindung. Der eigentliche Download erfordert Internet.

---

## Das Manifest — Definition, Struktur, Pflege

### Was ist das Manifest?

Das Manifest ist eine einzelne JSON-Datei (`models.json`), die die vollständige Liste aller von Athena unterstützten KI-Modelle beschreibt. Es ist die einzige Quelle, aus der Athena erfährt:

- welche Modelle es gibt,
- wo sie auf Hugging Face liegen (Repo + Dateiname),
- welche Version, Größe und Prüfsumme sie haben,
- welche Hardware-Mindestanforderungen sie stellen,
- ob ein HF-Token für den Download erforderlich ist.

Das Manifest enthält keine Modell-Binaries — nur Metadaten und Download-Koordinaten.

### Vollständiges Manifest-Schema

```json
{
  "manifestVersion": "1.2.0",
  "generatedAt": "2026-06-16T00:00:00Z",
  "minimumAppVersion": "1.0.0",
  "models": [
    {
      "id": "mistral-7b-instruct-v03-q4_k_m",
      "family": "mistral",
      "displayName": "Mistral 7B Instruct v0.3 (Q4_K_M)",
      "description": "Kompaktes Instruktionsmodell, gut für Deutsch und Englisch, CPU-tauglich.",
      "modelVersion": "0.3.0",
      "format": "gguf",
      "quantization": "Q4_K_M",
      "sizeBytes": 4368438272,
      "source": {
        "type": "huggingface",
        "repo": "TheBloke/Mistral-7B-Instruct-v0.3-GGUF",
        "filename": "mistral-7b-instruct-v0.3.Q4_K_M.gguf",
        "requiresAuth": false
      },
      "sha256": "e5b9b3b4c2a1f8d6e3c0b7a4d1f2e9c6b3a0d7f4e1c8b5a2f9e6c3b0a7d4f1",
      "minRamBytes": 6442450944,
      "recommendedForCpuOnly": true,
      "languages": ["de", "en", "fr", "es"],
      "tags": ["chat", "instruct", "general"],
      "ollamaTag": "mistral:7b-instruct-v0.3-q4_K_M",
      "deprecated": false
    },
    {
      "id": "llama3-8b-instruct-q4_k_m",
      "family": "llama",
      "displayName": "LLaMA 3 8B Instruct (Q4_K_M)",
      "description": "Metas LLaMA 3, 8B Parameter. Benötigt HF-Account mit akzeptierter Meta-Lizenz.",
      "modelVersion": "3.0.0",
      "format": "gguf",
      "quantization": "Q4_K_M",
      "sizeBytes": 4920000000,
      "source": {
        "type": "huggingface",
        "repo": "meta-llama/Meta-Llama-3-8B-Instruct-GGUF",
        "filename": "Meta-Llama-3-8B-Instruct-Q4_K_M.gguf",
        "requiresAuth": true,
        "authHint": "Akzeptiere die Meta-Lizenz auf huggingface.co/meta-llama und trage deinen HF-Token in Einstellungen > KI ein."
      },
      "sha256": "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2",
      "minRamBytes": 7516192768,
      "recommendedForCpuOnly": true,
      "languages": ["de", "en"],
      "tags": ["chat", "instruct", "general"],
      "ollamaTag": "llama3:8b-instruct-q4_K_M",
      "deprecated": false
    }
  ]
}
```

**Feldbeschreibungen (Top-Level):**

| Feld | Typ | Pflicht | Beschreibung |
|---|---|---|---|
| `manifestVersion` | string (Semver) | ja | Version des Manifests selbst. Wird bei jeder Änderung erhöht. |
| `generatedAt` | string (ISO 8601) | ja | Zeitstempel der letzten Manifest-Aktualisierung. |
| `minimumAppVersion` | string (Semver) | ja | Älteste Athena-Version, die dieses Manifest versteht. Athena ignoriert Manifeste, für die es zu alt ist. |
| `models` | array | ja | Liste aller bekannten Modell-Einträge. |

**Feldbeschreibungen (pro Modell):**

| Feld | Typ | Pflicht | Beschreibung |
|---|---|---|---|
| `id` | string | ja | Eindeutiger, stabiler Bezeichner (Kebab-Case). Ändert sich nie nach Erstveröffentlichung. |
| `family` | string | ja | Modell-Familie: `mistral`, `llama`, `phi`, `gemma`, `qwen`, `deepseek`, `gpt-oss`. |
| `displayName` | string | ja | Anzeigename in der UI. |
| `description` | string | ja | Kurzbeschreibung für den Nutzer (DE). |
| `modelVersion` | string (Semver) | ja | Version des Modells (nicht des Manifests). |
| `format` | string | ja | Immer `gguf` in Phase 1. |
| `quantization` | string | ja | GGUF-Quantisierungsstufe: `Q4_K_M`, `Q5_K_M`, `Q8_0`, `F16`, etc. |
| `sizeBytes` | integer | ja | Exakte Dateigröße des GGUF-Binary in Bytes. |
| `source.type` | string | ja | Immer `huggingface` in Phase 1. |
| `source.repo` | string | ja | HF-Repository im Format `{owner}/{repo}`. |
| `source.filename` | string | ja | Dateiname der GGUF-Datei im Repository. |
| `source.requiresAuth` | boolean | ja | `true` wenn HF-Token für Download erforderlich. |
| `source.authHint` | string | nein | Hinweistext für den Nutzer, wenn `requiresAuth: true`. |
| `sha256` | string | ja | SHA-256-Prüfsumme der GGUF-Datei (Hex-kodiert). |
| `minRamBytes` | integer | ja | Mindest-RAM-Bedarf für dieses Modell in Bytes. |
| `recommendedForCpuOnly` | boolean | ja | `true` wenn das Modell auch auf CPU-only-Geräten sinnvoll nutzbar ist. |
| `languages` | array of string | ja | ISO-639-1-Codes der Sprachen, für die das Modell optimiert ist. |
| `tags` | array of string | nein | Freitags zur Kategorisierung: `chat`, `instruct`, `code`, `reasoning`, etc. |
| `ollamaTag` | string | ja | Ollama-internes Modell-Tag zum Laden des Modells via Ollama-API. |
| `deprecated` | boolean | ja | `true` wenn das Modell nicht mehr empfohlen wird (bleibt im Manifest, wird in der UI als veraltet markiert). |

### Wo wird das Manifest gehostet?

Das Manifest lebt im **Athena-GitHub-Repository** im Verzeichnis `manifest/`:

```
github.com/{org}/athena
└── manifest/
    └── models.json          ← das Manifest
```

Die Canonical-URL für aktuelle Manifeste lautet:
```
https://raw.githubusercontent.com/{org}/athena/main/manifest/models.json
```

Diese URL ist als Build-Konstante (`MANIFEST_UPDATE_URL`) in der Anwendung hinterlegt und kann pro Build konfiguriert werden.

Das Manifest wird **zusätzlich** bei jedem Release als Datei-Asset im GitHub-Release veröffentlicht, so dass die in den Installer eingebettete Version stets nachvollziehbar ist.

### Wer pflegt das Manifest — und wie?

**Verantwortung:** Das Athena-Entwicklungsteam. Es gibt keinen automatischen Prozess, der Einträge hinzufügt — jede Änderung ist eine bewusste redaktionelle Entscheidung.

**Prozess zum Hinzufügen eines neuen Modells:**

1. GGUF-Datei auf Hugging Face identifizieren (Repo + Dateiname + Version).
2. SHA-256-Prüfsumme der Datei berechnen:
   ```bash
   # Datei herunterladen und Prüfsumme berechnen
   sha256sum mistral-7b-instruct-v0.3.Q4_K_M.gguf
   ```
3. Dateigröße in Bytes bestimmen.
4. Neuen Eintrag in `manifest/models.json` ergänzen (alle Pflichtfelder ausfüllen).
5. `manifestVersion` nach Semver erhöhen (`patch` für Korrekturen, `minor` für neue Modelle, `major` für Breaking-Changes am Schema).
6. `generatedAt` auf das aktuelle Datum setzen.
7. Pull Request erstellen — CI validiert das JSON-Schema automatisch.
8. Nach Merge: Das nächste Athena-Release bettet das neue Manifest ein.

**Prozess zum Aktualisieren eines bestehenden Modells (neue Modellversion):**

1. Alten Eintrag mit neuer `modelVersion`, neuer `sha256` und neuer `sizeBytes` aktualisieren.
2. `manifestVersion` als `patch` erhöhen.
3. PR erstellen.

**Prozess zum Veralteterklären eines Modells:**

1. `deprecated: true` setzen — Modell bleibt im Manifest (installierte Instanzen bleiben funktionsfähig).
2. In der UI wird das Modell als „Veraltet" markiert; neue Downloads werden nicht mehr empfohlen.

---

## Funktionale Anforderungen

### FR-401 — Manifest einbetten und laden

- Das Manifest (`models.json`) wird zur Anwendungs-Build-Zeit in den Installer kopiert und liegt unter `{AppDir}/resources/manifest/models.json`.
- Beim Start liest Athena zunächst das eingebettete Manifest, dann (sofern vorhanden) ein lokal gecachtes aktuelleres Manifest.
- Das neuere Manifest gewinnt (Vergleich über `manifestVersion`).

### FR-402 — Hugging Face als Download-Quelle

- Download-URL wird aus Manifest-Feldern gebildet:  
  `https://huggingface.co/{source.repo}/resolve/main/{source.filename}`
- Modelle mit `requiresAuth: false` werden ohne HF-Credentials heruntergeladen.
- Modelle mit `requiresAuth: true` senden den konfigurierten HF-Token als `Authorization: Bearer {token}` Header.
- Alle Requests respektieren die Proxy-Konfiguration (FR-410).

### FR-403 — Hugging-Face-Token-Konfiguration

- In Einstellungen > KI gibt es ein optionales Eingabefeld für einen **Hugging Face API Token**.
- Der Token wird im OS-Keystore gespeichert (Windows Credential Manager, macOS Keychain, Linux libsecret) — niemals in Konfigurationsdateien im Klartext.
- Modelle mit `requiresAuth: true` werden im Modell-Browser mit einem **Schloss-Icon** gekennzeichnet.
- Beim Versuch, ein solches Modell ohne konfigurierten Token herunterzuladen, erscheint eine Fehlermeldung mit dem `source.authHint`-Text und einem direkten Link zur Token-Einstellung.
- Das Entfernen des Tokens deaktiviert künftige Downloads von `requiresAuth: true` Modellen; bereits installierte Modelle bleiben nutzbar.

### FR-404 — Modell-Browser (UI)

- Eine dedizierte Seite zeigt alle Modelle aus dem aktiven Manifest.
- Je Modell werden angezeigt: Name, Familie, Quantisierung, Größe, Status, RAM-Anforderung, CPU-Eignung, Sprachen, Schloss-Icon wenn `requiresAuth: true`, Veraltet-Badge wenn `deprecated: true`.
- Statuswerte: `Nicht installiert` | `Wird heruntergeladen` (mit Fortschrittsanzeige) | `Installiert` | `Update verfügbar` | `Aktiv` | `Veraltet`.
- Filteroptionen: Familie, Größe (S/M/L), CPU-geeignet, Status, Erfordert Token.

### FR-405 — Modell herunterladen

- Download läuft im Hintergrund; die Anwendung bleibt nutzbar.
- Fortschrittsanzeige: heruntergeladene Bytes, Gesamtgröße, geschätzte Restzeit, aktuelle Rate.
- Mehrere Downloads können parallel laufen.
- Pausieren und Fortsetzen via HTTP Range Requests (`Range: bytes={offset}-`).
- Bei Fehler (Netzwerk, Proxy, Auth): Fehlermeldung + Wiederholungsoption.

### FR-406 — Modell-Integrität prüfen

- Nach abgeschlossenem Download: SHA-256-Prüfung gegen `sha256` aus dem Manifest.
- Bei Abweichung: Datei verwerfen, Fehlermeldung, erneuter Download anbieten.
- Verifikation ist nicht überspringbar.

### FR-407 — Update-Prüfung

- Manuell auslösbar: "Auf Updates prüfen" in Einstellungen > Modelle.
- Ablauf: Manifest von `MANIFEST_UPDATE_URL` laden → `manifestVersion` vergleichen → bei neuerer Version lokal cachen.
- Neuere Modellversionen → Status `Update verfügbar`.
- Neue Modelle im Manifest → erscheinen als `Nicht installiert`.
- Kein Internet / URL nicht erreichbar → Fehlermeldung, Betrieb mit gecachtem Manifest.
- Nie automatisch im Hintergrund — immer explizite Nutzeraktion.

### FR-408 — Modell aktivieren

- Der Nutzer setzt ein installiertes Modell als aktives Modell.
- Genau ein Modell ist immer aktiv.
- Wechsel ohne Neustart (Ollama lädt neues Modell nach).
- Aktives Modell wird persistent gespeichert.

### FR-409 — Modell entfernen

- Installierte Modelle können gelöscht werden.
- Aktives Modell kann nicht gelöscht werden (erst wechseln).
- Bestätigungsdialog mit freizugebender Datenmenge.

### FR-410 — Onboarding-Assistent

- Beim ersten Start: Assistent erkennt RAM und GPU-Typ automatisch.
- Empfehlungen basierend auf Hardware (CPU-only → nur `recommendedForCpuOnly: true`).
- Sprachauswahl als erster Schritt (siehe NFR-308).
- Mindestens ein Modell muss heruntergeladen sein, bevor KI-Funktionen nutzbar sind.
- Deutlicher Hinweis wenn keine Internetverbindung beim Onboarding.

### FR-411 — Proxy-Unterstützung

- Automatische Erkennung der System-Proxy-Konfiguration beim Start.
- Manuelle Konfiguration in Einstellungen: Proxy-URL, optionale Credentials (im OS-Keystore).
- Option "Kein Proxy" überschreibt System-Einstellung.
- Manuelle Konfiguration hat Vorrang vor System-Einstellung.
- Gilt für: Manifest-Update-Requests und Modell-Downloads.

### FR-412 — Lokaler Registry-Zustand

- Installierte Versionen und Download-Zustand: `{UserDataDir}/athena/models/registry-state.json`
- Gecachtes Manifest: `{UserDataDir}/athena/models/manifest.json`
- Modell-Binaries: `{UserDataDir}/athena/models/{model-id}/{filename}.gguf`

---

## Nicht im Scope (Phase 1)

- Automatische Hintergrund-Updates.
- Eigener Mirror / CDN für Modell-Binaries.
- Feintuning oder LORA-Adapter.
- Bandbreitenbegrenzung für Downloads.
- Modelle aus anderen Quellen als Hugging Face.

---

## Offene Fragen

Keine. Alle Anforderungen in diesem Dokument sind freigegeben.
