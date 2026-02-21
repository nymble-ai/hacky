# CLAUDE.md — Nymbly Hackathon Context

## Who We Are
Nymbly is a team at the "Generative Interfaces × Claude" hackathon. We've done extensive research spanning 5,000 years of human interface history to inform our build.

## Hackathon Theme
"The era of raw AI compute is over; the new bottleneck is human interaction." Build novel, playful, responsive experiences powered by Claude that shatter old UI constraints (sliders, menus, cards). What does the screen look like now that intelligence is instant?

## Judging Criteria
1. **Novelty** — How fresh/unexpected is the UI pattern? Did you break convention?
2. **Feel** — Does the interaction feel playful, intuitive, or newly possible?
3. **Integration** — How effectively is Claude used to drive interface *logic*, not just content?

## Our Core Thesis
The chatbot text box is the QWERTY keyboard of AI — the first primitive solution calcifying into permanent convention. We looked at 5,000 years of human interfaces and found the best ones worked with the brain's spatial memory, rewarded active construction over passive consumption, and made the seams visible. **The user is always the builder, never the audience.**

---

## Key Presentation Insights (from hackathon kickoff)

### Mental Model Shift
"When you build with Claude, you're not configuring a chatbot. You're writing the rules of an agent's world — what it sees, what it can touch, and when it stops to ask."

| Old Mental Model | New Mental Model |
|---|---|
| Pixel-perfect layouts | Constraint surfaces |
| User → click → response | Agent → act → observe → loop |
| Design the screen | Design the decision space |
| Ship once, done | Eval, iterate, eval again |

### The 3 Primitives of Agent Interfaces
1. **Constraints** — What can the agent do? (Tool permissions & scopes, file system boundaries, bash execution limits, network egress controls)
2. **Context** — What does the agent know? (CLAUDE.md as living spec, memory injection patterns, codebase indexing strategy, session vs. project state)
3. **Interaction Loops** — How does the agent learn? (Checkpoints & confirmations, error recovery surfaces, feedback collection hooks, human-in-the-loop triggers)

### What They're Actually Seeing from Builders
1. **Content front-loading** — Stream cards, data, diagrams, and inputs before asking. Make Claude feel like a briefing, not a chat.
2. **Lazy instructions** — Vague prompts cause expensive rework loops. The #1 failure mode is under-specified tasks. Good agents need good briefs.
3. **Checkpoint anxiety** — Users interrupt prematurely when they don't trust what the agent is doing. Transparency builds autonomy for adoption.
4. **In-session feedback signals** — The most valuable signal is when users flag lazy, wrong, or overengineered output mid-session. Build a mechanism for this — it compounds fast.

---

## Builder Discipline — READ THIS FIRST

### TL;DR from the Hackathon Keynote
> **Constraints, context, loops — that's the whole design space.**
> **CLAUDE.md is your most leveraged file.**
> **Users want transparency more than they want autonomy.**
> **Multi-agent is coming fast — design for it now.**

**Don't over-engineer. Don't wait for the perfect architecture. Ship, eval, iterate. The agent interface is always in beta.**

### What Claude (the coding assistant) should do:
- **Ship the simplest working version first.** Get the core interaction loop working end-to-end before adding polish. A rough demo that works beats a beautiful UI that doesn't.
- **Don't gold-plate.** If it works, move to the next thing. We have limited hackathon hours.
- **Keep files minimal.** Don't scaffold massive project structures. One file that works > ten files that don't.
- **Prefer Haiku for cheap/fast calls during development**, save Sonnet/Opus for the demo.
- **No premature abstraction.** Don't build a plugin system when you need one feature.

### Builder Playbook (from hackathon kickoff — do ALL of these):
1. **Write your CLAUDE.md today** ✅ (this file)
2. **Define tool permission tiers** — What can each agent/subagent do? What's off-limits?
3. **Set up session logging** — You need to see what happened when things break
4. **Build a session feedback mechanism** — Let users flag lazy, wrong, or overengineered output mid-session. This compounds fast.
5. **Create your first eval rubric** — How do you know if the output is good? Define it before you build.
6. **Add checkpoints before destructive ops** — Users interrupt prematurely when they don't trust what the agent is doing. Transparency builds autonomy.
7. **Test with adversarial prompts** — Try to break it. Weird inputs, edge cases, nonsense.
8. **Measure laziness + hallucination rate** — Track when Claude gives vague/generic responses or makes things up. This is your quality signal.
9. **Document your agent's failure modes** — Build a failure catalogue. Know what breaks and why. Present this honestly — judges respect it.
10. **Ship a swarm prototype, even a toy one** — If using multi-agent, get something working even if it's ugly. A toy swarm > a perfect single agent.

### Common Failure Patterns to Watch For:
- **Content front-loading failure**: Claude dumps a wall of text instead of streaming cards, data, diagrams, and inputs before asking. Make it feel like a briefing, not a lecture.
- **Lazy instructions → expensive rework loops**: Vague system prompts cause the #1 failure mode — under-specified tasks that need multiple retries. Good agents need good briefs.
- **Checkpoint anxiety**: Users interrupt prematurely when they can't see what the agent is doing. Build transparency into every step.
- **Overengineered output**: Claude tries to be comprehensive when it should be sharp and focused. Constrain it.

### Designing for Swarms (if using multi-agent):
- Orchestrator coordinates subagents (Search, Code, Test, Review)
- Context isolation: subagents must NOT share state implicitly
- Result aggregation: orchestrator must reconcile conflicting outputs
- Failure propagation: one subagent crash can't kill the whole swarm
- Observability: you must see what every agent did, in order

---

## Available Tools & Resources
- **Claude API** — Opus, Sonnet, Haiku (balance capability vs speed)
- **Redis** — High-speed state caching, session state, vector search for RAG
- **CopilotKit** — Framework for agentic app integration
- **Tavus** — Human-like video generation / "instinctive computing" inspiration
- **Anthropic Credits** — Free credits provided at check-in

---

## Our Research Foundation

### From Papert's Constructionism
- Users should think *with* AI, not *at* AI — humans as builders, not consumers
- The blank text box is simultaneously the lowest and highest floor (anyone can type, nobody knows what to type)
- **"Low floor, high ceiling, wide walls"**: easy entry, no cap on sophistication, diverse pathways
- Errors are information, not failures — debugging is metacognitive and powerful
- "Objects to think with" → now "agents to think with" in the generative AI era
- The constructionist test: does your interface put the user in the role of builder or consumer?

### From 5,000 Years of Interface History
- **Spatial cognition is the brain's most powerful system** — memory palaces, the Talmud's fixed page layout, card catalogs all exploit this. Chat interfaces are spatially impoverished.
- **Active generation beats passive consumption** — marginalia, Memex annotation, oracle bone question formulation all required user construction
- **Physical form communicates before content** — cuneiform tablet shapes signaled doc type; blank text boxes offer zero affordance cues
- **Associative navigation mirrors how memory works** — Bush's Memex, Diderot's cross-references, the Talmud across centuries
- **Structured prompting improves input AND output** — oracle bones required standardized 4-part schemas
- **The telephone operator was the first AI assistant** — knew users by name, handled fuzzy requests, anticipated needs, routed intelligently

### From Religion as Interface Design
Seven sacred design patterns that work because they engineer meaning-making:
1. **Threshold transition** — design the entry, not just the interaction (wudu, Sign of the Cross, Delphic Sacred Way)
2. **Productive ambiguity** — the oracle gives mirrors, not answers; user's interpretive labor IS the product
3. **Biofeedback loop** — externalize the invisible (Scientology E-Meter, Mormon "burning in the bosom")
4. **Progressive disclosure** — gate access to create aspiration, protect from overwhelm, validate achievement
5. **Authorized witness** — scribe/auditor/roshi validates, interprets, records (AI as practice log)
6. **Embodied rhythm** — temporal structure + bodily engagement (Islamic salat, Sufi dhikr, rosary beads)
7. **Co-constructed artifact** — neither human nor AI made it alone (Hindu prasad, Kabbalistic Tree of Life)

### From Science Fiction Interfaces
- Star Trek computer → Alexa (Bezos's explicit model)
- Minority Report gestures → built from real MIT Media Lab tech by John Underkoffler
- Her → invisible interface, "let's solve this together" (set in 2025; Barrett: "the interface should be nothing")
- Diamond Age Primer → constructionist AI tutor; technology alone insufficient without human warmth
- Bush's Memex → associative trails, thinking *with* not *for*

---

## Our Leading Hackathon Ideas (Ranked by Buildability)

### 1. The Oracle Table (TOP PICK — most buildable, highest novelty)
A ritual interface where you place a question on a dark canvas. Claude responds with a **constellation of provocations** — fragments, metaphors, contradictions — as luminous floating objects. You pull some closer, push others away, collide two to synthesize. Only when YOU arrange meaning do coherent insights crystallize.

**Key patterns used:** Threshold transition (10s entry ritual), productive ambiguity, structured prompting (decompose question into known/unknown/feared), co-constructed artifact.

**Tech:** React + Framer Motion, Claude API with fragment-generating system prompts, different temperature/persona per fragment, spatial state fed back as context for synthesis.

**Demo moment:** Someone asks "Should I leave my job?" → 8 floating fragments appear → they push away safe ones, pull in uncomfortable ones, collide two → a synthesis crystallizes that says something they hadn't articulated. Their face changes.

### 2. The Talmud Engine
Claude responds to any query as a **spatial document** — primary response in center, skeptic's commentary in inner margin, historical/contextual connections in outer margin, user's prior thinking up top, Claude's uncertainty at bottom. Each margin clickable to re-center. Infinitely composable.

**Tech:** CSS Grid (Vilna Talmud proportions), 5 parallel Claude calls per query, streaming fills all zones simultaneously, click-to-recenter triggers new parallel calls.

**Demo moment:** 5 zones fill with different perspectives simultaneously. User notices skeptic margin makes a point the center missed. Click. Whole page recomposes. Three layers deep in 30 seconds.

### 3. The Envelope Tablet (Trust Layer)
Every Claude response has a visible "seal." Crack it open to see: reasoning chain, alternatives considered, confidence levels, what in your prompt steered each section. Inner tablet can't be modified.

**Demo moment:** Confident-looking answer. Crack open. Inner tablet reveals 60% certainty on one claim + a better alternative framing. Drag it out. Envelope reseals around better answer.

### 4. The Switchboard
Visual map of your projects/interests/threads. Claude as operator in the middle. Tap any node, say what you need. Claude *routes* — connecting your own ideas, past conversations, and projects to each other.

### 5. The Llullian Wheel (Combinatorial Idea Machine)
Three concentric rings: domains × operations × your concepts. Spin to align. Claude generates the collision — novel concepts from forced juxtaposition. 700 years of intellectual history behind it.

---

## Technical Architecture Principles

### For Any Build
- Use **tiered models**: Haiku for real-time/cheap calls, Sonnet for analysis, Opus for deep reasoning
- **Stream everything** — the interface should feel alive, never waiting
- **Parallel API calls** for multi-perspective/multi-zone outputs
- System prompts define agent behavior, not just output format
- Feed spatial/gestural state back to Claude as context
- Design for the **90-second demo** — one killer moment that produces a visceral reaction

### The Pitch Line
> "Every AI interface today is a text box. That's the QWERTY keyboard of AI. We looked at 5,000 years of human interfaces and found that the best ones worked with the brain's spatial memory, rewarded active construction, and made the seams visible. We built [X] to show what AI interaction looks like when you design for how humans actually think."

### The One Line Judges Remember
**"The user is always the builder, never the audience."**

---

## Design Philosophy Summary

| Principle | Implementation |
|---|---|
| Make user the architect | Claude = material & assistant, not oracle |
| Replace blank text box | Structured tinkering, visual/spatial/gestural direction |
| Make reasoning visible | Show uncertainty, alternatives, chain-of-thought as inspectable objects |
| Body-syntonic interaction | Drag, resize, connect, arrange — not describe in text |
| Wide walls | Multiple modalities, diverse pathways to diverse projects |
| Interface as constructible artifact | Users build/modify their own interfaces with Claude's help |
| Threshold transitions | Deliberate mode-shift ritual at session start |
| Productive ambiguity | Sometimes less clarity produces more meaning |
| Co-constructed artifacts | Output exists between human and AI — neither made it alone |