# REQ-001 — Intelligente Aufgabenverwaltung (Phase 1)

**Version:** 0.1.0  
**Datum:** 2026-06-16  
**Status:** Entwurf

---

## Funktionale Anforderungen

### FR-101 — Aufgaben erstellen

- Der Nutzer kann eine neue Aufgabe mit einem Titel erstellen.
- Optionale Felder beim Erstellen: Beschreibung, Fälligkeitsdatum, Priorität (Niedrig / Mittel / Hoch / Kritisch).
- Eine Aufgabe ohne Fälligkeitsdatum ist gültig.

### FR-102 — Aufgaben bearbeiten

- Alle Felder einer Aufgabe (Titel, Beschreibung, Fälligkeitsdatum, Priorität) sind nach dem Erstellen editierbar.
- Änderungen werden sofort persistent gespeichert.

### FR-103 — Aufgaben löschen

- Der Nutzer kann eine Aufgabe löschen.
- Vor dem Löschen erscheint eine Bestätigungsabfrage.
- Gelöschte Aufgaben sind nicht wiederherstellbar (kein Papierkorb in Phase 1).

### FR-104 — Aufgabenstatus verwalten

- Eine Aufgabe hat einen Status: `Offen`, `In Bearbeitung`, `Erledigt`.
- Der Nutzer kann den Status manuell ändern.
- Aufgaben mit Status `Erledigt` können gefiltert/ausgeblendet werden.

### FR-105 — Aufgaben anzeigen und filtern

- Die Hauptansicht zeigt alle offenen Aufgaben als Liste.
- Filteroptionen: Status, Priorität, Fälligkeitsdatum (überfällig / heute / diese Woche / alle).
- Sortierung: nach Fälligkeitsdatum, nach Priorität, nach Erstellungsdatum.

### FR-106 — Fälligkeitsdatum und Überfälligkeitsanzeige

- Aufgaben mit einem abgelaufenen Fälligkeitsdatum werden visuell hervorgehoben (z. B. rot).
- Aufgaben, deren Fälligkeit heute ist, werden gesondert markiert.

### FR-107 — KI-Ratschlag pro Aufgabe

- Für jede Aufgabe kann der Nutzer auf Knopfdruck einen KI-generierten Ratschlag anfordern.
- Der Ratschlag beinhaltet: konkreten nächsten Schritt, Einschätzung des Aufwands, mögliche Hindernisse.
- Der Ratschlag bezieht sich auf Titel und Beschreibung der Aufgabe sowie (sofern vorhanden) das Fälligkeitsdatum.
- Der Ratschlag wird im UI inline unterhalb der Aufgabe angezeigt.
- Der Nutzer kann einen neuen Ratschlag anfordern (Re-Generate).
- Generierte Ratschläge werden nicht persistent gespeichert (flüchtig pro Session).

### FR-108 — Aufgaben-Kontextmenü / Schnellaktionen

- Rechtsklick oder Aktionsbutton öffnet ein Menü: Status ändern, Bearbeiten, Ratschlag anfragen, Löschen.

---

## Nicht im Scope von Phase 1

- Unteraufgaben / Subtasks
- Wiederkehrende Aufgaben
- Tags / Labels
- Mehrere Projekte / Workspaces
- Zusammenarbeit / Sharing
- Kalenderintegration
- Benachrichtigungen / Push-Alerts
