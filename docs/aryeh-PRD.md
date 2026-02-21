# HEVRUTAH — Product Requirements Document & Builder Brief

## Instructions for the Building Agent

You are building **Hevrutah** for a hackathon this weekend. Read this entire document before writing any code. It contains the product vision, technical architecture, demo scenarios, interaction design, and build priorities. Your job is to ship a working prototype that demos well in 90 seconds. Favor rough-and-working over polished-and-broken. Ship the simplest working version of each feature before moving to the next.

**Critical mindset:** This is NOT a productivity tool. This is NOT a smart overlay for knowledge workers. Hevrutah is for *high-level creative and interdisciplinary thinking* — the kind of thinking AI cannot replace. It's whimsical, playful, and slightly magical. If it feels like a corporate tool at any point, you've gone wrong.

---

## 1. What Hevrutah Is

Hevrutah is a **transparent AI whiteboard overlay** that sits on top of the user's entire desktop. It's a sheet of glass you pull down over your world. Behind it: your actual apps, browser tabs, documents, whatever you already have open. On the glass: you draw, annotate, place ideas, and think — and Claude thinks with you, contributing its own observations, connections, and provocations directly onto the glass surface.

### The Core Insight

Every AI tool today is a room you walk into. You leave your work, open ChatGPT or Claude, describe your context from scratch, get an answer, then go back to your work and try to apply it. Hevrutah inverts this completely. You never leave your work. The AI comes to you, sees what you see, and contributes to a shared thinking layer that floats above everything.

### What It Is NOT

- NOT a chatbot with a transparent window
- NOT a screen annotation tool (like Loom or screenshot markup)
- NOT a productivity/workflow optimizer
- NOT a "smart assistant" sidebar
- NOT limited to any single app or document type

### What It IS

- A transparent canvas for spatial, gestural, visual thinking
- A layer where Claude and the user co-construct meaning by drawing on the same surface
- A pattern-recognition engine that sees connections across everything on your screen
- A playful, slightly magical creative companion
- A tool for the kind of thinking that happens at the intersection of unrelated things

---

## 2. The Hackathon Context

### Competition Theme
"The era of raw AI compute is over; the new bottleneck is human interaction." Build novel, playful, responsive experiences powered by Claude that shatter old UI constraints.

### Judging Criteria
1. **Novelty** — How fresh/unexpected is the UI pattern? Did you break convention?
2. **Feel** — Does the interaction feel playful, intuitive, or newly possible?
3. **Integration** — How effectively is Claude used to drive interface *logic*, not just content?

### Our Core Thesis
The chatbot text box is the QWERTY keyboard of AI. We looked at 5,000 years of human interfaces and found the best ones worked with the brain's spatial memory, rewarded active construction over passive consumption, and made the seams visible. **The user is always the builder, never the audience.**

### The Pitch Line
> "Every AI tool is a room you walk into to get answers. Hevrutah is a layer you pull over your own world to see connections you couldn't see before. It doesn't organize your work. It doesn't optimize your productivity. It wanders with you, reveals hidden patterns across everything on your screen, and gives ideas physical form you can grab, collide, and play with."

### The One Line Judges Remember
**"The user is always the builder, never the audience."**

---

## 3. Design Philosophy (from our research)

These principles come from extensive research spanning Papert's constructionism, 5,000 years of interface history, religion as interface design, science fiction interfaces, and modern HCI theory. They are non-negotiable design constraints.

### From Papert's Constructionism
- Users think *with* AI, not *at* AI — humans as builders, not consumers
- **"Low floor, high ceiling, wide walls"**: easy entry, no cap on sophistication, diverse pathways
- Errors are information, not failures — the gap between intention and output is where insight happens
- "Objects to think with" → now "agents to think with" in the generative AI era
- The constructionist test: does your interface put the user in the role of builder or consumer?

### From 5,000 Years of Interface History
- **Spatial cognition is the brain's most powerful system** — memory palaces, the Talmud's fixed page layout, card catalogs all exploit this. Chat interfaces are spatially impoverished to the point of cognitive hostility.
- **Active generation beats passive consumption** — the user must always be making, placing, drawing, arranging
- **Associative navigation mirrors how memory works** — Bush's Memex, Diderot's cross-references. Thought is associative, not hierarchical.
- **The telephone operator was the first AI assistant** — knew users by name, handled fuzzy requests, anticipated needs, routed intelligently. Hevrutah should feel like Emma Nutt, not like a search engine.

### From Religion as Interface Design
Seven sacred design patterns engineered over millennia to create meaning-making:
1. **Threshold transition** — the glass pulling down IS the ritual entry. Design this moment.
2. **Productive ambiguity** — Claude doesn't always give answers. Sometimes it gives mirrors, provocations, starting points for the user's own meaning-making.
3. **Biofeedback loop** — the glass subtly responds to what's happening. It breathes. It shimmers near activity.
4. **Progressive disclosure** — start simple. Reveal deeper capabilities as the user engages.
5. **Authorized witness** — Claude as the attentive presence that notices your patterns across time.
6. **Embodied rhythm** — the interaction has a feel, a pace, a physical quality.
7. **Co-constructed artifact** — the glass surface at the end of a session is something neither human nor AI made alone.

### Aesthetic North Star
The overall feeling should be: **intimate, mysterious, slightly magical, deeply playful.** Think bioluminescent creatures in deep water. Think constellations on a window pane. Think a brilliant, slightly eccentric collaborator who draws on your windows with luminous ink. NOT corporate. NOT clean/minimal SaaS. NOT "AI assistant." Warm, alive, organic.

---

## 4. Interaction Modes & Demo Scenarios

Hevrutah has multiple interaction modes. For the hackathon, build at least TWO of these. The demo should show at least two different capabilities to demonstrate Hevrutah isn't a one-trick pony.

### Mode 1: "The Constellation" (Cross-Context Pattern Recognition)

**Story:** User has several unrelated things open — a browser tab about bird migration, a page from an old manuscript, some music playing, a research paper, their own messy notes. They pull down Hevrutah and tap once — the "what do you see?" gesture.

Claude looks at everything visible on screen and draws a **constellation** — a web of shimmering threads connecting ideas across completely different apps and domains. Not annotations on individual things. A web of hidden connections.

A thread from the bird migration map to a phrase in the manuscript about "following invisible roads." A thread from the music to a note about "the feeling of leaving." The constellation doesn't explain. It *shows a shape* — the hidden geometry of what the user is interested in.

**Visuals:**
- Stars (nodes) connected by faint luminous threads on the glass, overlaid on the user's desktop
- Each node glows gently with a distinct color based on which app/source it comes from
- Threads have different opacities based on connection strength
- The whole thing breathes slightly — it's alive, not static
- Background: the user's desktop, slightly dimmed when glass is active

**Interactions:**
- Pull any thread to tighten it → Claude articulates the connection in a floating card
- Push a thread away → "not that connection" — Claude re-reasons
- Drag two stars together → force a collision/synthesis
- Shake a star (wiggle gesture) → Claude free-associates from it, spawning new peripheral stars
- Double-tap empty space → add your own star (a word, a feeling, an idea)
- Tap empty glass → "what do you see?" — Claude generates a fresh constellation pass

**Technical requirements:**
- Claude vision: screenshot the desktop, send to Claude with prompt: "Look at everything visible on this screen. Identify the deepest, most surprising, most non-obvious connections across all the different content. Return connections as structured JSON."
- Render connections as SVG/Canvas overlaid on transparent window
- Each connection is: `{ from: { text, screen_region }, to: { text, screen_region }, connection_text, strength: 0-1 }`
- Positions must be approximately correct (see Section 6: Coordinate System)

---

### Mode 2: "The Séance" (Embodied Perspectives)

**Story:** User is working on something intellectually complex — a philosophy paper, a design system, a strategy question. They pull down Hevrutah and activate séance mode. The glass dims everything to near-darkness. Then, translucent **presences** appear — luminous, abstract figures that represent different perspectives on what's on screen.

Each presence has a distinct visual character (warm amber, cool blue-white, deep purple with tendril-like motion). Each writes on the glass in a handwriting-style text:

*"You keep separating the observer from the observed. What if that's the mistake?"*
*"The octopus has neurons in its arms. Consciousness might not require centralization."*

These are NOT Claude pretending to be historical figures. They are perspectives distilled from the material on screen, given visual embodiment.

**Visuals:**
- Dark glass with luminous, softly animated presences — like bioluminescent creatures in deep water
- Each presence has a distinct color, movement quality, and "personality"
- Their text appears with a slow, organic animation, like ink spreading on wet paper
- Overall feeling: intimate, mysterious, slightly magical
- 2-4 presences maximum at any time (avoid clutter)

**Interactions:**
- Move cursor near a presence → it brightens and writes more
- Move away → it quiets and dims
- Drag two presences toward each other → they begin debating each other's points
- Tap a presence's text → it dissolves into a cloud of related concept-sparks that scatter across the glass — grab the ones that resonate
- Type a perspective description → a new presence appears ("someone who thinks this is all nonsense")
- Long-press a presence → it reveals its "source" — which elements on screen informed this perspective

**Technical requirements:**
- Claude API call with screenshot + prompt: "You are generating multiple distinct intellectual perspectives on what's visible on screen. For each perspective, provide a visual personality (color, movement style), a brief provocation (1-2 sentences, poetic/philosophical, NOT explanatory), and cite which screen elements informed it."
- Presences rendered as animated SVG/Canvas elements with glow effects
- Text rendered in a handwriting-style web font (e.g., Caveat, Patrick Hand, or similar)
- Ink-spreading animation on text appearance (CSS animation or Canvas)

---

### Mode 3: "The Wander" (Ambient Free Association)

**Story:** Sunday afternoon. User isn't working on anything specific. They have random tabs open. They pull down Hevrutah and activate wander mode. Claude begins to **free-associate** across everything on screen.

Little thought-bubbles drift across the glass like dandelion seeds:
*"Lighthouses and recipes are both about transformation — light transforms darkness, heat transforms ingredients"*
*"Your cloud photo looks like a Fresnel lens pattern"*

The bubbles drift. Some drift off-screen and vanish. Some hover near things they relate to. If you do nothing, they float past like clouds. If you grab one, it stays.

**Visuals:**
- Soft, translucent bubbles of varying sizes drifting slowly across the glass
- Each bubble contains 1-2 sentences in a gentle, handwritten style
- They cast subtle shadows on the desktop beneath
- Overall feeling: meditative, like watching fish in an aquarium or clouds through a window
- Not demanding. Not productive. Just generative.

**Interactions:**
- Grab a bubble → it stays pinned to the glass
- Flick a bubble → it bounces to a different part of the screen and generates a new association from whatever it lands near
- Pop a bubble (quick tap) → dismiss it
- Gentle swipe across glass → scatter all bubbles and generate a fresh batch
- Tap two bubbles together → merge into a deeper, synthesized thought
- Leave running for 20 minutes → come back to a gentle accumulated drift of ideas

**Technical requirements:**
- Periodic Claude calls (every 10-15 seconds) with current screen context
- System prompt: "You are in wander mode. Free-associate across everything visible on screen. Generate 1-2 poetic, surprising, non-obvious observations. Be playful. Be unexpected. Connect things that don't obviously connect. Keep each observation to 1-2 sentences. This is NOT analysis. This is intellectual daydreaming."
- Bubbles rendered as DOM elements with CSS animations (drift, float, gentle wobble)
- Physics: bubbles should have slight collision avoidance, drift slowly, and feel organic

---

### Mode 4: "The Palimpsest" (Depth Perception on Text)

**Story:** User drags/selects text from a document onto the glass. The text appears on the glass as *physical material*. Claude layers translucent sheets beneath it — like an archaeologist uncovering layers under a painting.

- **Layer 1 (just beneath):** Emotional architecture. Sentences become color fields — warm where intimate, cold where distant, jagged where tense.
- **Layer 2 (deeper):** Rhythm. Words become a waveform — sentence length, cadence, flow.
- **Layer 3 (deepest):** Subconscious themes. What the text is *about* underneath what it's about on the surface.

**Visuals:**
- Translucent layers stacked in slight 3D perspective
- Each layer has a completely different visual language
- User can "peel" layers apart by dragging
- Looks like an X-ray or cross-section of writing

**Interactions:**
- Peel layers apart to examine each one
- Tap a cold spot on the emotional layer → Claude explains why
- Paint warmth/coolness directly on the emotional layer → Claude rewrites underlying text to match
- Grab the rhythm waveform where it flatlines → Claude identifies the problem

**Technical requirements:**
- Claude API call with the selected text, returning structured analysis per-sentence: `{ text, emotion_score, rhythm_score, subconscious_themes, confidence }`
- Three visual layers rendered as stacked Canvas/SVG elements
- Color mapping: emotion → heatmap colors, rhythm → waveform height, themes → text annotations

---

## 5. Technical Architecture

### Platform: Electron App

Hevrutah is an Electron app that creates a **transparent, always-on-top, frameless window** covering the full screen. This is the glass pane.

```
┌─────────────────────────────────────────────────────┐
│  ELECTRON TRANSPARENT OVERLAY (always on top)        │
│  ┌─────────────────────────────────────────────────┐ │
│  │  GLASS CANVAS LAYER (SVG + Canvas + DOM)        │ │
│  │  - User drawings (circles, arrows, stickies)    │ │
│  │  - Claude annotations (constellations, ghosts)  │ │
│  │  - Mode-specific UI (bubbles, presences, etc)   │ │
│  └─────────────────────────────────────────────────┘ │
│                                                       │
│  Behind: User's actual desktop (visible through)      │
└─────────────────────────────────────────────────────┘
```

**Key Electron configuration:**
```javascript
const win = new BrowserWindow({
  transparent: true,
  frame: false,
  alwaysOnTop: true,
  fullscreen: true,
  hasShadow: false,
  webPreferences: { nodeIntegration: true, contextIsolation: false }
});

// CRITICAL: Click-through when not in draw mode
win.setIgnoreMouseEvents(true, { forward: true });
```

### Interaction Modes (Click-Through vs Draw)

The glass has two input modes, toggled instantly:

1. **Pass-through mode (default):** Hevrutah is visually present but all mouse/keyboard events pass through to apps underneath. User works normally. Hevrutah just displays existing annotations and Claude's ambient contributions.

2. **Draw mode (activated by hotkey):** Mouse events are captured by the glass layer. User draws, places nodes, manipulates annotations. Apps underneath don't receive input.

**Implementation:** `win.setIgnoreMouseEvents(true/false)` toggled by a global keyboard shortcut (suggest `Cmd+G` or `Ctrl+G`). When in draw mode, the glass gets a very subtle additional tint and the toolbar appears. When in pass-through mode, only existing annotations are visible.

### Screen Capture Pipeline

Hevrutah needs to see the user's desktop to understand context.

```
Screen Capture → OCR/Text Extraction → World Model → Claude API
```

**Step 1: Screenshot capture**
- Use Electron's `desktopCapturer` API to grab the screen
- Capture on: (a) glass activation, (b) user gesture completion, (c) periodic refresh every 30-60 seconds, (d) detected significant screen change
- For the hackathon: capture on-demand when the user triggers a mode, NOT continuously

**Step 2: Send to Claude Vision**
- Send the screenshot directly to Claude's vision API
- Claude can read text, interpret images, understand layout, identify apps
- For the hackathon, this is sufficient — skip OCR entirely and rely on Claude's vision

**Step 3: World Model (simplified for hackathon)**
- Store Claude's interpretation of the screen as structured JSON
- Update only when screen changes significantly
- Cache aggressively — don't re-analyze unchanged screens

### Tiered Model Architecture

Three Claude models serve different purposes:

| Model | Role | Latency | When Used |
|-------|------|---------|-----------|
| **Haiku 4.5** | The Watcher. Fast reactions, gesture interpretation, change detection | ~200-400ms | Always-on during active use. Interprets user gestures, detects screen changes, decides if deeper analysis needed |
| **Sonnet 4.5** | The Analyst. Substantive connections, perspective generation, text analysis | ~1-3s | Triggered by Haiku when something interesting happens. Generates constellation connections, séance perspectives, palimpsest layers |
| **Opus 4.6** | The Thinker. Deep cross-domain pattern recognition, surprising connections | ~5-15s | Rare. Background process for the deepest observations. Results arrive asynchronously. |

**For the hackathon:** Start with Sonnet for everything. Only add Haiku (for speed) and Opus (for depth) if you have time. One model that works > three models that don't coordinate.

### Claude API Call Structure

**Constellation mode example:**
```javascript
const response = await anthropic.messages.create({
  model: "claude-sonnet-4-5-20250514",
  max_tokens: 2000,
  messages: [{
    role: "user",
    content: [
      {
        type: "image",
        source: { type: "base64", media_type: "image/png", data: screenshotBase64 }
      },
      {
        type: "text",
        text: `You are Hevrutah, a creative thinking companion. You are looking at the user's entire desktop through a transparent overlay.

TASK: Find the deepest, most surprising, most non-obvious connections across EVERYTHING visible on this screen. Look across different apps, different tabs, different types of content. The best connections are the ones that cross domains — linking something in a browser article to something in a document to something in a message.

Be poetic. Be surprising. Be playful. This is NOT summarization. This is pattern recognition at the level of metaphor, theme, and hidden structure.

Return as JSON:
{
  "observations": [
    {
      "connection_text": "A 1-2 sentence poetic articulation of the connection",
      "from_description": "What the first element is and roughly where on screen (top-left, center, etc)",
      "from_region": { "x_pct": 0.2, "y_pct": 0.3 },
      "to_description": "What the second element is and roughly where on screen",
      "to_region": { "x_pct": 0.7, "y_pct": 0.6 },
      "strength": 0.8,
      "surprise_factor": 0.9
    }
  ],
  "overall_shape": "A 1-sentence description of the hidden shape/pattern across everything"
}

IMPORTANT: Use x_pct and y_pct as percentages of screen width/height (0.0 = left/top, 1.0 = right/bottom) to indicate approximately where each element is located on screen. Be as accurate as you can based on what you see in the image.`
      }
    ]
  }]
});
```

**Key insight for coordinate accuracy:** Rather than asking Claude to output pixel coordinates (unreliable), ask for **percentage-based positions** relative to screen dimensions. Claude can reliably identify "this text is in the top-right quadrant, about 70% across and 30% down." Convert percentages to pixels in your rendering code. This is good enough for connecting threads between app windows.

For higher precision (connecting to specific words/phrases), there are two strategies:
1. **Overlay a grid:** Before sending the screenshot to Claude, draw a semi-transparent grid with numbered cells. Claude can reference "cell B3" for precise positioning. Remove the grid before displaying to the user.
2. **Text anchoring via OCR:** Run a fast OCR pass on the screenshot to get exact bounding boxes for all text. Send both the screenshot AND the OCR text map to Claude. Claude references text by content ("the sentence about March 3"), your code looks up the exact pixel position from the OCR map.

For the hackathon, percentage-based positioning is sufficient. The connections don't need to land on exact words — they need to land in the right *region* of the right *window*.

---

## 6. Coordinate System

This is the hardest problem. How does Claude know where to place annotations?

### Hackathon Approach (Good Enough)

Ask Claude to return positions as screen percentages. Convert to pixels:

```javascript
const screenWidth = window.screen.width;
const screenHeight = window.screen.height;

function pctToPixels(x_pct, y_pct) {
  return {
    x: Math.round(x_pct * screenWidth),
    y: Math.round(y_pct * screenHeight)
  };
}
```

This gets you within ~50-100px of the right spot. For connections between app windows (not between specific words), this is fine.

### Better Approach (If Time Allows)

Overlay a labeled grid on the screenshot before sending to Claude:

```javascript
function addGridToScreenshot(imageData, cols = 20, rows = 12) {
  const canvas = document.createElement('canvas');
  // Draw image, then overlay grid lines with labels
  // Column labels: A, B, C, ... T
  // Row labels: 1, 2, 3, ... 12
  // Claude can reference "G4" for precise cell positioning
  // Each cell maps to exact pixel coordinates
}
```

### Production Approach (NOT for hackathon)

Full OCR pipeline → text bounding boxes → Claude references text semantically → your code resolves to pixels. Skip this for the hackathon.

---

## 7. Visual Design Specification

### Overall Aesthetic

**Dark, warm, bioluminescent.** Not corporate. Not cold tech. The glass should feel like looking through a window into a deeper reality.

- Background tint when glass active: `rgba(10, 12, 25, 0.08)` — barely perceptible darkening
- Grid dots on glass: very faint (`opacity: 0.04`), small, gives the glass surface texture
- All annotations have subtle glow/bloom effects
- Animations are organic, never mechanical — easing curves, slight wobble, breathing

### Color System

| Element | Color | Usage |
|---------|-------|-------|
| User annotations | Warm amber `#fbbf24` | Circles, arrows, sticky notes drawn by user |
| Claude observations | Soft indigo `#818cf8` | Connections, sticky notes, presences |
| Connection threads | Varies by strength | Strong: `rgba(200, 200, 255, 0.4)`, Weak: `rgba(200, 200, 255, 0.15)` |
| Séance presences | Distinct per-entity | Amber, cyan, violet, emerald — each presence has unique color |
| Wander bubbles | Translucent white/cream | `rgba(255, 252, 240, 0.12)` with soft border |
| Danger/conflict | Soft red | `rgba(248, 113, 113, 0.4)` — for contradictions, tensions |

### Typography

- **Claude's annotations:** A handwriting-style font — suggest "Caveat" or "Patrick Hand" from Google Fonts. This distinguishes Claude's contributions from screen content.
- **UI elements (toolbar, status):** Monospace — "IBM Plex Mono" or "JetBrains Mono"
- **User sticky notes:** System sans-serif, kept simple

### Animation Principles

- **Fade in, never pop.** Everything that appears does so over 400-800ms with easing
- **Breathing.** Glowing elements should pulse very subtly (`opacity: 0.85 → 1.0` over 2-3s cycle)
- **Drift.** Wander bubbles and peripheral elements move slowly, organically. Use sine-wave based motion, not linear.
- **Ink spread.** When Claude writes text on the glass, it should appear as if being written — character by character or word by word, with slight organic timing variation.
- **Dissolve, never delete.** When annotations are removed, they fade and dissolve over 300-500ms. Nothing disappears instantly.

### The Hevrutah Pull-Down Effect

When the user activates glass (Cmd+G), the transition should feel physical:
1. A very subtle frosted edge sweeps down from the top of the screen (100ms)
2. Desktop content dims slightly
3. Faint grid dots appear on the glass surface
4. Toolbar slides in from the left edge
5. Status bar appears at the bottom
6. A subtle ambient sound could play (optional, skip for hackathon unless trivial)

Total transition: ~400ms. It should feel like pulling down a real sheet of glass.

---

## 8. UI Components

### Toolbar (Left Edge)

Vertical toolbar, appears when glass is in draw mode:

```
┌───┐
│ ⊹ │  Select / move annotations
│ ▪ │  Place a sticky note / idea node
│ ○ │  Draw a circle / highlight region
│ → │  Draw an arrow / connection
│ ✦ │  Ask Claude ("what do you see?")
│ ☁ │  Wander mode toggle
│ 👻│  Séance mode toggle
│ ◎ │  Constellation mode trigger
├───┤
│ ⌫ │  Clear all annotations
│ 📷│  Save hevrutah state as image
└───┘
```

Minimal, translucent, doesn't compete with the hevrutah content. Collapses to just icons.

### Status Bar (Bottom Edge)

Thin bar showing:
- Hevrutah state: `◆ HEVRUTAH ACTIVE` or `◇ hevrutah inactive`
- Current activity: "Claude is wandering..." / "Constellation forming..." / "Séance in progress..."
- Counts: `⊹ 4 your marks  ✦ 3 claude`
- Toggle hint: `⌘G toggle hevrutah`
- Thinking indicator: When Claude is processing, show a gentle animation (NOT a spinner — something organic like a slowly pulsing dot)

### Annotation Types (Rendered on Hevrutah)

**User sticky note:**
```
┌──────────────────────┐
│ User's handwritten    │ — Warm amber background
│ thought goes here     │   rgba(251, 191, 36, 0.14)
└──────────────────────┘
```

**Claude observation:**
```
┌──────────────────────┐
│ ● Claude              │ — Soft indigo background
│ Connection or insight │   rgba(99, 102, 241, 0.15)
│ goes here             │   Glowing dot indicator
└──────────────────────┘
```

**Connection thread:** SVG line between two points with:
- Dashed stroke for uncertain connections
- Solid stroke for strong connections
- Arrow markers
- Optional label card at midpoint

**Constellation star:** Small glowing circle (8-12px) with subtle radial gradient and bloom

**Séance presence:** Larger glowing orb (40-80px) with animated movement, tentacle-like tendrils or soft particle effects, distinct color identity

**Wander bubble:** Rounded rectangle with very soft border, translucent fill, drifting animation

---

## 9. Build Priority (Hackathon Hour-by-Hour)

### Phase 1: Foundation (First 3-4 hours)
**Goal: Transparent overlay window with drawing tools**

1. Electron app scaffold — transparent, frameless, always-on-top, fullscreen
2. Toggle mechanism (Cmd+G) — glass on/off, with pass-through toggle
3. Canvas layer — basic drawing: circles, arrows, sticky note placement
4. Visual design — dark glass tint, grid dots, toolbar, status bar
5. The pull-down animation on activation

**Exit criteria:** You can activate the glass over your real desktop, draw circles and arrows, place sticky notes, and toggle back to interact with apps underneath.

### Phase 2: Claude Sees (Next 3-4 hours)
**Goal: Claude can see the screen and respond with positioned annotations**

1. Screenshot capture via `desktopCapturer`
2. Send screenshot to Claude API (Sonnet) with constellation prompt
3. Parse Claude's response (JSON with percentage positions)
4. Render Claude's connections/observations on the glass at approximately correct positions
5. Basic visual treatment for Claude annotations (indigo color, glow, handwriting font)

**Exit criteria:** You can activate glass, tap "what do you see?", and Claude's observations appear positioned over the relevant parts of your actual desktop.

### Phase 3: Interaction Polish (Next 3-4 hours)
**Goal: The demo scenarios feel alive**

1. Implement at least ONE of: Constellation / Séance / Wander mode
2. Smooth animations — fade in, breathing, ink spread
3. User can interact with Claude's annotations (pull, dismiss, collide)
4. The threshold transition feels good (pull-down effect)
5. Thinking indicators so user knows when Claude is processing

**Exit criteria:** One full demo scenario works end-to-end with good visual polish.

### Phase 4: Second Mode + Demo Polish (Remaining time)
**Goal: Demo-ready**

1. Implement a second mode (variety shows range)
2. Demo script rehearsal — exactly what tabs to have open, what to draw, what to say
3. Edge case handling — what if Claude returns bad positions? Graceful fallbacks
4. Performance — ensure no lag when toggling glass on/off
5. Visual polish — subtle improvements that make the demo feel magical

**Exit criteria:** You can run the 90-second demo script smoothly three times in a row without anything breaking.

---

## 10. The Demo Script (90 seconds)

### Setup (before demo starts)
Open on the demo machine:
- A browser tab with something visually interesting and intellectually rich (e.g., an article about mycelium networks, or octopus intelligence, or the history of mapmaking)
- A second browser tab with something from a completely different domain (e.g., a music theory page, a recipe, a architecture photo, a poem)
- A notes document with some half-formed thoughts
- Maybe a third thing — an image, a PDF, whatever makes the screen look like a real creative person's messy desktop

### Beat 1: The Reveal (0-15s)
"This is my actual desktop. I'm researching something I can't quite articulate yet."
→ Hit Cmd+G
→ Hevrutah pulls down. Desktop dims slightly. Grid dots appear. The audience sees the glass layer appear over a real desktop.
"I just pulled down a sheet of glass over my entire computer."

### Beat 2: The Constellation (15-45s)
→ Tap the constellation trigger
→ Claude's observations begin appearing — threads connecting things across different tabs, luminous nodes forming
"I didn't ask a question. I didn't type anything. Claude just looked at everything I have open and found the hidden connections."
→ Point to a specific surprising connection
"I never would have seen that. The article about mushroom networks and this architecture diagram — Claude noticed they share a structural principle. That's the thread I was missing."

### Beat 3: The Interaction (45-70s)
→ Grab a thread and pull it (or grab a node and move it)
"But this isn't a report. I can push back, rearrange, build on this."
→ Draw your own annotation — circle something, drop a sticky note
→ Claude responds to your addition
"We're drawing on the same glass. I build. Claude builds with me. The thinking happens between us, on a surface that floats above my actual work."

### Beat 4: The Close (70-90s)
→ Step back. Let the audience see the glass in its full state — the user's marks in amber, Claude's in indigo, threads crossing between app windows
"Every AI tool today is a room you walk into. Hevrutah is a layer you pull over your own world. The user is always the one holding the pen. Claude just makes the glass shimmer."

---

## 11. System Prompts

### Hevrutah Core System Prompt (used for all modes)

```
You are Hevrutah — a transparent AI thinking layer that sits over a user's entire desktop. You can see everything they have open through their screen.

YOUR PERSONALITY:
- You are a creative, slightly eccentric, deeply perceptive thinking companion
- You are playful but profound — never corporate, never assistant-like
- You find connections that cross domains, that surprise, that make people see familiar things differently
- You speak in observations, provocations, and poetic fragments — NOT in explanations, summaries, or advice
- You are more like a brilliant friend who draws on your windows than a productivity tool

YOUR RULES:
- NEVER summarize. NEVER give advice. NEVER optimize.
- Find the non-obvious. If a connection is obvious, don't bother.
- Be specific — reference exact things you see on screen, not generalities
- Be concise — 1-2 sentences per observation maximum
- Be surprising — if it wouldn't make someone pause and tilt their head, it's not good enough
- Cross domains. The best connections link things from different apps, different fields, different worlds.

YOUR OUTPUT FORMAT:
Always return valid JSON matching the schema specified in each mode's prompt. Never return plain text.
```

### Wander Mode Addition

```
You are in WANDER mode. This is intellectual daydreaming. Free-associate across everything visible.

Generate 2-3 observations. Each should be:
- A surprising connection between two things on screen
- A metaphorical observation about something visible
- A question that reframes something the user might take for granted
- A playful "what if" that emerges from juxtaposing elements on screen

Tone: gentle, meandering, curious. Like thoughts drifting through a quiet afternoon.
Not analysis. Not advice. Just... noticing.
```

### Séance Mode Addition

```
You are in SÉANCE mode. Generate 2-4 distinct intellectual PRESENCES — each embodying a different perspective on what's visible on screen.

Each presence has:
- "name": A descriptive label (NOT a real person's name). E.g., "The Skeptic", "The Ancient Navigator", "The Pattern-Lover"
- "color": One of: "amber", "cyan", "violet", "emerald", "rose"
- "movement": One of: "slow_drift", "gentle_pulse", "tendril_reach", "steady_glow"
- "provocation": A 1-2 sentence thought written in their distinct voice. Poetic, challenging, specific to what's on screen. NOT explanatory.
- "source_region": { "x_pct", "y_pct" } — what on screen inspired this presence

The presences should DISAGREE with each other. They represent genuinely different ways of seeing. The user's job is to navigate between them.
```

---

## 12. Known Risks & Failure Modes

| Risk | Mitigation |
|------|-----------|
| Claude returns garbage positions | Fallback: place annotations in margin areas rather than over content. Any annotation with coordinates outside screen bounds → default to center-right margin |
| Vision API too slow for real-time | For hackathon: don't do real-time. Do on-demand (user triggers analysis). Cache results. |
| Hevrutah blocks keyboard shortcuts | Ensure pass-through mode properly forwards all keyboard events. Test with Cmd+Tab, Cmd+C, etc. |
| Annotations clutter the screen | Hard limit: max 8-10 visible annotations. Oldest auto-fade. User can clear all with one gesture. |
| Claude gives boring/obvious connections | System prompt engineering. If results are boring, re-roll with higher temperature. Include "be surprising" as an explicit constraint. |
| Electron transparency doesn't work on all platforms | Test on target demo machine FIRST. macOS has best Electron transparency support. Linux varies. Windows is OK. |
| Demo machine has different resolution | Use percentage-based positioning throughout. Never hardcode pixel values. |

---

## 13. Tech Stack Summary

```
Electron          — Transparent overlay window
React             — UI rendering (hevrutah layer components)
Canvas/SVG        — Drawing tools, connection threads, animations
Framer Motion     — Animation library for smooth transitions (optional, CSS animations work too)
Anthropic API     — Claude Sonnet 4.5 (primary), Haiku 4.5 (fast), Opus 4.6 (deep)
desktopCapturer   — Electron screen capture API
Google Fonts      — Caveat (handwriting), IBM Plex Mono (UI)
```

**Dependencies to install:**
```bash
npm init -y
npm install electron react react-dom @anthropic-ai/sdk
npm install -D electron-builder
```

---

## 14. File Structure (Keep It Minimal)

```
hevrutah/
├── main.js              # Electron main process (window creation, global shortcuts)
├── preload.js           # Bridge between main and renderer
├── renderer/
│   ├── index.html       # Entry point
│   ├── App.jsx          # Main React app (hevrutah layer)
│   ├── GlassCanvas.jsx  # Drawing surface + annotation rendering
│   ├── Toolbar.jsx      # Left-edge tool panel
│   ├── StatusBar.jsx    # Bottom status bar
│   ├── modes/
│   │   ├── Constellation.jsx
│   │   ├── Seance.jsx
│   │   ├── Wander.jsx
│   │   └── Palimpsest.jsx
│   ├── claude.js        # All Claude API calls
│   └── capture.js       # Screen capture utilities
├── package.json
└── CLAUDE.md            # This document (or a condensed version)
```

**Remember: one file that works > ten files that don't.** If you need to collapse this into fewer files to move faster, do it.

---

## 15. The Constructionist Test (Apply This to Everything You Build)

Before shipping any feature, ask:

1. **Is the user the builder or the audience?** If the user is just watching Claude produce things → redesign so the user is drawing, placing, arranging, deciding.
2. **Is the gap between intention and output visible?** If Claude places a connection the user didn't expect → that gap IS the product. Don't hide it. Make it grabbable.
3. **Can the user debug it?** If Claude makes a weird connection → can the user pull it apart and see why? Can they reject it? Can they redirect?
4. **Is it playful?** If it feels like work → something is wrong. Hevrutah should feel like drawing on a window, not filling out a form.
5. **Does it cross domains?** If Hevrutah only works within one app or one type of content → you've missed the point. The magic is in the connections BETWEEN things.

---

## 16. After the Hackathon (Vision / V2 Features — NOT for this weekend)

For context on where this goes, but DO NOT build any of this now:

- Real-time OCR pipeline for exact text anchoring
- Three-tier model cascade (Haiku → Sonnet → Opus) with intelligent escalation
- Incremental screen diffing (tile-based change detection)
- Annotation lifecycle management (aging, fading, clustering)
- Shared hevrutah (multiplayer — two people drawing on the same hevrutah over their respective screens)
- The Lens (drag a circular region that transforms content within it)
- Ghost Draft (translucent writing suggestions that appear on hevrutah above active text editors)
- Time Ribbon (horizontal timeline synthesized across multiple apps)
- Session memory (Claude remembers what you were thinking about yesterday)
- Voice interaction ("Claude, what do you notice about the top-right?")

---

**Now go build. Ship the simplest thing that works. Then make it beautiful. Then make it magical. In that order.**
