# CLAUDE.md — Hevrutah Hackathon Context

## Who We Are
Nymbly is a team at the "Generative Interfaces x Claude" hackathon. We've done extensive research spanning 5,000 years of human interface history to inform our build.

## Hackathon Theme
"The era of raw AI compute is over; the new bottleneck is human interaction." Build novel, playful, responsive experiences powered by Claude that shatter old UI constraints (sliders, menus, cards). What does the screen look like now that intelligence is instant?

## Judging Criteria
1. **Novelty** — How fresh/unexpected is the UI pattern? Did you break convention?
2. **Feel** — Does the interaction feel playful, intuitive, or newly possible?
3. **Integration** — How effectively is Claude used to drive interface *logic*, not just content?

## Our Core Thesis
The chatbot text box is the QWERTY keyboard of AI — the first primitive solution calcifying into permanent convention. We looked at 5,000 years of human interfaces and found the best ones worked with the brain's spatial memory, rewarded active construction over passive consumption, and made the seams visible. **The user is always the builder, never the audience.**

---

## What We're Building

**Hevrutah** is a transparent AI whiteboard overlay that sits on top of the user's entire desktop. It's a sheet of glass you pull down over your world. Behind it: your actual apps, browser tabs, documents. On the glass: you draw, annotate, place ideas, and think — and Claude thinks with you, contributing its own observations, connections, and provocations directly onto the glass surface.

**One-liner:** *Every AI tool is a room you walk into. Hevrutah is a layer you pull down over your own world.*

---

## Build Discipline

- **Ship the simplest working version first.** Get the core interaction loop working end-to-end before adding polish.
- **Don't gold-plate.** If it works, move to the next thing. We have limited hackathon hours.
- **Keep files minimal.** One file that works > ten files that don't.
- **Prefer Haiku for cheap/fast calls during development**, save Sonnet/Opus for the demo.
- **No premature abstraction.** Don't build a plugin system when you need one feature.

## Tech Stack
- **Electron** — Transparent overlay window
- **Vanilla JS** (in renderer/index.html) — UI rendering, drawing, annotations
- **SVG + Canvas + DOM** — Glass surface rendering
- **Anthropic API** — Claude Sonnet (primary), Haiku (fast), Opus (deep)
- **desktopCapturer** — Electron screen capture API
- **Google Fonts** — Caveat (handwriting), IBM Plex Mono (UI)

## Project Structure
```
hevrutah/
├── .claude/
│   ├── rules/
│   │   ├── hevrutah-prd.md         # Full product requirements document
│   │   ├── design-system.md        # NymbleAI design system rules
│   │   ├── ux-knowledge.md         # Deep UX/UI knowledge base
│   │   └── animation-reference.md  # Animation libraries & patterns
│   └── settings.local.json
├── renderer/
│   └── index.html                  # Main app (glass surface, tools, all modes)
├── .env                            # ANTHROPIC_API_KEY
├── .gitignore
├── CLAUDE.md                       # This file
├── main.js                         # Electron main process
├── preload.js                      # IPC bridge
└── package.json
```

## Key Architecture Decisions
- **Single HTML file** for the renderer — keeps it simple for hackathon speed
- **Percentage-based positioning** for Claude annotations (not pixel coords)
- **Click-through toggle** via `win.setIgnoreMouseEvents()` — Cmd+G toggles glass
- **Direct API calls** from renderer via `anthropic-dangerous-direct-browser-access` header

## The One Line Judges Remember
**"The user is always the builder, never the audience."**
