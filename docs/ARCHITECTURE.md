# Havruta — Architecture Guide

Havruta is a transparent AI overlay for macOS that sits on top of your desktop. You draw on the glass (circles, arrows, sticky notes) and Claude interprets what you marked, responds with spatial annotations, and monitors your screen for cross-app insights. It also has a chat interface for direct text conversation with Claude, persistent memory across sessions, and multi-window context awareness.

The full product vision is in `prds/glass.md`.

## Quick Start

```bash
npm install
npm run dev
```

Optional services (degrade gracefully if unavailable):

- **Screenpipe** (OCR): `screenpipe --disable-audio --port 3030`
- **Redis Stack**: `docker run -d --name redis-stack -p 6379:6379 redis/redis-stack:latest`
- **Redis Agent Memory Server**: `cd agent-memory-server && uv run agent-memory api --task-backend=asyncio`

Environment: copy `.env.example` to `.env` and add your `ANTHROPIC_API_KEY`.

## Stack

- **Electron** (transparent overlay window, global hotkeys, IPC)
- **React + tldraw** (drawing surface, annotation rendering)
- **Framer Motion** (animations, thinking indicators)
- **Anthropic Claude API** (Haiku for watcher, Sonnet for analyst, Opus for thinker)
- **Screenpipe** (continuous OCR with text bounding boxes)
- **Redis Agent Memory Server** (persistent working + long-term memory)
- **Fuse.js** (fuzzy text matching for annotation placement)

## Project Structure

```
src/
├── main/                    # Electron main process (Node.js)
│   ├── index.ts             # Entry point, startup orchestration
│   ├── overlay-window.ts    # Transparent BrowserWindow creation
│   ├── hotkey.ts            # Global shortcut registration (Cmd+\, Cmd+Shift+C)
│   ├── ipc-handlers.ts      # All IPC handlers connecting main ↔ renderer
│   ├── screen-capture.ts    # macOS screenshot capture + gesture compositing
│   ├── claude/              # AI intelligence cascade
│   ├── world-model/         # Screen state management
│   ├── annotation/          # Annotation placement + creation
│   ├── screenpipe/          # Screenpipe OCR integration
│   ├── memory/              # Redis Agent Memory Server integration
│   └── chat/                # Chat message processing
├── renderer/                # Electron renderer process (React)
│   ├── App.tsx              # Root component
│   ├── main.tsx             # React mount
│   ├── components/          # UI components
│   ├── hooks/               # State management hooks
│   └── styles/              # CSS
├── preload/
│   └── index.ts             # contextBridge IPC API
└── shared/
    ├── types.ts             # All TypeScript interfaces and types
    └── constants.ts         # Colors, timing, models, config
```

## Data Flow

User interactions and screen changes flow through the system like this:

```
┌─────────────────────────────────────────────────────────────────────┐
│ USER INPUT                                                          │
│                                                                     │
│  Cmd+\  ──→  Draw mode  ──→  tldraw shape  ──→  Gesture capture    │
│  Cmd+Shift+C  ──→  Chat bar opens  ──→  User types message         │
│  (screen changes detected by Screenpipe)                            │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│ MAIN PROCESS (ipc-handlers.ts routes everything)                    │
│                                                                     │
│  Gesture ──→ screenshot + composite ──→ Watcher ──→ Analyst         │
│  Chat msg ──→ screenshot + context  ──→ Analyst (with vision)       │
│  Screen diff (from Watcher loop) ──→ Watcher ──→ Analyst            │
│                                                                     │
│  All paths: enrich with Memory ──→ Claude API ──→ Resolver          │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│ ANNOTATION RESOLVER (annotation/resolver.ts)                        │
│                                                                     │
│  Claude's JSON response ──→ confidence routing:                     │
│    >= 0.5  ──→ annotation on glass (via placement engine)           │
│    0.3-0.49 ──→ message in chat bar instead                         │
│    < 0.3   ──→ silent log                                           │
│                                                                     │
│  Placement engine: fuzzy-matches anchorText against World Model     │
│  text map to find pixel coordinates. Falls back to gesture-relative │
│  positioning if no text match.                                      │
└──────────────────────────┬──────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│ RENDERER (via IPC events)                                           │
│                                                                     │
│  claude-response  ──→  useAnnotations  ──→  ClaudeAnnotation cards  │
│  chat-response    ──→  useChat         ──→  ChatBar messages        │
│  thinking-change  ──→  ThinkingIndicator (pulse animations)         │
│  context-update   ──→  useContexts     ──→  ContextNavigator        │
└─────────────────────────────────────────────────────────────────────┘
```

## Key Files — Main Process

### `src/main/index.ts`
Entry point. Startup sequence: register IPC handlers → create overlay window → register hotkeys (Cmd+\ for draw, Cmd+Shift+C for chat) → start Screenpipe poller → init memory service → start Watcher loop.

### `src/main/ipc-handlers.ts`
Central router for all IPC communication. Handles: `capture-gesture` (the full gesture → Watcher → Analyst → Resolver pipeline), `send-chat-message`, `dismiss-annotation`, `set-session-intent`, `set-focused-context`, `report-annotation-interaction`. Also exports `handleWatcherEscalation()` called by the Watcher loop.

### `src/main/overlay-window.ts`
Creates a single frameless, transparent, always-on-top `BrowserWindow` covering the full screen. `setIgnoreMouseEvents(true, { forward: true })` lets clicks pass through by default while still tracking mouse position.

### `src/main/screen-capture.ts`
Uses macOS native `screencapture` command to grab the desktop. `compositeGestureOnScreenshot()` uses `sharp` to overlay the user's annotation onto the screenshot before sending to Claude's vision API.

### `src/main/claude/cascade.ts`
The intelligence cascade. Three tiers:
- `runWatcher()` — vision-based, fast check on user gestures
- `runAnalyst()` — vision-based, full analysis with memory enrichment
- `runAnalystFromWatcher()` — text-only, triggered by background Watcher loop
- `runThinker()` — deep analysis (vision, rare)

All functions return structured JSON that the Resolver parses.

### `src/main/claude/client.ts`
Anthropic SDK wrapper. Two call modes: `callClaudeVision()` (image + text) and `callClaudeText()` (text only). The Watcher loop uses text-only for speed; gestures and chat use vision.

### `src/main/claude/prompts.ts`
System prompts for each tier. The Analyst prompt defines the JSON schema Claude returns (action, content, confidence, category, anchorText, etc.). The Chat prompt allows conversational responses with optional annotation placement.

### `src/main/claude/watcher-loop.ts`
Background `setInterval` loop (every 2 seconds). Checks the World Model for significant diffs, calls Haiku (text-only) to evaluate, and escalates to the Analyst if warranted. Has a 5-second cooldown between API calls and a coordination lock to prevent conflicting with gesture-triggered analysis.

### `src/main/world-model/manager.ts`
Singleton that holds all screen state: visible windows, OCR text map (text + pixel coordinates), active annotations, session context. Every other module reads from or writes to the World Model. Exports `worldModel` instance.

### `src/main/world-model/differ.ts`
Compares consecutive OCR snapshots. Flags a diff as "significant" if more than 20 characters changed or a window opened/closed. The Watcher loop consumes these diffs.

### `src/main/annotation/resolver.ts`
Converts Claude's structured JSON output into a full `ClaudeAnnotation` object with all metadata (confidence, category, trigger, timestamps, etc.). Handles confidence-based routing: high confidence → glass annotation, low confidence → chat message. Uses the placement engine for text-anchored positioning.

### `src/main/annotation/placement.ts`
Fuzzy-matches Claude's `anchorText` against the World Model text map using Fuse.js. Filters by window name first, then fuzzy-matches text content. Calculates screen-edge-aware positioning with collision avoidance against existing annotations.

### `src/main/screenpipe/client.ts` + `poller.ts`
REST client for Screenpipe (`localhost:3030`). The poller runs every second, fetches the latest OCR frame with text bounding boxes, and feeds them into the World Model.

### `src/main/memory/redis-memory-client.ts` + `memory-service.ts`
HTTP client for the Redis Agent Memory Server (`localhost:8000`). The service layer provides: `enrichContext()` (search past memories to inject into Claude prompts), `storeInteraction()` (save gesture/chat turns for background extraction), `onSessionStart()` (hydrate context from past sessions).

### `src/main/chat/handler.ts`
Processes chat messages: captures a screenshot, enriches with World Model context + memory, calls Claude's vision API, parses the response (text reply + optional annotation), stores in memory.

## Key Files — Renderer

### `src/renderer/App.tsx`
Root component. Renders: `Glass` (tldraw drawing surface), `ModeIndicator`, `ThinkingIndicator`, all `ClaudeAnnotation` cards, `ChatBar`, and `ContextNavigator`.

### `src/renderer/components/Glass.tsx`
tldraw embedded with transparent background. Manages drawing tools (draw/arrow/note), color picker, size selector. The `useGestureCapture` hook listens for completed shapes and sends them to the main process.

### `src/renderer/components/ClaudeAnnotation.tsx`
Draggable, collapsible annotation card. Displays category dot (color-coded), confidence badge ("?" when low), tier label. Reports user interactions (expand, dismiss, move) back to the main process for tracking.

### `src/renderer/components/ChatBar.tsx`
Three-state collapsible chat: pill (minimal) → bar (last 3 messages + input) → panel (full history). Toggled via global `Cmd+Shift+C` shortcut. Always interactive regardless of glass mode.

### `src/renderer/components/ContextNavigator.tsx`
Vertical strip on the right edge showing detected window contexts with annotation counts. Click to focus a context (other annotations dim to 30%).

### `src/renderer/hooks/useAnnotations.ts`
Manages annotation array state. Listens for `claude-response` IPC events (new/update/no_change). Provides `isAnnotationFocused()` for context-based opacity filtering.

### `src/renderer/hooks/useGestureCapture.ts`
Listens to tldraw store events for shape creation/move/resize. Debounces (300ms), deduplicates, exports gesture as PNG, and sends to main process via `captureGesture` IPC.

## Key Files — Shared

### `src/shared/types.ts`
All TypeScript interfaces. Key types:
- `ClaudeAnnotation` — 25+ fields including confidence, category, trigger, contextId, anchorText, userReaction, status, urgency, memoryIds
- `AnalystAction` — union type for Claude's structured responses (new_annotation, update_annotation, no_change, clarification_needed)
- `HavrutaAPI` — the complete IPC bridge interface (12 methods)
- `ChatMessage`, `WindowContext`, event types

### `src/shared/constants.ts`
Configuration: hotkeys, colors, timing, Claude model names, confidence thresholds, service URLs.

## Annotation Metadata

Every Claude annotation carries rich metadata enabling reasoning over time:

| Field | Purpose |
|---|---|
| `trigger` | What caused it: user_gesture, watcher_escalation, chat_message, follow_up |
| `confidence` | 0.0-1.0, used for routing (glass vs chat) and UI treatment |
| `category` | contradiction, connection, suggestion, warning, insight, etc. |
| `anchorText` / `anchorWindow` | Semantic reference for text-anchored placement |
| `contextId` | Which window/app this belongs to (for multi-window filtering) |
| `parentAnnotationId` | Links to the annotation this follows up on |
| `relatedAnnotationIds` | Cross-references to related annotations |
| `userReaction` | How the user interacted: expanded, dismissed, moved |
| `status` | Lifecycle: active, fading, ghosted, resolved, dismissed |
| `urgency` | low, normal, high, time_sensitive |
| `memoryIds` | Links to Redis long-term memories that informed this annotation |

## Adding New Features

**New gesture type**: Add the shape detection in `useGestureCapture.ts`, update the Analyst prompt in `prompts.ts` to describe what the gesture means.

**New Claude capability**: Add a new action type to `AnalystAction` in `types.ts`, handle it in `resolver.ts`, update the relevant prompt.

**New IPC channel**: Add to `HavrutaAPI` in `types.ts` → add handler in `ipc-handlers.ts` → add bridge in `preload/index.ts` → consume in renderer hook.

**New external service**: Follow the pattern of `screenpipe/` or `memory/` — HTTP client + service wrapper, init in `index.ts`, degrade gracefully if unavailable.
