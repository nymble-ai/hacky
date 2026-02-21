# Havruta

**A transparent AI thinking layer over your entire desktop.**

> **Havruta** (חַבְרוּתָא) — Aramaic for "study partner." In the Talmudic tradition, learning happens not alone but in pairs, challenging and building on each other's thinking.

You draw. Claude draws with you. Neither of you leaves your tools.

---

## What is Havruta?

Havruta is a transparent overlay that sits on top of your entire desktop — like a sheet of glass laid over your desk. Behind the glass: your actual applications, exactly as they are. On the glass: a shared space where you and Claude think together about what's in front of you.

- **Circle** something in a document — Claude tells you what it notices
- **Draw an arrow** between two apps — Claude analyzes the connection
- **Just keep working** — Claude watches in the background, catching contradictions, deadlines, and cross-app insights you might miss
- **Chat directly** — open the chat bar and talk to Claude like a study partner who can see your screen

Havruta doesn't integrate with your apps. It doesn't require plugins or permissions. It simply *looks at your screen* the way a study partner sitting behind you would — and thinks about what it sees.

---

## Demo

| Feature | What happens |
|---|---|
| Draw a circle | Claude interprets what you circled and places an insight nearby |
| Draw an arrow between apps | Claude analyzes the relationship between the two items |
| Open the chat | Ask Claude anything about what's on your screen |
| Switch apps | Claude tracks context across windows, annotations follow |
| Just work | The Watcher tier monitors for important changes and speaks up when it matters |

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                 ELECTRON OVERLAY                     │
│   Transparent, frameless, always-on-top window       │
│   Cmd+\ toggles draw mode / Cmd+Shift+C opens chat  │
├─────────────────────────────────────────────────────┤
│  React Renderer                                      │
│  ├── Glass (tldraw canvas, transparent background)   │
│  ├── ChatBar (pill → bar → panel → focus mode)       │
│  ├── Claude Annotations (draggable, dismissable)     │
│  ├── Context Navigator (multi-window layer switcher) │
│  └── Thinking Indicators (watcher pulse, analyst)    │
├─────────────────────────────────────────────────────┤
│  Main Process                                        │
│  ├── Intelligence Cascade (Watcher → Analyst)        │
│  ├── World Model Manager (screen state + annotations)│
│  ├── Screenpipe Poller (continuous OCR)               │
│  ├── Memory Service (persistent across sessions)     │
│  ├── Annotation Resolver (placement + metadata)      │
│  └── Chat Handler (vision + text conversations)      │
└──────────┬──────────────┬────────────────┬──────────┘
           │              │                │
     Screenpipe      Redis Agent       Claude API
    (OCR, local)    Memory Server     (Haiku/Sonnet)
```

### Intelligence Cascade

| Tier | Model | Purpose | Speed |
|---|---|---|---|
| **Watcher** | Claude Haiku 4.5 | Monitors screen changes, decides what's important | ~500ms |
| **Analyst** | Claude Sonnet 4.6 | Produces insights, annotations, and chat responses | 1-3s |
| **Thinker** | Claude Opus 4.6 | Deep cross-context analysis (rare, async) | 5-20s |

---

## Getting Started

### Prerequisites

- **macOS** (14+) — Havruta uses native screen capture and Electron overlay features
- **Node.js** 20+ and npm
- **Anthropic API key** — [Get one here](https://console.anthropic.com/)

### Quick Start

```bash
# Clone the repo
git clone https://github.com/nymble-ai/hacky.git
cd hacky

# Install dependencies
npm install

# Set up your API key
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY

# Run the app
npm run dev
```

That's it. The overlay will appear, and you can start drawing with `Cmd+\` or chatting with `Cmd+Shift+C`.

### Optional: Screen Intelligence (Screenpipe)

Screenpipe gives Havruta continuous OCR access to your screen — enabling the Watcher to detect changes and the World Model to track text across windows.

```bash
# Install
curl -fsSL get.screenpi.pe/cli | sh

# Run (in a separate terminal)
screenpipe --disable-audio --port 3030
```

Grant **Screen Recording** permission when prompted. If Screenpipe isn't running, Havruta still works — you just won't get ambient observations or text-anchored placement.

### Optional: Persistent Memory (Redis Agent Memory Server)

The memory server gives Claude persistent memory across sessions — it remembers your projects, preferences, and past observations.

```bash
# Start Redis Stack (requires Docker)
docker run -d --name redis-stack -p 6379:6379 redis/redis-stack:latest

# Clone and set up the memory server
git clone https://github.com/redis/agent-memory-server.git
cd agent-memory-server
brew install uv  # or: pip3 install uv
uv sync

# Create .env in the agent-memory-server directory
cat > .env << EOF
DISABLE_AUTH=true
REDIS_URL=redis://localhost:6379
LONG_TERM_MEMORY=true
ENABLE_DISCRETE_MEMORY_EXTRACTION=true
ANTHROPIC_API_KEY=your-key-here
EOF

# Run the memory server (in a separate terminal)
uv run agent-memory api --task-backend=asyncio
```

If the memory server isn't running, Havruta works without persistent memory — each session starts fresh.

---

## Usage

### Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Cmd+\` | Toggle draw mode (draw on the glass / interact with apps) |
| `Cmd+Shift+C` | Toggle chat bar (works in any mode) |
| `D` | Switch to freehand draw tool (in draw mode) |
| `A` | Switch to arrow tool (in draw mode) |
| `N` | Switch to sticky note tool (in draw mode) |
| `C` | Cycle annotation color (in draw mode) |
| `S` | Cycle stroke size (in draw mode) |

### Interaction Modes

**Interact-through (default)** — The glass is present but passive. Your clicks pass through to apps underneath. Claude's annotations are visible. The Watcher monitors in the background.

**Draw mode** (`Cmd+\`) — Your input is captured by the glass. Draw circles, arrows, and notes. Apps underneath don't receive input. A subtle visual shift shows you're in draw mode.

**Chat** (`Cmd+Shift+C`) — Opens a collapsible chat bar. Claude can see your screen via screenshots and responds conversationally. The chat bar is interactive regardless of which mode you're in.

### What to Try

1. Open a few different apps (a document, a browser tab, a message thread)
2. Press `Cmd+\` and circle something interesting
3. Claude will analyze what you circled and place an annotation nearby
4. Draw an arrow between items in different apps — Claude analyzes the relationship
5. Press `Cmd+Shift+C` and ask Claude a question about what's on your screen
6. Switch between apps — the context navigator on the right shows which windows have annotations

---

## Project Structure

```
src/
├── main/                    # Electron main process
│   ├── index.ts             # Entry point, startup orchestration
│   ├── overlay-window.ts    # Transparent BrowserWindow setup
│   ├── ipc-handlers.ts      # IPC routing (gestures, chat, context)
│   ├── hotkey.ts            # Global keyboard shortcuts
│   ├── screen-capture.ts    # macOS screencapture + compositing
│   ├── claude/
│   │   ├── cascade.ts       # Watcher → Analyst → Thinker routing
│   │   ├── client.ts        # Anthropic SDK wrapper (vision + text)
│   │   ├── prompts.ts       # System prompts for each tier
│   │   └── watcher-loop.ts  # Background monitoring loop
│   ├── world-model/
│   │   ├── manager.ts       # Central state: screen content + annotations
│   │   └── differ.ts        # OCR snapshot diffing
│   ├── annotation/
│   │   ├── placement.ts     # Fuzzy text matching → pixel coordinates
│   │   └── resolver.ts      # Annotation creation with full metadata
│   ├── screenpipe/
│   │   ├── client.ts        # Screenpipe REST client
│   │   └── poller.ts        # Continuous OCR polling
│   ├── memory/
│   │   ├── redis-memory-client.ts  # Redis Agent Memory Server client
│   │   └── memory-service.ts       # Session + long-term memory
│   └── chat/
│       └── handler.ts       # Chat message processing
├── renderer/                # React frontend
│   ├── App.tsx              # Root component
│   ├── components/
│   │   ├── Glass.tsx        # tldraw drawing surface
│   │   ├── ChatBar.tsx      # Collapsible chat interface
│   │   ├── ClaudeAnnotation.tsx  # Annotation cards
│   │   ├── ContextNavigator.tsx  # Multi-window layer switcher
│   │   ├── ConnectionLine.tsx    # Cross-window SVG connections
│   │   ├── ThinkingIndicator.tsx # Pulsing indicators
│   │   └── ...
│   └── hooks/
│       ├── useAnnotations.ts    # Annotation state + context filtering
│       ├── useChat.ts           # Chat message state
│       ├── useContexts.ts       # Window context state
│       ├── useGestureCapture.ts # tldraw shape → screenshot pipeline
│       └── useGlassMode.ts     # Draw/interact-through mode
├── shared/
│   ├── types.ts             # Shared TypeScript types
│   └── constants.ts         # Configuration constants
└── preload/
    └── index.ts             # IPC bridge (contextBridge)
```

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Desktop shell | Electron | Transparent overlay + click-through + global hotkeys |
| Drawing surface | tldraw | Full annotation toolkit with transparent background |
| AI | Claude API (Haiku, Sonnet, Opus) | Vision + reasoning for screen interpretation |
| Screen capture | macOS screencapture + sharp | Fast, native screenshot + compositing |
| OCR | Screenpipe (optional) | Continuous text extraction with window context |
| Memory | Redis Agent Memory Server (optional) | Persistent semantic memory across sessions |
| Fuzzy matching | Fuse.js | Text-anchored annotation placement |
| Animations | Framer Motion | Smooth annotation lifecycle animations |
| Frontend | React 19 + TypeScript | Type-safe component architecture |

---

## Configuration

All configuration lives in `src/shared/constants.ts`:

- **CLAUDE_MODELS** — Which Claude model to use for each intelligence tier
- **CONFIDENCE** — Thresholds for annotation display vs. chat routing
- **SCREENPIPE** — Screenpipe polling URL and interval
- **MEMORY** — Redis Agent Memory Server URL
- **WATCHER_CONFIG** — Watcher polling interval and significance threshold

---

## Development

```bash
# Development with hot reload
npm run dev

# Production build
npm run build

# Package for macOS
npm run build:mac
```

### External Services (all optional)

| Service | Port | Purpose |
|---|---|---|
| Screenpipe | 3030 | Continuous OCR + screen capture |
| Redis Agent Memory Server | 8000 | Persistent AI memory |
| Redis Stack | 6379 | Backing store for memory server |

The app degrades gracefully without any of these — core gesture and chat functionality works with just the Anthropic API key.

---

## How It Works

1. **You draw on the glass** — tldraw captures your shapes, exports them as PNG
2. **Screenshot + annotation composited** — Your drawing is overlaid on a screenshot of the region
3. **Claude interprets** — The composite image is sent to Claude's vision API: "The user drew this. What did they mark?"
4. **Claude responds spatially** — The response appears as an annotation on the glass, positioned near what you circled
5. **Meanwhile, the Watcher watches** — Screenpipe feeds OCR text into the World Model. The Watcher (Haiku) checks for significant changes every few seconds and escalates to the Analyst when something matters
6. **Memory accumulates** — Every interaction is stored. Claude remembers your projects, your preferences, and what it noticed in past sessions

---

## License

MIT

---

## Credits

Built at [AI Tinkerers NYC Hackathon](https://nyc.aitinkerers.org) by the Nymble AI team.

Powered by [Claude](https://anthropic.com) | [Screenpipe](https://screenpi.pe) | [Redis Agent Memory Server](https://github.com/redis/agent-memory-server) | [tldraw](https://tldraw.com)
