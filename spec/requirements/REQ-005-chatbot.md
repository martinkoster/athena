# REQ-005 — Chatbot (Konversation mit LLM)

**Version:** 0.1.0  
**Datum:** 2026-06-16  
**Status:** Freigegeben

---

## Überblick

Das Chatbot-Modul ermöglicht dem Nutzer, sich frei mit dem ausgewählten lokalen LLM zu unterhalten. Es ist ein eigenständiges Modul neben dem Task Manager (REQ-001) und nutzt dieselbe KI-Infrastruktur (Ollama, Modell-Registry). Konversationen werden persistent gespeichert und sind jederzeit fortsetzbar.

---

## Funktionale Anforderungen

### FR-501 — Neue Konversation starten

- Der Nutzer kann jederzeit eine neue, leere Konversation starten.
- Eine neue Konversation übernimmt keine Nachrichten oder Kontext aus vorherigen Konversationen.
- Das beim Start aktive Modell (aus der Modell-Registry) wird der Konversation fest zugeordnet und für deren gesamte Laufzeit verwendet.
- Das verwendete Modell ist in der Konversation dauerhaft sichtbar (Anzeige im Header der Chat-Ansicht).

### FR-502 — Nachrichten senden und empfangen

- Der Nutzer gibt eine Textnachricht in ein Eingabefeld ein und sendet sie per Enter oder Sende-Button.
- Mehrzeilige Eingabe ist möglich (Shift+Enter für Zeilenumbruch).
- Die Antwort des Modells wird **gestreamt** — Tokens erscheinen schrittweise in der UI, ohne auf die vollständige Antwort zu warten.
- Während ein Response generiert wird, ist das Eingabefeld deaktiviert.
- Der Nutzer kann eine laufende Generierung jederzeit abbrechen; der bis dahin generierte Text bleibt erhalten.
- Nachrichten werden in der UI als Blasen dargestellt: Nutzernachrichten rechts, Modell-Antworten links.

### FR-503 — Markdown-Rendering in Antworten

- Modell-Antworten werden als Markdown gerendert:
  - Fettschrift, Kursiv, Überschriften, Listen (geordnet / ungeordnet)
  - Inline-Code und Code-Blöcke mit Syntax-Highlighting
  - Tabellen, Blockquotes, horizontale Linien
- Code-Blöcke haben einen **"Kopieren"-Button**, der den Code-Inhalt in die Zwischenablage kopiert.
- Roher Markdown-Text ist nicht sichtbar — nur die gerenderte Ausgabe.

### FR-504 — Konversationen persistent speichern

- Jede Konversation (alle Nachrichten, Zeitstempel, verwendetes Modell) wird automatisch und sofort lokal gespeichert.
- Kein explizites Speichern erforderlich; Daten gehen bei Schließen der Anwendung nicht verloren.
- Gespeicherte Konversationen sind nach einem Neustart der Anwendung weiterhin verfügbar.

### FR-505 — Konversationsverlauf browsen

- Eine Seitenleiste zeigt alle gespeicherten Konversationen als Liste.
- Je Eintrag werden angezeigt: Titel, Datum der letzten Nachricht, verwendetes Modell.
- Sortierung: neueste zuerst.
- Der Nutzer kann eine vergangene Konversation öffnen und ihren Verlauf lesen.
- Der Nutzer kann eine vergangene Konversation fortsetzen (neue Nachrichten senden; das ursprüngliche Modell wird weiterverwendet).

### FR-506 — Konversationen benennen

- Beim Absenden der ersten Nutzernachricht wird automatisch ein Konversationstitel generiert:
  - Die ersten 60 Zeichen der ersten Nutzernachricht werden als Vorschlagstitel verwendet.
- Der Nutzer kann den Titel einer Konversation jederzeit manuell umbenennen (Doppelklick auf den Titel in der Seitenleiste oder im Header).
- Der Titel wird persistent gespeichert.

### FR-507 — Konversationen löschen

- Der Nutzer kann eine Konversation aus der Seitenleiste löschen.
- Vor dem Löschen erscheint eine Bestätigungsabfrage.
- Gelöschte Konversationen sind nicht wiederherstellbar (kein Papierkorb in Phase 1).

### FR-508 — Kontextfenster-Management

- Das Kontextfenster des Modells hat eine endliche Größe (modellabhängig, typisch 4 k–128 k Tokens).
- Wenn eine Konversation die Kontextgrenze des aktiven Modells erreicht oder überschreitet, wird der Nutzer mit einem **Hinweisbanner** informiert.
- Der Hinweis enthält: "Diese Konversation nähert sich der Kontextgrenze des Modells. Ältere Nachrichten werden möglicherweise nicht mehr berücksichtigt."
- Athena kürzt den an das Modell gesendeten Kontext automatisch von vorne (älteste Nachrichten zuerst), beginnend nach dem System-Prompt. Die gespeicherte Konversation bleibt vollständig erhalten.
- Die maximale Kontextgröße je Modell ist im Manifest (REQ-004) hinterlegt.

### FR-509 — System-Prompt (Konversationspersönlichkeit)

- In den Einstellungen kann ein **globaler Standard-System-Prompt** für den Chatbot konfiguriert werden (Freitext).
- Standard-Wert: ein vordefinierter System-Prompt der Athena-Anwendung (in der eingestellten UI-Sprache).
- Beim Starten einer neuen Konversation kann der Nutzer optional einen **konversationsspezifischen System-Prompt** eingeben, der den globalen Standard für diese Konversation überschreibt.
- Der verwendete System-Prompt einer Konversation wird mit ihr gespeichert und ist einsehbar.

### FR-510 — Nachrichten kopieren

- Jede Modell-Antwort hat einen **"Kopieren"-Button**, der den vollständigen Antworttext (als Plaintext ohne Markdown-Syntax) in die Zwischenablage kopiert.
- Der Button ist nach Klick kurz als "Kopiert!" bestätigt.

### FR-511 — Leere-Zustand und Fehlerbehandlung

- Ist noch kein Modell installiert oder aktiv, zeigt das Chatbot-Modul einen Hinweis mit direktem Link zur Modell-Registry.
- Schlägt eine Anfrage an Ollama fehl (Timeout, Modell nicht geladen), erscheint eine Fehlermeldung in der Chat-Ansicht mit Wiederholungsoption.
- Ist Ollama beim Start der Anwendung nicht erreichbar, wird dies einmalig als Systembenachrichtigung angezeigt.

---

## Datenmodell (informativ)

```
Conversation
├── id            UUID
├── title         string
├── modelId       string (Referenz auf Manifest-Eintrag)
├── systemPrompt  string
├── createdAt     timestamp
├── updatedAt     timestamp
└── messages[]
    ├── id        UUID
    ├── role      "user" | "assistant"
    ├── content   string (Markdown)
    └── createdAt timestamp
```

---

## Nicht im Scope (Phase 1)

- Datei- oder Bild-Upload in den Chat
- Web-Suche oder Tool-Use des Modells
- Spracheingabe / Sprachausgabe
- Export von Konversationen (PDF, Markdown, etc.)
- Konversationssuche (Volltext über alle Konversationen)
- Ordner / Tags für Konversationen
- Integration mit Task Manager (z. B. "Aufgabe aus Antwort erstellen")
- Mehrere Modelle in derselben Konversation
- Konversationsvorlagen (Templates)
