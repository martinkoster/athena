# DESIGN-004 — UI-Architektur

**Version:** 1.0.0  
**Datum:** 2026-06-16  
**Status:** Freigegeben  
**Anforderungen:** REQ-001, REQ-003 (NFR-308), REQ-005

---

## App-Shell-Layout

```
┌────────────────────────────────────────────────────────────────┐
│  Athena                                  [Mistral 7B ▾]  [⚙]  │  ← Top Bar (48px)
├──────┬─────────────────────────────────────────────────────────┤
│      │                                                         │
│  ✓   │                                                         │
│ Tasks│                                                         │
│      │                                                         │
│  💬  │              Aktives Modul (Content Area)               │
│ Chat │                                                         │
│      │                                                         │
│  🤖  │                                                         │
│Modell│                                                         │
│      │                                                         │
│  ⚙   │                                                         │
│Einst.│                                                         │
│      │                                                         │
└──────┴─────────────────────────────────────────────────────────┘
  64px                     flex: 1
```

### Top Bar
- Links: App-Name "Athena" (Logo)
- Rechts: Modell-Schnellauswahl-Dropdown (zeigt aktives Modell; öffnet vereinfachten Modellwechsel-Dialog)
- Rechts: Settings-Icon-Button (navigiert zu `/settings`)

### Left Sidebar (64 px breit)
- Icon + Kurzlabel pro Modul, vertikal gestapelt
- Aktives Modul hervorgehoben (accent color)
- Module werden aus `MODULES` in `src/core/modules.ts` dynamisch gerendert
- Keine Resize-Funktion in Phase 1

### Content Area
- Nimmt den verbleibenden Platz ein (`flex: 1`)
- Wird vollständig vom aktiven Modul gesteuert
- Kein gemeinsames Padding — jedes Modul definiert sein eigenes Layout

---

## Routing

React Router v6 mit `createBrowserRouter`. Alle Modul-Routen werden zur Initialisierung zusammengeführt:

```
/                   → Redirect zu /tasks
/tasks              → Task-Listen-Ansicht
/chat               → Chat-Ansicht (letzte Konversation oder leer)
/chat/:id           → Spezifische Konversation
/models             → Modell-Browser
/settings           → Einstellungen
/onboarding         → Onboarding-Assistent (nur beim ersten Start)
```

---

## State Management

### Globaler State (Zustand)

```typescript
// src/store/app-store.ts

interface AppStore {
  activeModelId:    string | null;
  uiLanguage:       'de' | 'en';
  onboardingDone:   boolean;

  setActiveModel:   (id: string) => void;
  setLanguage:      (lang: 'de' | 'en') => void;
}
```

Der globale Store wird beim App-Start aus der Datenbank hydratisiert (via `invoke('get_settings')`).

### Server State (TanStack Query)

Alle Daten aus der Datenbank (Tasks, Conversations, Messages, Model-State) werden über TanStack Query verwaltet:

```typescript
// Beispiel: Tasks-Modul
const { data: tasks } = useQuery({
  queryKey: ['tasks', filters],
  queryFn: () => invoke<Task[]>('list_tasks', { filters }),
});

const createMutation = useMutation({
  mutationFn: (input: CreateTaskInput) => invoke<Task>('create_task', { input }),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
});
```

Query-Keys-Konvention:

| Modul | Query-Keys |
|---|---|
| Tasks | `['tasks']`, `['tasks', filters]`, `['task', id]` |
| Chat | `['conversations']`, `['conversation', id]`, `['messages', conversationId]` |
| Registry | `['models']`, `['model', id]` |
| Settings | `['settings']` |

### Modul-lokaler State

React `useState` / `useReducer` für UI-State innerhalb eines Moduls (Formulare, Auswahl, Toggles).

---

## Chat-Streaming — technischer Ablauf

Das Chat-Modul streamt Antworten Token-für-Token:

```
Frontend                    Backend (Rust)              Ollama
   │                             │                         │
   │── invoke('send_message') ──►│                         │
   │                             │── POST /api/chat ──────►│
   │   listen('chat:token')      │◄── SSE: token ──────────│
   │◄── event(token) ────────────│                         │
   │◄── event(token) ────────────│◄── SSE: token ──────────│
   │◄── event(token) ────────────│                         │
   │◄── event('chat:done') ──────│◄── SSE: [DONE] ─────────│
```

**Frontend-Implementierung:**

```typescript
// src/modules/chat/hooks/useStreamingMessage.ts

export function useStreamingMessage(conversationId: string) {
  const [streamingContent, setStreamingContent] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);

  useEffect(() => {
    const unlistenToken = listen<{ token: string }>('chat:token', (event) => {
      setStreamingContent(prev => prev + event.payload.token);
    });
    const unlistenDone = listen('chat:done', () => {
      setIsStreaming(false);
      setStreamingContent('');
      queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
    });
    return () => { unlistenToken(); unlistenDone(); };
  }, [conversationId]);

  return { streamingContent, isStreaming };
}
```

Das laufende Streaming-Token-Akkumulation wird in der UI als temporäre "Bubble" angezeigt. Nach `chat:done` wird der finale Text aus der DB geladen (durch Query-Invalidierung).

---

## Internationalisierung (i18n)

Bibliothek: `react-i18next`

Übersetzungsdateien:

```
src/shared/i18n/
├── de.json    ← Deutsch (primär)
└── en.json    ← Englisch
```

Struktur der Übersetzungsdateien (Namespace-basiert):

```json
{
  "app": {
    "name": "Athena"
  },
  "modules": {
    "tasks": { "label": "Aufgaben" },
    "chat":  { "label": "Chat" }
  },
  "tasks": {
    "create":      "Aufgabe erstellen",
    "status.open": "Offen",
    "priority.high": "Hoch"
  },
  "chat": {
    "new_conversation": "Neues Gespräch",
    "placeholder":      "Nachricht eingeben …"
  }
}
```

Die aktive Sprache wird aus dem globalen Store gelesen und beim App-Start initialisiert.

---

## Tastaturnavigation und Barrierefreiheit

- Alle interaktiven Elemente sind per Tab erreichbar
- Buttons und Links haben sichtbaren Fokus-Ring
- Modale Dialoge sperren den Fokus (`focus-trap`)
- ARIA-Labels für Icon-only-Buttons (Sidebar, Toolbar)
- Phase 1: keine Screen-Reader-Optimierung über ARIA-Basics hinaus

---

## Fehlerbehandlung im UI

Globale Fehler (Ollama nicht erreichbar, DB-Fehler): `ErrorBoundary` an der App-Shell-Ebene → zeigt Fehlerseite mit Neustart-Option.

Lokale Fehler (einzelner Command schlägt fehl): Inline-Fehlermeldung innerhalb des Moduls (via TanStack Query `error`-State).

---

## Onboarding-Flow

```
/onboarding
  Step 1: Sprachauswahl (DE / EN)
  Step 2: Hardware-Erkennung + Modell-Empfehlung
  Step 3: Modell herunterladen (Fortschrittsanzeige)
  Step 4: "Athena ist bereit" → Redirect zu /tasks
```

Nach Abschluss wird `onboarding.completed = true` in den Settings gespeichert. Beim nächsten App-Start wird `/onboarding` übersprungen.
