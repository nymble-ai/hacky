# CLAUDE.md — Havruta

> **Havruta** (חַבְרוּתָא) — Aramaic for "study partner." In the Talmudic tradition, learning happens not alone but in pairs, challenging and building on each other's thinking. That's what this product is.

## What We're Building

Havruta is a **transparent AI overlay that sits on top of the user's entire desktop** — like a sheet of glass laid over their desk. Behind the glass: their actual applications, untouched. On the glass: a shared whiteboard where the user and Claude think together about what's in front of them.

The user draws — circles, arrows, sticky notes — on the glass. Claude sees what the user sees (via screen capture + vision), interprets their annotations, and draws back — surfacing connections, contradictions, and insights that span across every visible application.

**Glass doesn't integrate with apps. It doesn't require plugins or permissions. It looks at the screen the way a study partner sitting behind you would — and thinks about what it sees.**

One-liner: *Every AI tool is a room you walk into. Havruta is a layer you pull down over your own world.*

---

## Hackathon Context

**Event:** Generative Interfaces × Claude hackathon
**Theme:** "The era of raw AI compute is over; the new bottleneck is human interaction."
**Judging:** Novelty (break convention), Feel (playful/intuitive), Integration (Claude drives interface logic, not just content)
**Time constraint:** ~48 hours

---

## The Core Loop

This is the interaction that must work end-to-end before anything else:

1. User has real apps open on their desktop
2. User activates Havruta overlay (hotkey)
3. User draws a circle around something on screen (e.g., a sentence in a doc)
4. System screenshots the region around the gesture, composites the user's annotation on top, sends to Claude vision
5. Claude interprets what the user marked and why
6. Claude returns a semantic annotation (referencing text content, not pixel coordinates)
7. System looks up the referenced text in the OCR coordinate registry and renders Claude's annotation at the correct screen position
8. The annotation fades in with a thinking indicator so it feels like collaboration, not a random pop-up

**Get this loop working first. Everything else is polish.**

---

## Two Interaction Modes

**Interact-through (default):** Glass is visible but click-through. Mouse events pass to apps underneath. User works normally. Existing annotations remain visible.

**Draw-on-glass (hotkey hold or toggle):** Mouse/pen events captured by the glass layer. User draws, annotates, places notes. Apps underneath don't receive input. Subtle visual shift (extra dimming, edge glow) signals which mode is active.

Switch must be instant (<50ms). This is a modifier, not a mode you "enter."

---

## How Claude Sees the Screen

### User → Claude (easy direction)
Flatten glass annotations + screen into one composite image. Claude's vision sees the user's yellow circle literally drawn on the words. Send the composite of just the region around the gesture (with ~200-300px context padding), not the full screen.

### Claude → Screen positioning (hard direction)
Claude must never guess pixel coordinates. Use **semantic text anchoring:**

1. Maintain an **OCR coordinate registry** — a structured map of all text on screen with exact positions
2. Claude outputs semantic references: `"Draw a connection from 'March 3 deadline' in the Google Docs window to 'design review pushed' in the Slack window"`
3. The rendering engine looks up those strings in the registry and draws at the correct pixel positions

**Fallback for non-text areas:** Overlay a numbered coordinate grid on the screenshot sent to Claude (invisible to the user). Claude references grid positions for areas without text anchors.

---

## Intelligence Cascade

Three tiers, running in parallel, not sequentially:

### Watcher (Haiku 4.5 — always on, ~200-500ms)
- Interprets user gestures in real-time
- Monitors screen changes via text diffs (NOT vision — text is fast and cheap)
- Answers: "Did something interesting just happen? Should I escalate?"
- Shows: tiny pulse near the relevant area (acknowledging it noticed)

### Analyst (Sonnet — triggered by Watcher, ~1-3s)
- Produces substantive insights: contradictions, connections, warnings
- Receives full World Model context + targeted screenshot when needed
- Shows: gentle breathing/shimmer animation while working → annotation fades in when done

### Thinker (Opus — rare, background, ~5-20s)
- Deep pattern recognition across entire visible workspace
- Triggered by Analyst when something needs complex reasoning
- Shows: small ambient indicator at screen edge ("Deep analysis...") → prominent annotation when done

**For the hackathon:** Wire the routing layer from the start with all three tiers defined. Run everything through Sonnet initially. Swap in Haiku (watcher) and Opus (thinker) once the core loop works — this should be a config change.

---

## The World Model

Local state representing everything on screen:

```
{
  windows: [{ id, title, app, bounds, content_hash, text_elements }],
  glass_annotations: [{ id, type, position, author, content }],
  dirty_regions: [],
  session_context: { user_intent, active_focus }
}
```

- **Most Claude calls send the World Model as text, not screenshots.** Text diffs are fast and cheap.
- **Vision calls only when:** user explicitly asks Claude to look, significant layout change, or periodic full-sync (~30-60s).
- **Incremental updates:** Divide screen into tile grid, hash each tile, only reprocess tiles that changed.

**For the hackathon:** Get the core loop working with full regional screenshots first. Add tile-based diffing once annotation rendering is solid.

---

## Visual Design

| Element | Treatment |
|---|---|
| User annotations | Warm amber/yellow, hand-drawn feel (imperfect circles, wobbly arrows) |
| Claude annotations | Cool indigo/violet, clean/precise lines, always labeled with "✦ Claude" |
| Glass active | Apps dim ~10-15%, faint dot grid on glass surface, subtle edge glow |
| Watcher pulse | Tiny expanding ring, like a raindrop on glass |
| Analyst working | Gentle breathing glow near area being analyzed |
| Thinker working | Small orbiting indicator at screen edge |
| Connections between apps | Dashed line, label at midpoint, animates drawing itself |

**Critical rule:** No Claude annotation ever appears without a thinking indicator first. Pulse → shimmer → annotation fades in. Without this, annotations feel like random noise instead of collaboration.

---

## Clutter Management

- Annotations near cursor become prominent; far annotations become transparent
- Old annotations ghost to ~15% opacity over time
- Dense regions (>3 overlapping) collapse into summary node, expand on hover
- When user is actively typing in an app, nearby annotations retreat to periphery
- User can dismiss any annotation by swiping/crossing it out

**For the hackathon:** Start with manual dismiss. Add proximity focus and opacity aging once the core loop works. Dense-region clustering is the last clutter feature to add.

---

## Hackathon Scope

### Core (must ship — in priority order)
1. ✅ Transparent overlay window with click-through + hotkey toggle
2. ✅ Drawing tools on glass: circle, arrow, sticky note
3. ✅ Screenshot capture of gesture region → send to Claude vision → get interpretation
4. ✅ OCR coordinate registry for text anchoring
5. ✅ Claude annotation rendering at correct screen positions
6. ✅ Thinking indicators (pulse → shimmer → fade-in)
7. ✅ One compelling demo scenario with real apps open underneath

### Build after core works
8. ✅ Incremental screen diffing (tile-based hashing, only reprocess dirty regions)
9. ✅ Three-tier intelligence cascade (start with single Sonnet, then wire up Haiku watcher + Opus thinker — build the routing architecture from the start even if only one model runs initially)
10. ✅ Smart clutter management / annotation lifecycle (proximity focus, opacity aging, dense-region clustering)
11. ✅ Session context / intent questions ("What should I focus on?")
12. ✅ Real-time assistance during active typing (passive observation → surface on pause)

**Architecture note:** Build with the three-tier cascade in mind from day one. The Watcher/Analyst/Thinker routing logic, the escalation decisions, and the per-tier thinking indicators should be in the code structure even if everything initially routes to a single model. Swapping in Haiku and Opus later should be a config change, not a rewrite.

### Deferred (post-hackathon)
- ❌ Retreat-during-flow behavior (annotations auto-retreat when user is typing nearby)
- ❌ Persistent sessions (save/restore glass state across restarts)

---

## Builder Rules

- **Ship the core loop first.** Overlay → draw → screenshot → Claude → render annotation. Nothing else matters until this works.
- **Don't gold-plate.** Rough circle detection + working Claude response > perfect gesture recognition + nothing rendering.
- **One file that works > ten files that don't.** Keep the codebase minimal.
- **Use Sonnet for everything initially.** But wire the Watcher/Analyst/Thinker routing from the start — model selection should be a config swap, not a rewrite.
- **Test with real apps behind the overlay.** The demo is only impressive with actual messy desktops, not simulated windows.
- **Design for the 90-second demo.** One killer moment: Claude draws a connection between content in two different apps that the user hadn't noticed. That's the win.

### Build Order (hour by hour)
1. **Hours 1-3:** Transparent overlay window with click-through and hotkey toggle. This is the foundation.
2. **Hours 3-5:** Drawing tools on the glass (circle, arrow, sticky note).
3. **Hours 5-8:** Screenshot capture → Claude vision API → interpretation response. Wire the Watcher/Analyst/Thinker routing layer even if all three point to Sonnet for now.
4. **Hours 8-12:** OCR coordinate registry + Claude annotation rendering at correct positions. This is the hardest part — budget extra time.
5. **Hours 12-16:** Thinking indicators. Visual design. Incremental screen diffing (tile hashing).
6. **Hours 16-20:** Swap in Haiku for watcher, Opus for thinker. Clutter management (proximity focus, opacity aging). Session context/intent questions.
7. **Hours 20-24:** Real-time typing assistance (passive observe → surface on pause). Polish demo flow.
8. **Hours 24+:** Rehearse demo. Edge cases. Second demo scenario. Final polish.

### Common Failure Modes to Watch
- **Overlay doesn't pass through clicks properly** — test this immediately on multiple apps
- **Claude outputs pixel coordinates instead of text references** — system prompt must explicitly say "reference content by text and window name, never by coordinates"
- **OCR misses text or returns wrong positions** — test on actual app screenshots early, not just clean mockups
- **Annotations appear in wrong locations** — the text lookup → pixel position pipeline needs robust fuzzy matching
- **Demo falls flat because apps behind glass are boring** — prepare a specific, relatable scenario (launch plan + competitor research + team chat + timeline)

---

## The Pitch

> "Every AI tool today is a room you walk into. You leave your work, enter the AI's world, describe your context, get an answer, carry it back. We built Havruta — a transparent thinking layer you pull down over your entire desktop. You draw on it. Claude draws with you. You circle a deadline in your doc and an arrow to a Slack message — Claude sees the contradiction and flags that your spreadsheet is wrong too. No integrations. No imports. No context switching. Just a sheet of glass where you and your study partner think together about what's already in front of you."

### The line judges remember
**"The user is always the one holding the pen."**

---

## Research Foundation (compressed)

These are the principles that directly inform Havruta's design:

- **Spatial cognition is the brain's most powerful system.** Chat interfaces are spatially hostile. Havruta is spatial by nature — annotations have locations, connections have geometry, thinking has a map.
- **Active construction > passive consumption.** The user draws, connects, arranges. Claude provides material. The artifact on the glass is co-constructed — neither made it alone. (Papert's constructionism)
- **The telephone operator pattern.** The best interface knows its user, handles ambiguity gracefully, and routes intelligently across contexts. Havruta is the operator who can see all your open applications at once.
- **The Talmud page.** Multiple voices from different perspectives, debating in a fixed spatial layout. Havruta's glass is the page; the user's annotations and Claude's responses are the voices.
- **Co-constructed artifacts.** From Hindu prasad to Kabbalistic meditation — the most meaningful outputs exist in the space between human and the other intelligence. The glass IS that space.