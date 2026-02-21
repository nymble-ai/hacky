# Havruta — Product Requirements Document

> **Havruta** (חַבְרוּתָא) — Aramaic for "study partner." In the Talmudic tradition, learning happens not alone but in pairs, challenging and building on each other's thinking.

**A transparent AI thinking layer over your entire desktop.**

*You draw. Claude draws with you. Neither of you leaves your tools.*

---

## The Problem

Knowledge workers switch between applications 1,300+ times per day. Their thinking is scattered across documents, browsers, messages, spreadsheets, and notes — with no connective tissue between them. The only system that holds the thread is the human brain, and it's overloaded.

Every AI tool today asks you to leave your work and enter its world. You copy text into ChatGPT. You switch to a separate AI app. You describe your context in a prompt box. This is the fundamental interaction failure: AI lives in a separate room from your actual work.

Havruta solves this by putting AI *on top of* your work rather than beside it.

---

## The Product

Havruta is a transparent overlay that sits on top of your entire desktop — like a sheet of glass laid over your desk. Behind the glass: your actual applications, exactly as they are. On the glass: a shared whiteboard where you and Claude think together about what's in front of you.

You can see everything behind the glass. You can draw on the glass — circles, arrows, sticky notes, freeform annotations. Claude can see what you see and what you draw, and it draws back — surfacing connections, contradictions, and insights that span across every application visible on your screen.

Havruta doesn't integrate with your apps. It doesn't require plugins, APIs, or permissions. It doesn't know about your apps. It simply *looks at your screen* the way a study partner sitting behind you would — and thinks about what it sees.

---

## Core Interaction Model

### Two Modes

**Interact-through mode (default).** The glass is present but passive. Your mouse clicks pass through to the applications underneath. Existing annotations from Claude remain visible on the glass, but you're working normally in your apps. The glass is like annotations on a museum display case — visible but not blocking the art.

**Draw-on-glass mode (activated by hotkey).** Your input is captured by the glass layer. You draw, annotate, place notes. Applications underneath don't receive input. A subtle visual shift (slight additional dimming, edge glow) makes it clear which mode you're in. Release the hotkey or toggle off to return to interact-through.

The switch between modes must be instant — under 50ms. This is not a mode you "enter." It's a modifier you hold, like holding Shift to capitalize.

### What the User Does on the Glass

- **Circle** anything on screen — a paragraph in a document, a Slack message, a cell in a spreadsheet, an image, a chart. The circle is freehand; it doesn't need to be precise.
- **Draw arrows** between things — connect an item in one application to an item in another. The arrow means "these are related" and Claude interprets the nature of the relationship.
- **Place sticky notes** — short text annotations anywhere on the glass. These are the user's own thoughts, pinned to a specific location in their visual workspace.
- **Scribble or underline** — freeform marks that indicate emphasis, concern, or attention without needing to be a specific shape.
- **Select a region and ask Claude** — draw a box or lasso around an area of the screen and ask a natural language question about it.

### What Claude Does on the Glass

Claude's annotations are visually distinct from the user's (different color family, different visual treatment, labeled as Claude's). Claude can:

- **Draw connections** between items the user hasn't connected — dotted lines between related content across different applications, with a brief label explaining the relationship.
- **Place insight notes** — observations, contradictions, warnings, or suggestions anchored to specific locations on screen.
- **Highlight or flag content** — subtle visual indicators on specific text or regions (e.g., a gentle underline beneath a factual claim Claude has low confidence in).
- **Respond to the user's annotations** — if the user circles something and writes "why?", Claude places an explanatory note nearby.

### What Claude Never Does

- Modify the actual content of any application. Havruta is read-only with respect to the apps underneath.
- Take action without the user's awareness. Every Claude annotation is visibly authored by Claude.
- Clutter the screen with unsolicited observations. Claude's ambient contributions are governed by the attention model described below.

---

## How Claude Sees the Screen

### The Flattened Image Approach

From Claude's perspective, the screen is a single flat image. When the user draws a circle on the glass, that circle is composited on top of the screen content — the result is an image where the user's yellow circle is literally drawn on the words. Claude receives this composite image and interprets it the same way a human would: "The user circled the sentence about market growth in what appears to be a Google Doc."

This is the core insight that makes the product tractable: **the glass metaphor isn't just a UI concept — it's the actual technical model.** Flatten the glass + the screen = one image that Claude's vision capability can interpret directly.

### Understanding the User's Annotations

When the user finishes a gesture (lifts pen or mouse), the system:

1. Captures a screenshot of the region around the gesture (with generous context padding)
2. Composites the user's annotation onto the screenshot
3. Sends the composite to Claude with the instruction: "The user just drew the yellow annotation. What did they mark, and what are they indicating?"
4. Claude returns a semantic interpretation: "User circled the $4.2B market size claim in the Google Doc and drew an arrow to the Acme article headline about the competitor's $80M raise."

The user's intent is almost always clear from the visual context. A circle around text means "this." An arrow from A to B means "these are connected." A question mark means "I'm unsure about this." Claude interprets these the same way any human collaborator would.

### Placing Claude's Annotations Accurately

This is the harder direction. Claude needs to place annotations at precise screen locations — circling specific words, drawing arrows that start and end at the right places. Vision models cannot reliably output exact pixel coordinates from raw images.

**The solution is a coordinate registry with semantic anchoring.**

The system maintains a structured map of everything on screen — what text appears where, what windows exist, where UI elements are located. This map is built through OCR (optical character recognition) and updated incrementally as the screen changes.

When Claude wants to annotate something, it doesn't output pixel coordinates. It outputs semantic references:

> "Draw a connection from 'Design complete by March 3' in the Google Docs window to 'Design review pushed to next week' in the Slack window."

The rendering engine looks up these text strings in the coordinate registry, finds their exact pixel locations, and draws the annotation at the correct position.

For positions where there's no text to anchor to (blank areas, images, charts), a subtle coordinate grid overlay — visible only to Claude in its vision input, not to the user — provides spatial reference points Claude can use to estimate positions.

This division of labor plays to each system's strengths: Claude does the thinking (what to annotate and why), the local system does the pixel math (where exactly to draw it).

---

## The World Model

Havruta maintains an internal representation of the current screen state called the World Model. This is the single source of truth for what's on screen.

```
World Model:
  - List of detected windows (title, application, bounding box, content)
  - Text map per window (every text element with position and content)
  - Current glass annotations (user and Claude, with positions and content)
  - Change history (what changed recently and when)
  - Session context (what the user is working on, established goals)
```

The World Model is what gets sent to Claude — not a raw screenshot every time. Most interactions are text-based (fast and cheap): "The user added a circle around 'March 3 deadline.' In the Slack window, a new message appeared: 'Jake R: 2 weeks minimum.'" Claude reasons about the text representation and outputs text-based annotation instructions.

Full vision calls (sending actual screenshots) happen only when:
- The user explicitly asks Claude to look at something
- A significant visual change occurs that text alone can't capture (new window, major layout shift)
- Periodic full-sync to recalibrate the World Model (every 30-60 seconds)

This means the vast majority of Claude interactions are text-only, which are faster and cheaper than vision calls.

---

## Incremental Processing

Havruta must never reprocess the entire screen when only a small part changed. The system uses region-based change detection:

**Screen is divided into a grid of tiles.** Each tile is hashed. On a regular interval (every 500ms), tiles are re-hashed. Only tiles whose hash changed are flagged as dirty.

**Only dirty regions are recaptured and re-OCR'd.** If the user scrolled in Slack but everything else stayed the same, only the Slack region is reprocessed. The rest of the World Model remains unchanged.

**User annotations trigger localized processing.** When the user draws on the glass, only the bounding box of their gesture (plus context padding) is captured and sent to Claude. A circle in the upper-left corner doesn't cause the lower-right corner to be reprocessed.

---

## The Intelligence Cascade

Havruta uses a tiered model architecture where different levels of AI capability are deployed based on what's needed. This isn't just a cost optimization — it fundamentally shapes the user experience by providing different response speeds for different types of thinking.

**Implementation approach:** Build the Watcher/Analyst/Thinker routing layer from day one, even if all three initially point to the same model. The escalation logic, the per-tier thinking indicators, and the parallel execution infrastructure should exist in the architecture from the start. Swapping in faster or more capable models per tier should be a configuration change, not a rewrite.

### Tier 1: The Watcher (fast model, always on)

**Response time:** 200-500ms
**Runs:** Continuously, on every meaningful change
**Purpose:** Peripheral awareness and gesture interpretation

The watcher monitors screen changes and interprets user gestures in real-time. It answers: "What just happened, and does it matter?" It handles:

- Interpreting what the user just circled or drew
- Quick acknowledgments ("I see you marked this")
- Detecting whether a change is significant enough to warrant deeper analysis
- Deciding whether to escalate to a higher tier

The watcher is the user's sense that "Claude is paying attention." It's fast, cheap, and always present.

### Tier 2: The Analyst (mid-tier model, triggered)

**Response time:** 1-3 seconds
**Runs:** When the watcher identifies something worth analyzing
**Purpose:** Substantive cross-context reasoning

The analyst produces the actual insights — connecting content across windows, identifying contradictions, generating useful observations. It receives the full context: the World Model, the user's recent annotations, and (when needed) a targeted screenshot.

The analyst fires perhaps every 15-30 seconds during active use. Its results are the annotations that appear on the glass.

### Tier 3: The Thinker (most capable model, rare)

**Response time:** 5-20 seconds
**Runs:** When the analyst identifies something requiring deep reasoning
**Purpose:** Pattern recognition, synthesis, strategic-level insights

The thinker handles the most cognitively demanding tasks: recognizing patterns across the user's entire work context, synthesizing multiple complex documents, identifying systemic issues that aren't visible from any single piece of content.

Results from the thinker arrive asynchronously and are presented with distinct visual treatment — they're clearly marked as "deep analysis" rather than quick observations.

### Parallel Execution

The tiers are not sequential gates. The watcher runs continuously. It can trigger the analyst AND the thinker simultaneously if appropriate. The analyst might return a quick insight in 2 seconds while the thinker continues working on a deeper analysis that arrives 15 seconds later.

### Visibility to the User

The user always knows what's happening:

- **Watcher acknowledged something:** A tiny pulse or subtle indicator near the relevant area — barely noticeable, just enough to convey "I saw that."
- **Analyst is working:** A gentle breathing/shimmer animation near the area being analyzed, with a brief label: "Examining..." This appears for 1-3 seconds before the annotation materializes.
- **Analyst result arrives:** The annotation fades in smoothly with a brief glow, then settles.
- **Thinker is working:** A small ambient indicator at the edge of the glass: "Deep analysis in progress..." — unobtrusive but informing.
- **Thinker result arrives:** A more prominent annotation with distinct visual treatment, clearly marked as a deeper insight.

No annotation ever appears without the user understanding where it came from and why. This is critical — without visible thinking indicators, annotations feel like random noise. With them, they feel like a collaborator's contributions.

---

## Clutter Management

The glass will become unusable if every observation Claude has ever made remains visible at full opacity. Havruta needs an intelligent annotation lifecycle.

### Annotation Properties

Every annotation (both user and Claude) has:
- **Importance** (0-1): How significant is this observation?
- **Relevance decay**: How quickly does it become less relevant?
- **Spatial zone**: Where on screen is it?
- **Age**: When was it created?
- **Status**: Active, fading, ghosted, resolved, or dismissed

### Lifecycle Rules

1. **New annotations** fade in with a brief glow, then settle to resting opacity.
2. **Annotations near the cursor** become more prominent. Annotations far from the cursor become more transparent. Focus follows attention.
3. **Old annotations** gradually ghost — reducing to 15-20% opacity over time. They're still there if you look for them, but they don't compete for attention.
4. **Resolved annotations** dissolve away. If the underlying content changes to address Claude's observation (the user fixes the contradicted number, updates the date), the annotation recognizes this and fades out.
5. **Dismissed annotations** disappear immediately when the user crosses them out or swipes them away.
6. **Dense regions are clustered.** If more than 3 annotations overlap in a small area, they collapse into a summary node: "3 observations about this section" that expands on hover.

### Retreat During Flow

When the user is actively typing in an application (detected via rapid screen changes in a text-input area), all Claude annotations near that window retreat to the periphery — reducing opacity, shifting toward the margins. The system protects creative flow. When the user pauses for more than 3 seconds, annotations gently return.

---

## Session Context and Intent

At the start of a session — or when the user's activity seems to shift — Claude can ask a brief, unobtrusive question to establish intent:

> "It looks like you're working across a launch plan, competitor research, and team messages. Want me to focus on timeline consistency, competitive positioning, or just watch for anything interesting?"

This serves three purposes:
1. **Focuses Claude's attention**, dramatically reducing noise
2. **Establishes collaboration**, making the user feel like they're directing a partner
3. **Creates permission**, so Claude's subsequent annotations feel invited rather than intrusive

The intent question appears as a small, dismissable prompt at the edge of the glass — not a modal, not a blocking dialog. The user can answer, ignore it, or dismiss it. If ignored, Claude defaults to "watch for anything interesting" mode.

The user can update intent at any time by writing a sticky note addressed to Claude: "Focus on the budget numbers" or "Stop watching the Slack window."

---

## Real-Time Assistance During Active Work

When the user is actively working (typing a document, building a spreadsheet, composing a message), Havruta shifts to a different mode:

### Passive Observation (default during active work)

Claude watches via text diffs — no vision calls, no full analysis. It accumulates observations silently. These observations are held in a queue, not displayed.

When the user pauses for more than 3 seconds, Claude surfaces the single most useful observation from the queue. It appears as a ghost annotation at the margin — barely visible, available if the user glances at it, invisible if they don't.

### Active Consultation (user-initiated)

The user pulls down the glass (switches to draw mode) and actively asks Claude to review what they've been working on. Now Claude does a full analysis with vision, providing substantive feedback.

### The Principle

**Never interrupt flow. Always be ready when asked.** The metaphor is a co-author sitting across the table who's reading along silently and only speaks when you look up.

---

## Visual Design Language

### The Glass Itself

When activated, the glass creates a subtle visual shift:
- Applications underneath dim slightly (10-15% opacity reduction) — enough to signal the glass is present, not enough to impair reading
- A barely-visible dot grid appears on the glass surface — providing spatial reference and reinforcing the "drawing surface" metaphor
- The edges of the glass have a faint border glow in the system accent color

### User Annotations

- **Color family:** Warm (amber/yellow)
- **Style:** Hand-drawn feel — slightly imperfect circles, slightly wobbly arrows. This reinforces that these are human marks, not machine-generated.
- **Opacity:** Full opacity when new, natural aging over time
- **Labels:** None unless the user writes text (sticky notes)

### Claude Annotations

- **Color family:** Cool (indigo/violet)
- **Style:** Clean and precise — smooth lines, even curves. Visually distinct from the user's hand-drawn marks.
- **Opacity:** Fade in gradually, never appear at full opacity instantly
- **Labels:** Always accompanied by a brief text explanation. Never an unexplained mark.
- **Attribution:** A small "✦" glyph or "Claude" label accompanies each annotation, making authorship unambiguous.

### Thinking Indicators

- **Watcher pulse:** A tiny ring that expands and fades from a point — like a raindrop on the glass.
- **Analyst working:** A gentle breathing glow in the area being analyzed — slowly pulsing at a calm rhythm.
- **Thinker working:** A small orbiting indicator at the screen edge — conveying "something is being worked on in the background."

### Connections Between Windows

When Claude draws a line connecting content in two different applications, the line should:
- Be visually distinct from the user's arrows (dashed vs. solid, different color)
- Have a brief label at the midpoint explaining the connection
- Animate in smoothly (the line "draws itself" from one end to the other)
- Subtly pulse when first created, then settle to resting state

---

## Information Hierarchy

Not all of Claude's observations are equally important. The visual treatment should communicate priority:

### Critical (contradictions, errors, risks)
- Brighter, more saturated color
- Slightly larger text
- Persists longer before fading
- May include a subtle warning indicator

### Useful (connections, context, suggestions)
- Standard color and size
- Normal fade timeline
- The majority of Claude's output

### Ambient (patterns, background observations, gentle nudges)
- Lower opacity
- Smaller text
- Fades quickly unless the user engages with it
- Appears at the periphery rather than near the content

---

## Hackathon Scope

### Core (must ship — in priority order)

1. **Transparent overlay window** that sits on top of the desktop with proper click-through behavior and a hotkey toggle for draw/interact modes.
2. **Drawing tools** on the glass: circle, arrow, sticky note, freeform.
3. **Screenshot capture** of the area around user gestures, composited with the annotation, sent to Claude's vision for interpretation.
4. **Claude response rendering** with text-anchored positioning — Claude's annotations placed at the right screen locations using an OCR-based coordinate registry.
5. **Visible thinking indicators** so Claude's contributions feel like collaboration, not random pop-ups.
6. **Three-tier intelligence cascade routing layer** — Watcher/Analyst/Thinker architecture built from day one, initially all routing to a single model, with Haiku and Opus swapped in once the core loop works.
7. **One compelling demo scenario** with real applications open underneath — showing the full loop of: user annotates → Claude interprets → Claude responds with cross-application insight → user engages with Claude's response.

### Build after core works

8. **Incremental screen diffing** — tile-based hashing, only reprocess dirty regions.
9. **Swap in tiered models** — Haiku for Watcher, Sonnet for Analyst, Opus for Thinker.
10. **Smart clutter management** — proximity-based focus, opacity aging, dense-region clustering.
11. **Session context / intent questions** — "What should I focus on?" prompt at session start.
12. **Real-time assistance during active typing** — passive observation, surface single most useful insight on pause.

### Deferred (post-hackathon)

- Retreat-during-flow behavior (annotations auto-retreat when user is typing nearby)
- Persistent sessions (save and restore glass state across restarts)

### The Demo Script

1. **Open real applications** — a document, a browser tab with research, a messaging app, a spreadsheet. Actual work, actual mess.
2. **Activate Havruta.** The overlay descends. Everything dims slightly. The glass is present.
3. **Circle something in the document.** Claude acknowledges — a small pulse appears. Then a note materializes: Claude interpreted what you circled and adds context.
4. **Draw an arrow to something in another app.** Claude sees the connection and responds — maybe confirming the link, maybe noting a contradiction between the two items.
5. **Claude contributes unprompted** — drawing a connection the user hadn't made, between content in two different windows. A thinking indicator appears first, then the annotation fades in.
6. **The user engages with Claude's annotation** — perhaps crossing one out (disagreeing), expanding another (wanting more detail). The glass is now a visible map of collaborative thinking that spans the entire desktop.
7. **Zoom out moment.** "This thinking map doesn't exist in any single application. It exists in the space between all of them. That's where real thinking happens."

---

## The Pitch

> "Every AI tool today is a room you walk into. You leave your work, enter the AI's world, describe your context, get an answer, and carry it back. We built Havruta — a transparent thinking layer you pull down over your entire desktop. You don't leave your tools. You don't import anything. You just pull down the glass and start thinking — drawing circles, connecting ideas across apps, asking questions about what's in front of you. And Claude is on the glass with you, seeing what you see, finding connections you missed, and surfacing contradictions you didn't notice. The user is always the one holding the pen. Claude is the study partner who happens to be able to read six documents at once."

---

## Why This Wins

**Novelty.** No product has built a transparent AI overlay that works across the entire desktop without integrating with any application. This is a new interaction category, not an improvement on an existing one.

**Feel.** The moment Claude draws a connection between content in two different applications — a moment that every knowledge worker has had to do manually in their head, every day, for their entire career — is visceral. It feels like the computer finally understands how you actually work.

**Integration.** Claude doesn't just generate text behind a pretty interface. It *sees your screen*, *interprets your gestures*, *reasons across your applications*, and *places its thinking at the right locations*. The intelligence is the interface.

**The Papert connection.** "Every AI interface today forces you to describe your thinking in a text box. Havruta lets you draw your thinking directly. The circle IS the prompt. The arrow IS the query. You think by marking, connecting, and arranging — and Claude thinks back by doing the same. The user is always the builder. The glass is just the surface where construction happens."