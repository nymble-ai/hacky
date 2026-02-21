# Researching tools and frameworks for product development
_Exported on 2/21/2026 at 12:28:15 EST from Cursor (2.4.28)_

---

**User**

@prds/glass.md ok lets work on this. first lets do some research to see what kind of tools/framworks exist (both opena nd closed sourced) that we can use for this product. meaning instead of building everything from scratch, we can probably stitch together a bunch of things. do extensive research, make sure you understaqnd the project and find the right things. some ideas might be a2a sdk from google that allows agent to interact with frontend/ui, copilotkit is an open source thing that might also be useful. consider redis agent memory system. but yeah just see what you can find

---

**Cursor**

Let me start by reading the PRD to fully understand what we're building, then I'll do extensive research on relevant tools and frameworks.

Now let me do extensive research across all the key technical areas this product needs.

Now I have a comprehensive picture. Let me compile this into a thorough analysis.

---

## Havruta — Technology Research & Tool Landscape

I've gone through the PRD thoroughly and done extensive research. Here's a comprehensive breakdown of the tools, frameworks, and services you can stitch together, organized by the major subsystems of Havruta.

---

### 1. The Transparent Overlay Window (the "Glass")

This is the foundation — a transparent, always-on-top window with click-through behavior and a hotkey toggle.

**Recommended: Electron**
- Proven support for transparent windows, always-on-top, and global hotkeys (`globalShortcut` module)
- `setAlwaysOnTop(true, 'screen-saver')` keeps the overlay above fullscreen apps on macOS
- Click-through is possible via `setIgnoreMouseEvents(true/false)` — this is exactly the interact-through/draw-on-glass toggle
- **`electron-overlay-window`** — community library specifically for overlay windows with click-through
- **`@loomhq/electron-click-through-workaround`** — patches a macOS-specific bug in Electron's transparent click-through
- The hotkey toggles `setIgnoreMouseEvents` — when true, clicks pass through to apps below; when false, the glass captures input

**Alternative: Tauri v2**
- More performant (Rust backend, smaller binary), but transparent click-through is **not natively supported** yet (open issue as of 2025)
- Community plugins exist (`tauri-plugin-polygon` for defining clickable regions) but they're less mature
- Verdict: Tauri would be ideal for performance but Electron is more pragmatic for hackathon scope given the critical click-through requirement

---

### 2. The Drawing Surface (Annotations on the Glass)

You need circle, arrow, sticky note, and freeform drawing tools on a transparent canvas.

**Top pick: tldraw**
- Full-featured React SDK with all the shapes you need out of the box: freehand drawing, arrows, sticky notes, text, shapes
- Supports **transparent background** via custom `components` prop and CSS
- Custom shapes and renderers — you can make Claude's annotations look different from user annotations
- Already has undo/redo, zoom/pan, selection, and persistence
- MIT licensed, 35k+ stars, actively maintained
- The **hand-drawn feel** for user annotations can be layered on top

**Complementary: Rough.js + perfect-freehand**
- **Rough.js** (<9KB) renders shapes with a sketchy, hand-drawn look — perfect for user annotations (circles, arrows that look organic, not machine-perfect)
- **perfect-freehand** generates beautiful pressure-sensitive freehand strokes — exactly the "slightly wobbly" hand-drawn feel the PRD calls for
- These can be used to render **user annotations** while tldraw or a custom renderer handles **Claude's annotations** in clean, precise strokes

**Alternative: Excalidraw**
- Also supports transparent background (`viewBackgroundColor: 'transparent'`)
- Hand-drawn style is built-in (it literally uses Rough.js under the hood)
- 99.5k GitHub stars, very mature
- But heavier, more opinionated, and harder to customize for this specific overlay use case vs. tldraw SDK

**Alternative: Konva.js**
- Better raw performance than Fabric.js for high-frequency redraws (scene graph architecture)
- Good for custom annotation rendering if you don't want the overhead of tldraw
- More low-level — you'd build the drawing tools yourself

---

### 3. Screen Capture

Fast, region-based screenshot capture is critical for the tile-based change detection and sending regions to Claude.

**For macOS (primary): ScreenCaptureKit (via Rust bindings)**
- **`screencapturekit-rs`** — Rust crate wrapping Apple's modern ScreenCaptureKit framework
- Zero-copy GPU texture access, region capture, async/await support
- This is the best-performing option on macOS 12.3+, replacing older `CGWindowListCreateImage`

**Cross-platform: xcap**
- Rust library supporting macOS, Windows, and Linux
- Simple region capture: `monitor.capture_region(x, y, width, height)`
- Could serve as a fallback or cross-platform solution

**High-level alternative: Screenpipe** (this is a big one)
- Already does 24/7 screen capture + OCR + text extraction with coordinates
- Has a **REST API** on `localhost:3030` with endpoints for:
  - `/frames/{frame_id}/ocr` — returns text positions with **bounding boxes** (x, y, width, height)
  - Real-time streaming of vision/OCR events
  - Keyword search across captured data
- This is essentially **half of the World Model already built** — it gives you continuous OCR with text coordinates, which is exactly what the PRD's "coordinate registry" needs
- MIT licensed, 16k+ stars, SDKs for JavaScript and Python
- **Massive shortcut**: Instead of building the screen capture + OCR + coordinate registry from scratch, you could run Screenpipe as a service and query it

---

### 4. OCR & Coordinate Registry (the World Model)

The PRD's coordinate registry needs to know where every piece of text is on screen. This is how Claude places annotations at the right locations.

**Option A: Screenpipe (recommended)**
- As noted above

, already provides OCR text with bounding box coordinates via its API
- Uses platform-native OCR engines (Apple Vision on macOS, Windows native OCR)
- Running at 1 FPS default, configurable — gives you a continuously updated text map

**Option B: Apple Vision Framework (via native bindings)**
- **uniOCR** — Rust unified OCR engine supporting macOS Vision Kit, Windows native, and Tesseract
- macOS Vision performs at ~3.2 images/second with 90% accuracy
- Would require building your own service around it

**Option C: OmniParser (Microsoft Research)**
- Goes beyond OCR — it understands UI elements (buttons, icons, text fields) and their semantics
- V2 (January 2026) with 60% latency reduction
- Can identify interactable regions and label them with bounding boxes
- Could be overkill for hackathon scope, but valuable for understanding non-text UI elements (charts, images)

**Option D: native-devtools-mcp**
- MCP server in Rust providing screenshots + OCR + window management
- Lists open windows, captures screenshots, runs OCR — all locally
- Could serve as a lightweight alternative to Screenpipe if you want less overhead

---

### 5. AI / Intelligence Cascade (Watcher → Analyst → Thinker)

**Claude API Tier Mapping:**

| Havruta Tier | Claude Model | Cost (Input/Output per 1M tokens) | Latency |
|---|---|---|---|
| **Watcher** | Haiku 4.5 | $1 / $5 | Fastest, near-instant |
| **Analyst** | Sonnet 4.5 | $3 / $15 | Balanced |
| **Thinker** | Opus 4.6 | $5 / $25 | Most capable |

**Orchestration options:**

**Option A: Claude Agent SDK**
- Anthropic's own SDK (TypeScript and Python) for building multi-agent systems
- Supports **subagents** with context isolation and parallelization — maps directly to Watcher/Analyst/Thinker running concurrently
- Built-in vision capabilities (Computer Use tool) for screenshot interpretation
- `@anthropic-ai/claude-agent-sdk` on npm

**Option B: LangGraph**
- Graph-based agent orchestration with conditional routing
- Nodes = agent tiers, edges = routing logic (Watcher decides whether to escalate to Analyst/Thinker)
- Supports parallel execution, event-driven triggers, and stateful workflows
- Integrates with Redis for persistence via `langgraph-checkpoint-redis`

**Option C: Custom routing layer**
- Given the PRD's emphasis on building the routing layer from day one, a simple custom router might be cleanest:
  - Screen change → Watcher (Haiku, text-only) → evaluates importance → conditionally triggers Analyst (Sonnet, possibly with vision) and/or Thinker (Opus)
  - Use Claude's streaming API for real-time responses
  - Use **prompt caching** to cache the World Model context (90% savings on repeated system prompts)

**Cost optimization: Prompt Caching**
- Cache the World Model as a system prompt prefix — since it changes incrementally, most of it stays cached across calls
- Cached input tokens cost only 10% of regular input pricing
- Critical for making the always-on Watcher affordable

---

### 6. Agent Memory & State (World Model persistence)

**Redis**
- Ideal for the World Model — fast in-memory store for the current screen state, text map, annotation registry, and session context
- Supports multiple memory patterns: short-term (current screen), long-term (session history), structured (events)
- **`langgraph-checkpoint-redis`** if using LangGraph for agent orchestration
- Semantic retrieval for surfacing relevant past context
- Sub-millisecond latency (Relevance AI benchmark: 10ms for vector search)

**Simpler alternative: Zustand (client-side)**
- If you want to keep the World Model entirely in the Electron process (no separate Redis server), Zustand is a lightweight, fast React state manager
- Works well for hackathon scope — the World Model lives in-memory in the app

---

### 7. Agent-Frontend Communication

**AG-UI Protocol (from CopilotKit)**
- Open protocol for bi-directional agent ↔ UI communication
- Supports shared state, streaming, human-in-the-loop, and generative UI
- Could be useful for the Claude annotation rendering pipeline: agent produces annotation intent → AG-UI event stream → UI renders annotation at correct position
- **However**: might be overkill — a simpler WebSocket or IPC channel between the Electron main process (running the AI tier) and the renderer (drawing annotations) might suffice

**CopilotKit itself**
- Primarily designed for in-app AI copilots in React apps
- Has useful primitives: real-time context awareness, generative UI, action execution
- The challenge: CopilotKit is built for web apps, not desktop overlays — it doesn't map perfectly to the "transparent glass" paradigm
- Could still be useful for the **chat/interaction layer** if you add a minimal text input mode

**Google A2A Protocol**
- Designed for **agent-to-agent** communication, not agent-to-UI
- Most relevant if you had multiple independent agents (e.g., a separate OCR agent, a separate reasoning agent) that need to coordinate
- Probably overkill for hackathon scope, but good to know for future multi-agent extensions

---

### 8. Animations & Visual Design

**Framer Motion**
- Production-ready React animation library
- Perfect for the thinking indicators: watcher pulse, analyst breathing glow, thinker orbiting indicator
- Handles fade-in/fade-out of annotations, opacity aging, proximity-based focus
- `motion-primitives` library has a dedicated `GlowEffect` component with pulse, breathe, and colorShift modes

**Lottie (via lottie-react)**
- For more complex, pre-designed animations (e.g., the "raindrop on glass" watcher pulse)
- Smaller bundle than custom SVG animations for complex effects

---

### 9. Incremental Screen Diffing

**For tile-based hashing:**
- **BlazeDiff** (`@blazediff/core`) — 1.5x faster than pixelmatch, TypeScript-native, supports SSIM comparison
- **pixelmatch** — lightweight, well-proven for pixel-level image comparison
- **phash-js** — perceptual hashing for content-based comparison (more forgiving of minor rendering differences)
- Combine with the ScreenCaptureKit region capture to only re-OCR tiles whose hash changed

---

### Recommended Architecture Stack

Here's how I'd stitch it all together:

| Layer | Tool | Why |
|---|---|---|
| **Desktop shell** | Electron | Proven transparent overlay + click-through + global hotkeys |
| **Drawing surface** | tldraw SDK (or Excalidraw) + Rough.js + perfect-freehand | Full annotation toolkit with hand-drawn user style vs. clean Claude style |
| **Screen capture** | ScreenCaptureKit (via Rust/native binding) or xcap | Fast, modern, region-based capture |
| **OCR + Coordinate Registry** | **Screenpipe** (running as a service) | Already provides continuous OCR with text bounding boxes — massive shortcut |
| **AI Watcher** | Claude Haiku 4.5 (text-only, streaming) | Fast, cheap, always-on |
| **AI Analyst** | Claude Sonnet 4.5 (text + selective vision) | Substantive reasoning |
| **AI Thinker** | Claude Opus 4.6 (full vision when needed) | Deep analysis |
| **Agent orchestration** | Claude Agent SDK (subagents) or custom routing | Multi-tier with parallel execution |
| **Cost optimization** | Prompt caching on World Model context | 90% savings on cached context |
| **World Model state** | Zustand (in-process) → Redis (if needed) | Start simple, scale to Redis |
| **Screen diffing** | BlazeDiff / pixelmatch + perceptual hashing | Tile-based dirty region detection |
| **Animations** | Framer Motion + motion-primitives | Thinking indicators, annotation lifecycle |
| **Agent ↔ UI comms** | Electron IPC (simple) or AG-UI (if richer interaction needed) | Bidirectional streaming |

---

### Key Insight: Screenpipe as the Foundation

The single biggest shortcut is **Screenpipe**. It already:
- Captures the screen continuously
- Runs OCR with text bounding boxes (the coordinate registry)
- Stores everything in a searchable local database
- Exposes a REST API and JavaScript SDK
- Streams real-time vision/OCR events

This handles a **huge chunk** of the World Model infrastructure the PRD describes. Instead of building screen capture + OCR + coordinate registry + incremental diffing from scratch, you could run Screenpipe as a background service and query it from Havruta's Electron app.

The remaining work becomes: the transparent overlay UI, the drawing tools, the Claude intelligence cascade, and the annotation rendering engine — which is still a lot, but much more tractable than also building the entire vision pipeline.

---

Want me to go deeper on any of these areas, or should we move to planning the actual architecture and implementation?

---

**User**

ok sounds good. lets use the stack you recommended. ill let you decide between redis and zustland. its just that redis is here at the hackathon and demod there agent memory system, so if its not too much harder i might prefer it. and copilotkit is here as well and also demo'd their product here, so again, if it not too complicated it might be worth it. 

but also lets plan it all out in detail. dont give me code, just high level plan out the full plan/technical architecture. make sure you read up on the latest documentation (use context7 mcp) for each of them and really make sure all the pieces are connected. also consider the grading criteria: @docs/grading.md 

let me know your thoughts comments and recommendation. take your time to plan it out. use subagents if needed. 

---

**Cursor**

Let me read the grading criteria first, then do deep dives into the documentation for each key tool.

It seems the `docs/grading.md` file doesn't exist in the repo yet. Could you share the grading criteria? I can see from your IDE that it's 23 lines — maybe paste it here or let me know if it's in a different location?

In the meantime, let me do the deep documentation research on all the key tools so I can plan everything out properly.

Now I have the full picture. Let me synthesize everything into a detailed architecture plan.

---

## Havruta — Complete Technical Architecture Plan

### Grading Criteria Analysis

Having read the grading rubric, four criteria (each scored 1-5) determine what matters most:

| Criterion | What Scores a 5 | Havruta's angle |
|---|---|---|
| **Working Prototype** | Flawlessly executing, stable, responsive | We must ship a tight core loop first. Don't over-engineer. |
| **Interface Novelty** | Reimagines human-AI interaction with a groundbreaking new paradigm | The transparent glass IS the paradigm. Drawing is the prompt. This is our strongest differentiator. |
| **Theme: Generative Interfaces** | Entire experience defined by a novel interaction loop enabled by Claude's reasoning | Claude's reasoning creates spatial annotations, finds cross-app connections, drives what appears on the glass. The interface IS Claude's output. |
| **Leveraging Claude** | Interface is impossible without Claude's specific reasoning abilities | Vision interpretation of annotated screenshots, cross-context reasoning across multiple apps, semantic annotation placement — none of this works with a generic LLM. |

**Key strategic insight**: All four criteria reward the **core glass interaction loop** — not peripheral features. The path to winning is: **get the core loop working flawlessly and demonstrably, then polish it, then add layers.** CopilotKit and Redis should enhance the demo, never threaten stability.

---

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    ELECTRON SHELL                        │
│  Transparent, frameless, always-on-top BrowserWindow     │
│  Global hotkey toggles setIgnoreMouseEvents              │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │           RENDERER PROCESS (React)                │   │
│  │                                                    │   │
│  │  ┌──────────┐  ┌──────────┐  ┌───────────────┐  │   │
│  │  │  Drawing  │  │Annotation│  │  CopilotKit   │  │   │
│  │  │  Surface  │  │ Renderer │  │  Provider +   │  │   │
│  │  │ (tldraw)  │  │  Engine  │  │  Chat/Intent  │  │   │
│  │  └──────────┘  └──────────┘  └───────────────┘  │   │
│  │  ┌──────────┐  ┌──────────────────────────────┐  │   │
│  │  │  Framer   │  │    Mode Indicator / HUD      │  │   │
│  │  │  Motion   │  │  (draw vs interact-through)  │  │   │
│  │  └──────────┘  └──────────────────────────────┘  │   │
│  └──────────────────────────────────────────────────┘   │
│                         ▲ IPC ▼                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │            MAIN PROCESS (Node.js)                 │   │
│  │                                                    │   │
│  │  ┌──────────┐  ┌──────────┐  ┌───────────────┐  │   │
│  │  │  Screen   │  │  World   │  │  Intelligence │  │   │
│  │  │  Capture  │  │  Model   │  │   Cascade     │  │   │
│  │  │  Service  │  │  Manager │  │  (3 tiers)    │  │   │
│  │  └──────────┘  └──────────┘  └───────────────┘  │   │
│  │  ┌──────────┐  ┌──────────┐  ┌───────────────┐  │   │
│  │  │Screenpipe│  │  Redis    │  │  CopilotKit   │  │   │
│  │  │  Client  │  │  Client   │  │   Runtime     │  │   │
│  │  └──────────┘  └──────────┘  └───────────────┘  │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
└─────────────────────────────────────────────────────────┘
         │                    │                │
         ▼                    ▼                ▼
   ┌──────────┐        ┌──────────┐    ┌──────────────┐
   │Screenpipe│        │  Redis   │    │  Claude API  │
   │ (local   │        │ (agent   │    │  Haiku/      │
   │  service)│        │  memory) │    │  Sonnet/Opus │
   └──────────┘        └──────────┘    └──────────────┘
```

---

### Module-by-Module Breakdown

#### Module 1: Glass Shell (Electron)

**Purpose**: The transparent desktop overlay with two-mode interaction.

**How it works**:
- A single frameless, transparent `BrowserWindow` covering the full screen
- `alwaysOnTop: true` at `'screen-saver'` level (above all apps including fullscreen)
- `transparent: true`, `frame: false`, `hasShadow: false`
- `visibleOnAllWorkspaces: true` with `visibleOnFullScreen: true`

**Mode toggle**:
- Default: `setIgnoreMouseEvents(true, { forward: true })` — clicks pass through, but mouse position is still tracked (needed for proximity-based annotation opacity)
- Hotkey held (e.g., `Cmd+Shift`): `setIgnoreMouseEvents(false)` — glass captures input, user draws
- The `forward: true` option on macOS lets us track mouse position even in click-through mode (critical for the "annotations near cursor become more prominent" feature)
- Toggle latency target: <50ms (this is just a function call, easily achievable)

**Visual feedback on mode change**:
- Interact-through mode: Annotations visible at resting opacity, no dimming
- Draw mode: Slight dim effect on underlying apps (CSS `background: rgba(0,0,0,0.08)`), subtle edge glow, dot grid appears

**Global hotkey**: Registered via Electron's `globalShortcut` module. Needs macOS accessibility permission.

---

#### Module 2: Drawing Surface (tldraw + Rough.js + perfect-freehand)

**Purpose**: The whiteboard layer where user and Claude both draw.

**Why tldraw**: It gives us the full annotation toolkit out of the box — freehand, shapes, arrows, sticky notes, text, selection, undo/redo, zoom/pan. We strip it down to just the tools we need and render it on a transparent background.

**Architecture**:
- tldraw's `<Tldraw>` component mounted in the renderer process with transparent background via custom `components` prop (replace `Background` component with `null`)
- CSS on the tldraw container: `pointer-events: none` when in interact-through mode, `pointer-events: auto` when in draw mode
- Two custom shape categories with distinct renderers:

**User annotations** (warm amber/yellow):
- Freehand strokes rendered via `perfect-freehand` for natural, pressure-sensitive feel
- Circles and shapes rendered via `Rough.js` for the hand-drawn, slightly imperfect look the PRD calls for
- Sticky notes with a warm-colored background

**Claude annotations** (cool indigo/violet):
- Clean SVG rendering — smooth curves, precise lines
- Each annotation has a "✦" glyph and brief text label
- Dashed lines for connections (vs. user's solid lines)
- Animations handled by Framer Motion (fade-in, glow, settle)

**Why not just Excalidraw**: Excalidraw is more opinionated and harder to strip down. tldraw's SDK is designed for embedding and customization. Also, Excalidraw's built-in hand-drawn style would apply to BOTH user and Claude annotations equally — we need user annotations to look hand-drawn and Claude annotations to look clean, which requires custom renderers.

---

#### Module 3: Screen Intelligence (Screenpipe)

**Purpose**: Continuous screen capture, OCR, and text coordinate registry — the "eyes" of the system.

**Why Screenpipe instead of building from scratch**: Building a screen capture pipeline + OCR engine + text coordinate database + incremental diffing from scratch would consume most of the hackathon. Screenpipe gives us all of this out of the box, battle-tested, with a clean API.

**Integration approach**:
- Screenpipe runs as a background service on the machine (installed via `brew install screenpipe` or from the app)
- Havruta's main process communicates with it via its REST API on `localhost:3030`
- Key endpoints used:
  - `GET /search?content_type=vision&limit=1` — get latest screen capture with OCR text
  - `GET /frames/{frame_id}/ocr` — get text positions with bounding boxes for a specific frame
  - `GET /search?q=keyword&app_name=X` — search for specific text in specific apps
  - Streaming endpoint for real-time vision events (new OCR data as it's captured)

**What this gives the World Model**:
- Every piece of text on screen, with its `(x, y, width, height)` bounding box
- Which app and window each text belongs to
- Temporal history (what was on screen when)
- Change detection (new text appearing, text disappearing)

**Region capture for gesture interpretation**:
- When the user finishes a gesture (e.g., circles something), we need a screenshot of just that region
- Option A: Use Screenpipe's latest frame + crop to the bounding box of the gesture
- Option B: Use Electron's `desktopCapturer` or native `screencapturekit-rs` for on-demand region capture
- I recommend Option B for the gesture screenshots (more responsive, exact timing) and Screenpipe for the continuous World Model feed

**Compositing**: When the user draws a circle, we:
1. Capture a screenshot of the region around the gesture (using Electron `desktopCapturer`)
2. Render the user's annotation onto the screenshot (composite via canvas `drawImage`)
3. Send the composited image to Claude's vision API
4. This is the "flattened image approach" from the PRD, achieved with minimal code

---

#### Module 4: World Model (Redis)

**Purpose**: The structured representation of everything on screen — the "brain's memory."

**Why Redis (your instinct is right)**:
- The World Model is a hot data structure that gets read and written constantly (every 500ms-1s)
- Redis gives sub-millisecond reads/writes — perfect for the Watcher's fast polling loop
- Redis's agent-memory-server adds **semantic search** — enabling the Thinker to find relevant past observations
- Session persistence: the World Model survives app restarts (nice for the demo — start the session, do some work, restart, your glass state is still there)
- Redis Hashes, Sorted Sets, and JSON module map naturally to the World Model schema

**World Model schema in Redis**:

```
Key: havruta:world:{session_id}

havruta:windows:{session_id}          → Hash of window objects
  - {window_id}: { title, app_name, bbox: {x,y,w,h}, visible }

havruta:textmap:{session_id}          → Sorted Set (score = timestamp)
  - Each member: { text, x, y, w, h, window_id, confidence }

havruta:annotations:{session_id}      → Hash of active annotations
  - {annotation_id}: { type, author, position, content, importance,
                        relevance_decay, age, status, opacity }

havruta:history:{session_id}          → List (append-only log)
  - Each entry: { timestamp, event_type, details }

havruta:context:{session_id}          → JSON
  - { intent, focus_areas, established_goals, active_since }
```

**Redis agent-memory-server integration**:
- Use it for the **long-term memory** layer: past sessions, learned patterns, user preferences
- When the Thinker does deep analysis, it can search across past session observations via vector similarity
- This makes the demo richer: "Claude noticed you worked on this same problem last Tuesday and flagged the same issue"

**Simpler alternative if Redis adds friction**: If getting Redis set up takes too long, Zustand in-process as a fallback. But Redis is the right answer for production and hackathon sponsor credit.

---

#### Module 5: Intelligence Cascade (Claude API + CopilotKit)

This is the most architecturally interesting module. Here's where CopilotKit and direct Claude API each play their best role.

**Tier 1: The Watcher (Direct Claude Haiku API)**

- **Why direct API, not CopilotKit**: The Watcher needs to fire every 500ms-1s with minimal overhead. CopilotKit's runtime adds latency (HTTP hop to runtime → LiteLLM proxy → Claude API). For a 200-500ms response budget, we need the thinnest possible path.
- Runs in the Electron main process
- Polls the World Model diff (what changed since last check)
- Sends text-only messages to Haiku 4.5 with streaming
- **Prompt caching**: Cache the system prompt + World Model base context. Only the diff is new tokens. This makes the Watcher extremely cheap (~$0.001 per call with caching)
- Decision output: `{ action: "acknowledge" | "escalate_analyst" | "escalate_thinker" | "ignore", reason: string }`
- On "acknowledge": sends a tiny pulse animation to the renderer via IPC
- On "escalate": fires the Analyst and/or Thinker

**Tier 2: The Analyst (CopilotKit CoAgent)**

- **Why CopilotKit here**: The Analyst produces annotations that need to appear in the UI. CopilotKit's `useCopilotAction` is perfect for this — the agent calls actions like `placeInsightNote`, `drawConnection`, `highlightContent`, and CopilotKit handles routing the action to the React renderer.
- Model: Sonnet 4.5 (via CopilotKit runtime → LiteLLM → Claude API)
- Input: World Model context (shared via `useCopilotReadable`), the Watcher's escalation reason, and optionally a targeted screenshot region
- Output: Annotation actions executed via CopilotKit actions
- Response time: 1-3 seconds (acceptable since CopilotKit overhead is ~200ms)

**Tier 3: The Thinker (CopilotKit CoAgent, async)**

- Same CopilotKit pipeline as Analyst but with Opus 4.6
- Runs asynchronously — the user never waits for it
- Input: Full World Model + annotation history from Redis + past session memory
- Output: Deep insight annotations with distinct visual treatment
- Fires rarely — only when the Analyst identifies something needing deeper reasoning

**CopilotKit integration architecture**:

In the **renderer process**:
- `<CopilotKit runtimeUrl="http://localhost:3001/api/copilotkit">` wraps the React app
- `useCopilotReadable({ description: "Current screen state", value: worldModelSummary })` — shares the World Model with agents
- `useCopilotReadable({ description: "User annotations", value: userAnnotations })` — shares what the user has drawn
- `useCopilotAction({ name: "placeInsightNote", parameters: [...], handler: (params) => { /* render annotation on glass */ } })` — Claude places an insight note
- `useCopilotAction({ name: "drawConnection", parameters: [...], handler: (params) => { /* render connection line */ } })` — Claude draws a connection
- `useCopilotAction({ name: "highlightContent", parameters: [...], handler: ... })` — Claude highlights/flags content
- `useCopilotAction({ name: "askUserIntent", parameters: [...], handler: ... })` — Claude asks what to focus on
- `useCoAgent("analyst")` and `useCoAgent("thinker")` for bidirectional state sync

In the **main process** (or a local Express server on port 3001):
- `CopilotRuntime` configured with an adapter pointing to Claude via LiteLLM proxy
- Backend actions for screen capture, World Model queries, Redis memory retrieval
- The runtime handles conversation management, streaming, and action dispatch

**Why this split works well**:
- The Watcher (speed-critical, always-on) uses the thinnest path: direct Haiku API
- The Analyst and Thinker (produce UI output, need action execution) use CopilotKit (designed for exactly this)
- CopilotKit gets used for its actual strengths, not shoe-horned
- Both CopilotKit and Redis are demonstrably central to the architecture (hackathon sponsor credit)

---

#### Module 6: Annotation Renderer

**Purpose**: Takes Claude's semantic annotation instructions and renders them at precise screen locations.

**How it works**:
1. Claude (via CopilotKit action) says: `placeInsightNote({ anchorText: "March 3 deadline", windowTitle: "Google Docs", content: "This conflicts with the Slack message about a 2-week delay", importance: 0.8 })`
2. The action handler queries the World Model's text map in Redis: "Where is 'March 3 deadline' in the 'Google Docs' window?"
3. Redis returns: `{ x: 450, y: 320, w: 180, h: 20 }`
4. The renderer creates a tldraw shape at those coordinates: a purple note with Claude's text, positioned just to the right of the anchor text
5. Framer Motion animates: fade-in over 300ms with a brief glow, then settle to resting opacity

**For connections between windows**:
1. Claude says: `drawConnection({ fromText: "March 3 deadline", fromWindow: "Google Docs", toText: "2 weeks minimum", toWindow: "Slack", label: "Timeline conflict" })`
2. Both endpoints are looked up in the World Model
3. A dashed indigo line animates between the two points ("draws itself" from start to end)
4. A label appears at the midpoint

**Annotation lifecycle (managed by Framer Motion + Zustand local state)**:
- New: fade-in with glow → settle to ~80% opacity
- Aging: opacity decays over time (configurable per importance level)
- Near cursor: opacity increases (proximity tracked via mouse position forwarding)
- Far from cursor: opacity decreases
- Dismissed: user swipes/crosses out → dissolve animation → remove from state
- Resolved: underlying content changes → annotation fades out

---

#### Module 7: Gesture Interpretation Pipeline

**Purpose**: When the user draws on the glass, interpret what they meant.

**The flow**:
1. User holds hotkey → glass enters draw mode
2. User draws (circle, arrow, scribble, etc.) using tldraw tools
3. User releases hotkey (or lifts pen) → gesture complete
4. System captures: (a) the bounding box of the gesture on the glass, (b) a screenshot of the same region from the underlying desktop
5. Composite: overlay the gesture rendering onto the screenshot
6. Send composite image to Claude vision (Sonnet 4.5 for quality, or Haiku for speed)
7. Claude returns semantic interpretation: "User circled the revenue figure in the spreadsheet and drew an arrow to the email subject line about budget cuts"
8. This interpretation becomes input for the Analyst tier
9. Analyst produces a response annotation → rendered on glass

**Why Claude vision is essential here (scoring criterion 4)**: No generic LLM can look at a screenshot with a hand-drawn yellow circle and understand "the user circled the third paragraph in what appears to be a Notion doc, specifically the sentence about competitor pricing." This requires Claude's vision + reasoning capabilities working together. This is the core of the "impossible without Claude" argument.

---

### Integration Points Summary

```
Screenpipe ──OCR+coords──→ World Model (Redis) ←──reads── Watcher (Haiku direct)
                                    ↑                           │
                                    │                     escalation
                                    │                           ▼
User gesture ──composite img──→ Claude Vision        Analyst (CopilotKit)
                                    │                           │
                                interpretation          actions via
                                    │                  useCopilotAction
                                    ▼                           ▼
                              Analyst input        Annotation Renderer
                                                   (tldraw + Framer Motion)
                                                          │
                                                          ▼
                                                    Glass (Electron)
```

---

### Implementation Phases (Hackathon Timeline)

**Phase 1: Core Loop (first ~8 hours)** — Targets criterion 1 (working prototype)

1. Electron transparent overlay with hotkey toggle between draw/interact-through
2. tldraw embedded with transparent background, basic drawing tools working
3. Screenshot capture of gesture region (using `desktopCapturer`)
4. Composite annotation onto screenshot (canvas API)
5. Send to Claude Sonnet vision API → get text interpretation back
6. Display Claude's response as a basic text annotation on the glass near the gesture
7. **Milestone**: The core loop works. User draws → Claude interprets → Claude responds on the glass.

**Phase 2: Intelligence Layer (next ~6 hours)** — Targets criteria 3 & 4

8. Screenpipe integration — pull OCR text + coordinates into a World Model data structure
9. Redis setup — persist the World Model, store annotation state
10. Annotation placement engine — Claude references text semantically, system looks up coordinates and renders at the right place
11. Watcher tier (Haiku) — background monitoring of World Model changes, simple escalation logic
12. **Milestone**: Claude places annotations at the right locations. Watcher detects screen changes.

**Phase 3: CopilotKit + Polish (next ~6 hours)** — Targets criteria 2 & 3

13. CopilotKit runtime setup with LiteLLM → Claude adapter
14. Define CopilotKit actions: `placeInsightNote`, `drawConnection`, `highlightContent`, `askUserIntent`
15. `useCopilotReadable` to share World Model with agents
16. Analyst as CoAgent producing annotations via actions
17. Thinking indicators (Framer Motion): watcher pulse, analyst shimmer, thinker orbit
18. Visual polish: user annotations (Rough.js hand-drawn) vs. Claude annotations (clean SVG)
19. **Milestone**: Three-tier intelligence working. CopilotKit managing the agent↔UI interaction.

**Phase 4: Demo Prep (final ~4 hours)**

20. Demo scenario scripted: real apps open, user annotates, Claude responds, cross-app connections
21. Redis agent memory for session context (intent question at start)
22. Clutter management basics (opacity aging, proximity focus)
23. Stability testing and bug fixes
24. **Milestone**: Polished, stable demo ready.

---

### Thoughts, Concerns, and Recommendations

**On CopilotKit**: Honest assessment — CopilotKit adds real value for the Analyst/Thinker action execution and shared state, but it also adds meaningful complexity (runtime server, LiteLLM proxy, CopilotKit provider setup). My recommendation: build Phase 1 and 2 without it (direct Claude API for everything), then layer CopilotKit in during Phase 3. If Phase 3 runs into trouble, you still have a fully working product that scores well on all four criteria. CopilotKit is an enhancement, not a requirement.

**On Redis**: Easier to integrate than CopilotKit. A Redis server with basic hash/JSON operations for the World Model is straightforward. The agent-memory-server adds semantic search but is a separate setup. My recommendation: use basic Redis (`ioredis` npm package) for the World Model from Phase 2. Add the agent-memory-server for long-term memory in Phase 4 only if time allows.

**On Screenpipe**: This is the highest-leverage external tool. Without it, building the OCR + coordinate pipeline alone could take 8+ hours. With it, that's reduced to ~1-2 hours of integration work. Make sure it's installed and running before the hackathon starts.

**On tldraw vs. simpler canvas**: tldraw gives you a LOT for free (tools, undo, shapes, pan/zoom). But it's also a big dependency with opinions about how things work. If you hit friction with tldraw's transparency/overlay behavior, the fallback is: raw HTML Canvas + Rough.js + perfect-freehand + custom tool state machine. More work, but complete control. I'd start with tldraw and only fall back if it fights the overlay use case.

**Biggest risk**: The Electron transparent overlay on macOS. The click-through toggle, the always-on-top behavior, the interaction with other fullscreen apps — this can be finicky. I'd allocate the first 2-3 hours of the hackathon to getting THIS right before anything else. If the glass doesn't feel right, nothing else matters.

**What scores a 5 on every criterion**:
- **Working Prototype**: The core loop (draw → interpret → annotate) works flawlessly for the demo scenario. No crashes, sub-second feel.
- **Interface Novelty**: The judge pulls down the glass, draws a circle around something, and Claude responds spatially on the glass. That's never been done before.
- **Generative Interfaces**: Claude's reasoning creates the spatial layout of annotations, connections, and insights. The interface IS the AI output.
- **Leveraging Claude**: Vision interprets annotated screenshots. Cross-context reasoning connects items across different applications. Long context holds the entire World Model. This is uniquely Claude.

Want me to go deeper on any specific module, or are you ready to start building?

