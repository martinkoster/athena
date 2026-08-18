# REQ-000 — Projektvision & Überblick

**Projekt:** Athena  
**Version:** 0.2.0  
**Datum:** 2026-06-16  
**Status:** Entwurf

---

## Vision

Athena ist ein persönlicher, KI-gestützter Desktop-Assistent für die tägliche Arbeit. Die Anwendung läuft vollständig offline, verarbeitet alle Daten lokal und schützt so die Privatsphäre der Nutzenden. Neue Funktionsmodule können ohne Änderung bestehender Module hinzugefügt werden.

## Kernprinzipien

| Prinzip | Beschreibung |
|---|---|
| **Privacy by Design** | Keine Daten verlassen das Gerät. Keine Telemetrie, keine Cloud-Dienste. |
| **Offline-First** | Die Anwendung ist nach der Ersteinrichtung vollständig ohne Internetzugang nutzbar. |
| **Modularität** | Funktionen sind als eigenständige Module implementiert. Das Hinzufügen eines neuen Moduls erfordert keine Änderungen am Kern. |
| **Spec-Driven** | Jede Funktion wird zuerst in `spec/requirements` spezifiziert, dann in `spec/design` entworfen, bevor Code geschrieben wird. |

## Entwicklungsphasen

| Phase | Module | Anforderungen | Status |
|---|---|---|---|
| **Phase 1** | Intelligente Aufgabenverwaltung (Task Manager) | REQ-001 | In Planung |
| **Phase 1** | Chatbot (Konversation mit LLM) | REQ-005 | In Planung |
| Phase 2 | TBD | — | Ausstehend |
| Phase N | … | — | Ausstehend |

Beide Phase-1-Module teilen dieselbe KI-Infrastruktur (Ollama, Modell-Registry) und werden parallel entwickelt.

## Phasen-unabhängige Anforderungen

Die folgenden Anforderungen gelten für alle Phasen und müssen von Beginn an erfüllt sein:

- Lokale KI-Inferenz (keine externe API-Anbindung)
- Auswählbares LLM-Modell innerhalb der Anwendung
- Persistente lokale Datenhaltung
- Plattformübergreifende Desktop-Unterstützung (siehe REQ-003)
