# Monkey — Technical Architecture Document

## Overview

Monkey is an Electron desktop overlay that renders a 3D AI-powered monkey character on a transparent always-on-top window. The monkey observes the user's screen via Claude's vision API, makes observations, and provides multiple creative interaction modes (Constellation, Seance, Wander). The entire app runs as a single Electron process with a vanilla JS + Three.js renderer.

---

## Process Architecture

```
┌──────────────────────────────────────────────────────────────┐
│  ELECTRON MAIN PROCESS  (main.js)                            │
│  - BrowserWindow (transparent, frameless, always-on-top)     │
│  - Global shortcut: Cmd+G toggle                             │
│  - IPC handlers: screen capture, API key, click-through      │
│  - DuckDuckGo web search (Node-side, no CORS)                │
│                                                              │
│         ▼ IPC via preload.js (contextBridge)                 │
│                                                              │
│  RENDERER PROCESS  (renderer/index.html + modules)           │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  DOM LAYER (z-index 1-997)                             │  │
│  │  - Glass surface (#glass-surface)                      │  │
│  │  - Particle canvas (effects.js)                        │  │
│  │  - Corner glows, pull-down sweep                       │  │
│  │  - Thought bubbles, floating panels                    │  │
│  │  - SVG drawing layer (drawing.js)                      │  │
│  │  - Constellation threads/stars (constellation.js)      │  │
│  │  - Seance orbs (seance.js)                             │  │
│  │  - Wander bubbles (wander.js)                          │  │
│  │  - Side panel (card list)                              │  │
│  │  - Toolbar + status bar                                │  │
│  ├────────────────────────────────────────────────────────┤  │
│  │  THREE.JS LAYER (z-index 998, pointer-events: none)    │  │
│  │  - Orthographic camera (1 unit = 1px, Y-down)          │  │
│  │  - MonkeyModel (cel-shaded 3D mesh)                    │  │
│  │  - Vine (CatmullRom tube + leaves + berries)           │  │
│  │  - VerletTail (rope physics)                           │  │
│  │  - Projectiles (bananas)                               │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

---

## File Map

```
monkey/
├── main.js                         # Electron main process
├── preload.js                      # IPC bridge (contextBridge)
├── package.json                    # electron, @anthropic-ai/sdk, dotenv
├── .env                            # ANTHROPIC_API_KEY
├── renderer/
│   ├── index.html                  # Entry point: all HTML/CSS + core JS logic
│   ├── claude.js                   # Claude API wrapper (all AI calls)
│   ├── constellation.js            # Constellation mode (SVG threads + stars)
│   ├── seance.js                   # Seance mode (glowing orbs + perspectives)
│   ├── wander.js                   # Wander mode (drifting bubbles)
│   ├── drawing.js                  # Freehand pen tool (SVG paths)
│   ├── effects.js                  # Particles, corner glows, pull-down sweep
│   ├── index-original.html         # Backup of earlier version
│   └── modules/
│       ├── MonkeyController.js     # Top-level orchestrator for 3D monkey
│       ├── CuteMonkeyController.js # Alternate monkey variant
│       ├── MonkeyScene.js          # Three.js scene, camera, lighting
│       ├── MonkeyModel.js          # 3D monkey mesh (primitives)
│       ├── PhysicsWorld.js         # Verlet physics simulation
│       ├── MonkeyRagdoll.js        # Physics body (particle chain)
│       ├── VerletTail.js           # Tail rope physics
│       ├── Expressions.js          # Facial animation controller
│       ├── StateMachine.js         # Behavioral state machine
│       ├── Projectiles.js          # Banana throwing system
│       ├── DragHandler.js          # Mouse drag interaction
│       ├── RenderLoop.js           # requestAnimationFrame loop
│       └── FABRIK.js               # Inverse kinematics (climbing)
└── cute-monkey/                    # Standalone copy (own node_modules)
```

---

## 1. Main Process (`main.js`)

### Window Creation

```javascript
win = new BrowserWindow({
  transparent: true,     // See-through background
  frame: false,          // No title bar
  hasShadow: false,      // No OS shadow
  resizable: false,
  alwaysOnTop: true,     // Level: 'floating'
  backgroundColor: '#00000000',
  webPreferences: {
    nodeIntegration: false,
    contextIsolation: true,
    preload: 'preload.js'
  }
});
```

The window covers the full primary display. Mouse events pass through by default (`setIgnoreMouseEvents(true, { forward: true })`).

### Global Shortcut

`Cmd+G` / `Ctrl+G` toggles glass active state. On toggle:
1. Flips `isGlassActive` boolean
2. Keeps window in pass-through mode (renderer handles selective capture via IPC)
3. Sends `glass-toggle` event to renderer with `{ active, drawMode }`

### IPC Handlers

| Channel | Direction | Description |
|---------|-----------|-------------|
| `capture-screen` | renderer → main | Screenshot via `desktopCapturer` (includes overlay) |
| `capture-clean-screen` | renderer → main | Hides window → captures → restores window |
| `get-screen-size` | renderer → main | Returns `{ width, height }` of primary display |
| `get-api-key` | renderer → main | Returns `process.env.ANTHROPIC_API_KEY` |
| `set-click-through` | renderer → main | Dynamic toggle: `true` = pass-through, `false` = capture |
| `web-search` | renderer → main | DuckDuckGo JSON API query (Node-side, avoids CORS) |
| `open-url` | renderer → main | Opens URL in default browser via `shell.openExternal()` |
| `glass-toggle` | main → renderer | Broadcast on Cmd+G press |

### Screen Capture

Two modes:
- **Dirty capture** (`capture-screen`): Grabs screen including the overlay itself
- **Clean capture** (`capture-clean-screen`): `win.hide()` → 150ms delay → capture → `win.show()` → restore always-on-top + pass-through

Both return `{ success, base64, dataUrl }`. Thumbnail size: 1920x1080.

---

## 2. Preload Bridge (`preload.js`)

Exposes `window.glass` to the renderer via `contextBridge.exposeInMainWorld()`:

```javascript
window.glass = {
  captureScreen(),           // → IPC capture-screen
  captureCleanScreen(),      // → IPC capture-clean-screen
  getScreenSize(),           // → IPC get-screen-size
  getApiKey(),               // → IPC get-api-key
  setClickThrough(bool),     // → IPC set-click-through
  webSearch(query),          // → IPC web-search
  openUrl(url),              // → IPC open-url
  copyText(text),            // clipboard.writeText (direct)
  onGlassToggle(callback)    // listens to glass-toggle event
}
```

---

## 3. Renderer Core (`index.html`)

The single HTML file contains all CSS, HTML structure, and core JavaScript inline. External modules are loaded via `<script>` tags and ES module imports.

### External Dependencies (CDN)

- **Google Fonts**: Caveat (handwriting), IBM Plex Mono (monospace)
- **Matter.js** `@0.20.0`: 2D physics (used for some interactions)
- **Three.js** `@0.170.0`: 3D rendering (via importmap → ES module)

### DOM Structure

```
<body>
  ├── #glass-surface              (transparent overlay, pointer-events: none)
  │   ├── #grid-dots              (subtle dot pattern for glass texture)
  │   ├── #pull-down-edge         (gold sweep animation on activation)
  │   ├── #glass-tint             (rgba(10,12,25,0.02) darkening)
  │   └── SVG #drawings-svg       (pen tool layer)
  │       └── <g id="drawings">   (drawn paths)
  │
  ├── #constellation-layer        (SVG threads + star nodes)
  ├── #seance-layer               (glowing orbs)
  ├── #wander-layer               (drifting bubbles)
  │
  ├── #toolbar                    (left edge, vertical icon strip)
  ├── #status-bar                 (bottom edge, mode + counts)
  │
  ├── #side-panel                 (right edge, scrollable card list)
  │   ├── .panel-header           (title + close button)
  │   └── #panel-cards            (card container)
  │
  ├── #thinking-indicator         (pulsing dot + "Claude is..." text)
  ├── #mode-indicator             (current mode display)
  │
  └── Three.js <canvas>           (injected by MonkeyScene, z-index: 998)
```

### Global State

```javascript
const state = {
  apiKey: '',
  screenSize: { width: 0, height: 0 },
  glassActive: false,
  drawMode: false,
  currentTool: 'select'
};
```

### Key Global Functions

| Function | Purpose |
|----------|---------|
| `updateGlassState()` | Syncs visibility of all layers, starts/stops effects |
| `toggleGlass()` | Programmatic glass toggle |
| `callClaude(system, user, includeScreenshot)` | Central API dispatch (wraps `claude.js`) |
| `setThinking(active, message)` | Show/hide thinking indicator |
| `showMode(message)` | Display mode label |
| `hideMode()` | Clear mode label |
| `handleObservation(result)` | Process monkey observation (widgets, positioning) |

### Click-Through System

The overlay is always in pass-through mode at the Electron level. The renderer selectively captures mouse events by calling `window.glass.setClickThrough(false)` when the cursor hovers over interactive elements (monkey, toolbar, panels) and `setClickThrough(true)` when it moves away. This allows clicking through to desktop apps while still interacting with overlay UI.

### Initialization Sequence

```
1. window.glass.getApiKey()          → store in state.apiKey
2. window.glass.getScreenSize()      → store in state.screenSize
3. Effects.init()                    → particle canvas, corner glows
4. Drawing.init()                    → SVG pen tool setup
5. MonkeyController.init()           → full 3D system bootstrap
6. window.glass.onGlassToggle(cb)    → register toggle listener
```

---

## 4. Claude API Integration (`claude.js`)

### API Dispatcher

`Claude.call(systemPrompt, userPrompt, options)`:

1. **Rate limiting**: Enforces 1000ms minimum between calls
2. **Screenshot**: If `options.includeScreenshot`, calls `window.glass.captureCleanScreen()`
3. **API detection**: Checks if key starts with `sk-or-` for OpenRouter, otherwise Anthropic
4. **Request**: POST to `https://api.anthropic.com/v1/messages` with:
   - Model: `claude-sonnet-4-5-20250514` (default)
   - Headers: `anthropic-dangerous-direct-browser-access: true`
   - Content: text + optional image (base64 PNG)
5. **JSON parsing**: 4-level fallback:
   - Direct `JSON.parse()`
   - Extract from `\`\`\`json ... \`\`\`` blocks
   - Regex for `{...}` block
   - Return raw text as `{ says: text }`

### Mode-Specific Methods

| Method | Returns | Key Fields |
|--------|---------|------------|
| `Claude.constellation()` | `{ observations[] }` | `connection_text`, `from_region`, `to_region`, `strength` |
| `Claude.wander()` | `{ bubbles[] }` | `text`, `region: { x_pct, y_pct }` |
| `Claude.seance()` | `{ presences[] }` | `name`, `color`, `movement`, `provocation`, `source_region` |
| `Claude.elaborate(text, x, y)` | `{ elaboration, new_threads[] }` | Expanded analysis of a connection |
| `Claude.synthesize(a, b)` | `{ synthesis, title }` | Merged insight from two colliding ideas |
| `Claude.debate(a, b)` | `{ exchange[] }` | Back-and-forth between two presences |

### Coordinate System

Claude returns positions as screen percentages (`x_pct`, `y_pct` from 0.0 to 1.0). Converted to pixels:

```javascript
x_pixels = x_pct * screenWidth
y_pixels = y_pct * screenHeight
```

This avoids resolution dependence and works because Claude can reliably identify "this element is ~70% across the screen."

---

## 5. Interaction Modes

### Constellation Mode (`constellation.js`)

**Trigger**: Toolbar button or keyboard shortcut

**Data flow**:
1. `captureCleanScreen()` → base64 screenshot
2. `Claude.constellation()` → JSON with `observations[]`
3. Each observation has `from_region` and `to_region` (x_pct/y_pct)
4. Regions converted to pixel coordinates
5. SVG elements rendered on `#constellation-layer`

**Visual elements**:
- **Threads**: SVG `<path>` with quadratic Bezier curves, stroke-dash animation
- **Stars**: Glowing circles (8-12px) at connection endpoints, with text labels
- **Midpoint dots**: Numbered indicators at thread centers

**Interactions**:
- **Drag stars**: Stars are draggable via mousedown/mousemove
- **Collision**: When 2 stars come within 50px → `Claude.synthesize()` → new card
- **Click star**: Triggers `Claude.elaborate()` → expansion card in panel
- **Hover**: 1.5x scale + glow intensification

**Staggered animation**: 300ms initial delay + 400ms per observation for cinematic reveal.

### Seance Mode (`seance.js`)

**Trigger**: Toolbar button

**Data flow**:
1. Clean screenshot → `Claude.seance()`
2. Returns 2-4 presences, each with color/movement/provocation
3. Orbs rendered on `#seance-layer`

**Visual elements**:
- **Orbs**: 3-layer radial gradients (core glow + mid ring + outer haze)
- **Colors**: amber, cyan, violet, emerald, rose (mapped to RGB values)
- **Movement**: Sine/cosine drift patterns (jellyfish-like)
- **Dim overlay**: `rgba(5, 3, 15, 0.3)` tint for atmosphere

**Interactions**:
- **Mouse proximity**: Orb brightens, perspective card highlighted in panel
- **Drag two orbs together** (within 150px): `Claude.debate()` → exchange cards
- **Click**: Focus card in panel

### Wander Mode (`wander.js`)

**Trigger**: Toggle button (stays active, generates continuously)

**Data flow**:
1. `Claude.wander()` called immediately, then every 15 seconds
2. Returns `{ bubbles[] }` with text and region
3. Orbs placed at screen positions with physics

**Visual elements**:
- **Orbs**: 16px amber glowing dots with radial gradient
- **Physics**: Velocity + acceleration, boundary bouncing, collision avoidance
- **Breathing**: Opacity oscillates via `sin()` cycle
- **Auto-fade**: Orbs fade and remove after ~50 seconds

**Interactions**:
- **Click**: Expands 2x with bright glow, then fades
- **Hover**: 1.8x scale, corresponding panel card highlighted
- **Delete**: Crosses out orb + removes panel card

---

## 6. 3D Monkey System (`renderer/modules/`)

### Initialization Chain

```
MonkeyController.init()
  ├── MonkeyScene.init(canvas)         → WebGL renderer, ortho camera, lights
  ├── MonkeyModel.build()              → 3D mesh from primitives
  ├── PhysicsWorld.init()              → Verlet particle system
  ├── MonkeyRagdoll.init(model)        → Physics body (particle chain)
  ├── VerletTail.init(ragdoll)         → Tail rope physics
  ├── ExpressionController.init(model) → Facial animation
  ├── StateMachine.init()              → HANGING, SWINGING, THROWING, etc.
  ├── ProjectileSystem.init(scene)     → Banana throwing
  ├── DragHandler.init()               → Mouse drag detection
  ├── RenderLoop.start()               → requestAnimationFrame loop
  └── Build vine geometry              → CatmullRom tube + decorations
```

### MonkeyScene.js — Three.js Setup

```javascript
// Renderer
WebGLRenderer({ alpha: true, premultipliedAlpha: false })
canvas.style.zIndex = 998
canvas.style.pointerEvents = 'none'

// Camera (orthographic, 1 unit = 1 pixel, Y-down)
OrthographicCamera(0, width, 0, height, 0.1, 1000)

// Lighting (cel-shaded look)
DirectionalLight(0xfff8e0, 1.3)   // Key: warm, upper-left
DirectionalLight(0xb0c4de, 0.45)  // Fill: cool, right
DirectionalLight(0xffe0b0, 0.5)   // Rim: warm backlight
AmbientLight(0x505050, 0.35)      // Base ambient
```

### MonkeyModel.js — 3D Mesh Construction

Built entirely from Three.js primitives (SphereGeometry, BoxGeometry, etc.):
- Head, body, arms, legs from spheres/boxes
- Eyes with iris + pupil + highlight layers
- Ears with inner/outer rings
- Multiple mouth shapes (for expressions)
- All materials use `MeshToonMaterial` with DataTexture gradient maps for cel-shading

Exposes `parts` object for expression control:
```javascript
model.parts = {
  eyeL, eyeR,     // Eye groups (iris, pupil, highlight)
  browL, browR,   // Brow meshes
  mouthHappy,     // Mouth shape variants
  mouthOpen,
  mouthSmirk,
  // etc.
}
```

### PhysicsWorld.js — Verlet Integration

- Particles with position, previous position, acceleration
- Constraints (distance, angle)
- Verlet integration: `newPos = 2 * pos - prevPos + acc * dt^2`
- Screen boundary enforcement
- Gravity vector applied per tick

### MonkeyRagdoll.js — Physics Body

- Chain of Verlet particles representing: head → torso → hip → upper/lower arms/legs
- Distance constraints between connected body parts
- Methods: `getTorsoPosition()`, `getHandPosition()` for vine anchor points
- Force application for throwing, swinging, reactions

### VerletTail.js — Tail Physics

- Verlet particle rope (8-12 segments)
- Builds Three.js tube mesh from particle positions
- Natural droop via gravity
- Reactive movement when monkey is dragged/thrown

### Vine Construction (in MonkeyController)

```javascript
// Anchor: above screen, centered on monkey X
// Path: CatmullRom curve from hand → anchor
// Visual: TubeGeometry along curve
// Decorations:
//   - 8 leaves (alternating sizes, cel-shaded green)
//   - 4 berries (small spheres along curve)
//   - 2 spiral tendrils (branching curves)
```

### Expressions.js — Facial Animation

States: `happy`, `thinking`, `surprised`, `mischief`, `dizzy`, `excited`, `listening`, `neutral`

Each expression configures:
- Iris position (x/y offset for eye direction)
- Pupil scale
- Brow rotation/position
- Active mouth shape (hide all, show one)
- Transition duration

### StateMachine.js — Behavioral States

```
HANGING ←→ SWINGING ←→ THROWING
    ↕           ↕
  IDLE ←→ CLIMBING
    ↕
 WALKING
```

Each state has `enter()`, `update()`, `exit()` hooks. Transitions carry data payloads (e.g., throw velocity, climb target).

### DragHandler.js — Mouse Interaction

- Detects mousedown on monkey (collision test against model bounds)
- Tracks drag distance and direction
- Multi-click detection (timing-based):
  - **Single click** → trigger observation
  - **Double click** → throw banana
  - **Drag + shake** → surprise reaction
- Direction reversal counting for shake detection (4+ reversals = shake)

### RenderLoop.js — Frame Loop

Per-frame update order:
1. Physics tick (Verlet integration)
2. Ragdoll constraint solving
3. Tail update
4. Expression interpolation
5. Vine geometry rebuild
6. Projectile positions
7. Eye tracking (toward cursor)
8. `renderer.render(scene, camera)`

---

## 7. Observation System

### Monkey Prompts

Stored in `window.MONKEY_PROMPT` (system prompt) and `window.OBSERVATION_PROMPTS` (user prompts array).

**System prompt** instructs Claude:
- You're a monkey on a transparent glass overlay
- You can see everything on the user's screen
- Be funny, self-aware about your absurd existence
- Return JSON: `{ "says": "...", "context": "...", "position": "...", "widget": null }`

### Three-Agent System (Think / Build / Find)

When triggered (via thought bubble action buttons), three parallel Claude calls run:

| Agent | Role | Prompt Focus |
|-------|------|-------------|
| **Think** | Deep insight | Pattern recognition, cross-domain connections |
| **Build** | Practical builder | What could be built/created from what's on screen |
| **Find** | Web researcher | Uses `webSearch()` for related content |

Results appear as color-coded floating panels:
- Think: indigo border
- Build: amber border
- Find: emerald border

A fourth **Synthesis** call merges all three into a "Golden Thread" insight.

### Observation → Widget Flow

```
1. MonkeyController.look()
2.   → callClaude(MONKEY_PROMPT, observationPrompt, includeScreenshot=true)
3.   → Claude returns { says, context, position, widget }
4.   → Expression set based on context
5.   → showBubble(says) with action buttons
6.   → handleObservation(result) checks for widget type
7.   → If widget: create draggable panel with embedded content
```

### Context Detection

`window.ContextDetector.getPromptModifier()` analyzes the screenshot to detect:
- Browsing (web pages)
- Coding (IDEs, terminals)
- Writing (documents)
- Reading (PDFs, articles)

Returns a modifier string appended to the observation prompt for context-aware responses.

---

## 8. Visual Effects (`effects.js`)

### Particle Canvas

- 50 particles with random positions
- Sine-wave drift (each particle has unique phase/speed)
- Breathing opacity: `0.3 + 0.2 * sin(t)`
- Connection lines between particles within 150px
- Mouse repulsion: particles pushed away within 120px radius
- Canvas at z-index 1 (behind everything)

### Corner Glows

4 fixed-position radial gradients:
- Top-left: indigo
- Top-right: violet
- Bottom-left: amber
- Bottom-right: cyan

Each has a `cornerBreathe` animation (opacity 0.3 → 0.7, staggered delays).

### Pull-Down Sweep

On glass activation:
1. 2px horizontal gradient bar (gold → indigo → gold)
2. Animates `top: 0` → `top: 100%` over 400ms
3. Fades out and self-removes

### Ink Text Animation

`Effects.inkText(element, text, delay)`:
- Wraps each character in a `<span>` with `charAppear` animation
- 30ms default stagger between characters
- Used for Claude's text responses in panels

---

## 9. Drawing System (`drawing.js`)

### Pen Tool

- **SVG-based**: Paths drawn into `<g id="drawings">` within glass surface SVG
- **Smoothing**: Catmull-Rom spline interpolation between raw mouse points
- **Variable width**: Stroke width varies with draw speed (slow = thicker, max 4px)
- **Point reduction**: If >100 points captured, takes every other point for performance

### Undo System

- Stack of up to 30 actions
- Action types: `add` (new path) and `remove` (deleted path)
- `Cmd+Z` triggers undo
- Stores cloned SVG elements for restoration

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `1` | Select tool |
| `2` | Sticky note tool |
| `3` | Circle tool |
| `4` | Arrow tool |
| `5` | Pen tool |
| `Cmd+Z` | Undo |
| `Delete` | Remove selected |

---

## 10. Side Panel

The right-edge panel displays cards generated by all modes:

```
#side-panel (280px wide, slides in/out)
  ├── .panel-header
  │   ├── Title (e.g., "Constellation", "Seance", "Wander")
  │   └── Close button (×)
  └── #panel-cards
      ├── .panel-card (observation 1)
      ├── .panel-card (observation 2)
      └── ...
```

Card types (distinguished by CSS class):
- `.panel-card.observation` — Standard Claude observation
- `.panel-card.think` — Think agent result (indigo border)
- `.panel-card.build` — Build agent result (amber border)
- `.panel-card.find` — Find agent result (emerald border)
- `.panel-card.synthesis` — Golden Thread synthesis
- `.panel-card.debate` — Seance debate exchange

---

## 11. Dependencies

### npm (package.json)

```json
{
  "@anthropic-ai/sdk": "^0.78.0",
  "dotenv": "^17.3.1",
  "electron": "^33.3.1"
}
```

### CDN (loaded in index.html)

| Library | Version | Purpose |
|---------|---------|---------|
| Three.js | 0.170.0 | 3D rendering (importmap → ES module) |
| Matter.js | 0.20.0 | 2D physics engine |
| Google Fonts | — | Caveat (handwriting), IBM Plex Mono (UI) |

### No filesystem dependencies outside `monkey/`

The project is fully self-contained. All imports are either npm packages, CDN URLs, or relative paths within `monkey/`.

---

## 12. Color Palette

| Element | Hex | Usage |
|---------|-----|-------|
| Warm amber | `#fbbf24` | User annotations, monkey highlights |
| Soft indigo | `#818cf8` | Claude observations, think mode |
| Violet | `#a78bfa` | Corner glow, seance presence |
| Cyan | `#22d3ee` | Corner glow, seance presence |
| Emerald | `#34d399` | Find mode, seance presence |
| Rose | `#f472b6` | Seance presence |
| Glass tint | `rgba(10,12,25,0.02)` | Barely-visible darkening |
| Cream bubble | `rgba(255,252,240,0.95)` | Thought bubble background |

---

## 13. Animation Timing

| Animation | Duration | Easing |
|-----------|----------|--------|
| Glass pull-down sweep | 400ms | `ease` |
| Thought bubble appear | 400ms | `cubic-bezier(0.25, 0.46, 0.45, 0.94)` |
| Constellation thread draw | 800ms | `ease-out` (stroke-dashoffset) |
| Seance orb breathing | 3000ms | `sin()` cycle |
| Wander bubble drift | continuous | Velocity + acceleration |
| Corner glow breathing | 4000ms | `ease-in-out`, staggered |
| Ink text character appear | 30ms/char | `ease-out` |
| Panel card fade-in | 300ms | `ease` |
| Bubble auto-dismiss | 20s total | Fade starts at 15s |
| Wander orb lifespan | ~50s | Auto-fade and remove |
