# Three-State Monkey Click Cycle + Click-Through Fix

## Context

The SVG monkey character is integrated but has two problems:
1. **Click behavior is wrong**: Currently click = dismiss. We want a **three-state single-click cycle**: awake → sleeping → receded
2. **Only works in glass/draw mode**: Monkey needs mouseenter/mouseleave to toggle click-through so it works in interact-through mode too

## Files to Modify

- `src/renderer/components/CuteMonkey.tsx` (826 lines) — Main logic changes
- `src/renderer/styles/monkey.css` (402 lines) — New CSS animations/classes

## The Three States

### State 1: Awake (default)
- Eyes open, auto-talk every 18s, observing screen, idle sway animation
- Draggable, thought bubbles appear, full interactivity
- **Click → transitions to Sleeping**

### State 2: Sleeping
- Eyes closed (CSS scaleY flattens `.cm-eye` to thin lines)
- NOT observing/screenshotting, auto-talk stopped, bubbles removed
- Gentle slow sway animation (6s period, ±0.5deg vs awake's 3s ±2deg)
- "💤" particle floats up every 4s
- Still draggable (stays sleepy-faced during drag, no view switching)
- Sleepy expression (flat brows, neutral mouth)
- Transition in: squish → yawn (surprised expression 400ms) → sleepy
- **Click → transitions to Receded**

### State 3: Receded
- Monkey slides UP off-screen (posRef.current.y = -300, using existing CSS transition on `top`)
- Vine fades out (opacity 0)
- Only tail hangs from top of screen with occasional chill flick
- Tail animation: mostly still for ~8s, then a quick flick (vs current vigorous constant wag)
- **Click tail → transitions to Awake** (summon: bounce in at random X position)

## Implementation Plan

### Step 1: CSS additions (append to monkey.css)

```css
/* Sleeping state */
@keyframes cmSleepSway {
  0%, 100% { transform: rotate(-0.5deg); }
  50% { transform: rotate(0.5deg); }
}
#cute-monkey.cm-sleeping {
  animation: cmSleepSway 6s ease-in-out infinite;
  transform-origin: top center;
}
#cute-monkey.cm-sleeping .cm-eye {
  animation: none !important;
  transform-box: fill-box;
  transform-origin: center;
  transform: scaleY(0.08);
  transition: transform 0.5s ease;
}

/* Receded state */
#cute-monkey.cm-receded {
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.5s ease;
}

/* Chill tail flick (receded) — mostly still, occasional flick */
@keyframes chillTailFlick {
  0%, 82%, 100% { transform: rotate(0deg); }
  85% { transform: rotate(10deg); }
  88% { transform: rotate(-4deg); }
  91% { transform: rotate(6deg); }
  94% { transform: rotate(-2deg); }
  97% { transform: rotate(0deg); }
}
#monkey-tail.visible-chill {
  opacity: 1; pointer-events: auto;
  animation: chillTailFlick 10s ease-in-out infinite;
}
#monkey-tail.visible-chill:hover .tail-stroke {
  stroke: #DAA520; stroke-width: 7;
}
```

### Step 2: CuteMonkey.tsx logic changes

**State management:**
- Replace `const [isHidden, setIsHidden] = useState(false)` with `const [monkeyState, setMonkeyState] = useState<MonkeyState>('awake')`
- Add `monkeyStateRef` (ref synced with state) — avoids dependency cascades in callbacks
- Add `savedPosRef` to save position before receding

**look() function:**
- Change `if (isSpeakingRef.current || isHidden)` → `if (isSpeakingRef.current || monkeyStateRef.current !== 'awake')`
- Remove `isHidden` from dependency array (use ref instead)

**Remove `dismiss()` function** — replaced by click cycle

**Update `summon()`:**
- `setMonkeyState('awake')` instead of `setIsHidden(false)`
- Clear `cm-receded`, `cm-sleeping`, `cm-hidden` classes
- Bounce in animation, start auto-talk

**Replace click handler** with state cycle:
- Awake → click → squish animation → yawn (surprised 400ms) → set sleepy expression → `setMonkeyState('sleeping')` → stop auto-talk, remove bubbles
- Sleeping → click → squish → save position → slide monkey up (posRef.y = -300) → fade vine → `setMonkeyState('receded')` → show tail after 700ms

**Update drag handler:**
- Add mouseDown guard: skip if receded
- Don't change expression or switch views when sleeping (monkey stays sleepy-faced)
- After drag ends: check if mouse outside monkey, restore click-through if so

**Update eye tracking:** check `monkeyStateRef.current !== 'awake'` instead of `isHidden`

**Update idle view switching:** check `monkeyStateRef.current !== 'awake'`

**Remove glass mode listener** (`window.api.onModeChange`) — monkey behavior is independent of glass mode now

**Add sleeping Zzz effect:**
```tsx
useEffect(() => {
  let timer = null
  if (monkeyState === 'sleeping') {
    timer = setInterval(() => spawnParticles(posRef.x + 25, posRef.y + 50, ['💤']), 4000)
  }
  return () => { if (timer) clearInterval(timer) }
}, [monkeyState, spawnParticles])
```

**Derive CSS className from state:**
```tsx
const baseClass = monkeyState === 'sleeping' ? 'cm-sleeping' :
                  monkeyState === 'receded' ? 'cm-receded' : ''
```
(Awake class `cm-idle` managed imperatively as before)

**Update vine height calculation:** `Math.max(0, y + 10)` to prevent negative height

### Step 3: Click-through toggle (mouseenter/mouseleave)

Add to monkey div:
```tsx
onMouseEnter={() => {
  if (monkeyStateRef.current !== 'receded')
    window.api?.setOverlayInteractive?.(true)
}}
onMouseLeave={() => {
  if (!dragStateRef.current.isDragging)
    window.api?.setOverlayInteractive?.(false)
}}
```

Add same handlers to tail SVG so it's clickable in interact-through mode.

**How it works with Electron:**
- `setIgnoreMouseEvents(true, { forward: true })` — mouse move events still fire in renderer (CSS hover + JS mouseenter/leave work), but clicks pass through to desktop
- On mouseenter: `setIgnoreMouseEvents(false)` → clicks now captured by monkey
- On mouseleave: `setIgnoreMouseEvents(true, { forward: true })` → back to click-through
- During drag: skip mouseleave handler to prevent breaking mid-drag

**Update tail:**
- Change className from `visible` to `visible-chill` for the receded tail
- Add mouseenter/mouseleave for click-through toggle

## API Key Fix

The `.env` file currently has an **OpenRouter** key (`sk-or-v1-...`). The app uses the Anthropic SDK directly, which needs a real Anthropic key (`sk-ant-...`). Either:
- Replace with an Anthropic API key from https://console.anthropic.com/
- Or rewire `src/main/claude/client.ts` to use OpenRouter as the base URL: `new Anthropic({ apiKey, baseURL: 'https://openrouter.ai/api/v1' })`

Variable name stays: `ANTHROPIC_API_KEY`

## Verification

1. `npx electron-vite build` — should compile without errors
2. `env -u ELECTRON_RUN_AS_NODE npm run dev` — app starts
3. Test three-state cycle:
   - Monkey appears with idle sway (awake)
   - Click → yawn → eyes close, gentle sway, 💤 particles (sleeping)
   - Click → slides up off screen, tail hangs with occasional flick (receded)
   - Click tail → monkey bounces in at new position (awake)
4. Test drag: monkey draggable in all visible states (awake + sleeping)
5. Test click-through: monkey responds to hover/click even when NOT in glass/draw mode
6. Test that glass mode (Cmd+\) drawing still works independently
