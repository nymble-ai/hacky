// CuteMonkey.tsx — SVG monkey character hanging from vine
// Ported from monkey/renderer/modules/CuteMonkeyController.js

import { useRef, useEffect, useCallback, useState } from 'react'
import ThoughtBubble from './ThoughtBubble'

type MonkeyView = 'front' | 'side' | 'behind'
type FacingDir = 'left' | 'right'
type Expression =
  | 'normal' | 'happy' | 'excited' | 'thinking'
  | 'surprised' | 'mischief' | 'sleepy' | 'love'

const EXPRESSIONS: Record<Expression, {
  mouth: string; browL: string; browR: string; blush: boolean; headTilt?: boolean
}> = {
  normal:   { mouth: 'M62 103 Q70 111 78 103', browL: 'M49 74 Q55 71 63 74', browR: 'M77 74 Q85 71 91 74', blush: false },
  happy:    { mouth: 'M58 101 Q70 114 82 101', browL: 'M49 72 Q55 69 63 72', browR: 'M77 72 Q85 69 91 72', blush: true },
  excited:  { mouth: 'M60 99 Q70 116 80 99',   browL: 'M49 70 Q55 67 63 70', browR: 'M77 70 Q85 67 91 70', blush: true },
  thinking: { mouth: 'M62 105 Q70 108 78 105',  browL: 'M49 72 Q55 75 63 73', browR: 'M77 73 Q85 70 91 73', blush: false, headTilt: true },
  surprised:{ mouth: 'M66 101 Q70 109 74 101 Q70 111 66 101', browL: 'M49 69 Q55 66 63 69', browR: 'M77 69 Q85 66 91 69', blush: false },
  mischief: { mouth: 'M60 105 Q68 110 80 102',  browL: 'M49 74 Q55 72 63 74', browR: 'M77 72 Q85 69 91 73', blush: false },
  sleepy:   { mouth: 'M62 105 Q70 109 78 105',  browL: 'M49 76 Q55 76 63 76', browR: 'M77 76 Q85 76 91 76', blush: false },
  love:     { mouth: 'M58 101 Q70 114 82 101',  browL: 'M49 72 Q55 69 63 72', browR: 'M77 72 Q85 69 91 72', blush: true },
}

const OBSERVATION_PROMPTS = [
  `What is the user trying to figure out or work on right now? Make a helpful, specific observation about the CONTENT you see.`,
  `Find something genuinely interesting in the content visible — a pattern, an idea worth pulling on, a detail most people would miss.`,
  `What question should the user be asking right now that they probably aren't?`,
  `Connect two specific ideas or pieces of content visible on screen in a surprising way.`,
  `What's the most useful thing you could point out right now?`,
  `How is the user spending their time right now? If entertainment, gently nudge. If working hard, suggest a break.`,
  `Share a surprising fun fact or trivia related to the specific topic you see on screen.`,
]

export default function CuteMonkey() {
  const monkeyRef = useRef<HTMLDivElement>(null)
  const vineRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Position & state
  const posRef = useRef({ x: 0, y: 50 })
  const [isHidden, setIsHidden] = useState(false)
  const [tailVisible, setTailVisible] = useState(false)
  const [tailLeft, setTailLeft] = useState(0)

  // View & expression
  const viewRef = useRef<MonkeyView>('front')
  const facingDirRef = useRef<FacingDir>('right')
  const [expression, setExpression] = useState<Expression>('normal')
  const [view, setView] = useState<MonkeyView>('front')
  const [facingLeft, setFacingLeft] = useState(false)

  // Bubble
  const [bubbleText, setBubbleText] = useState<string | null>(null)
  const [bubblePos, setBubblePos] = useState({ left: 0, top: 0 })
  const currentObservationRef = useRef('')

  // Dragging
  const dragStateRef = useRef({
    isDragging: false,
    wasDragged: false,
    offset: { x: 0, y: 0 },
    lastDragX: 0,
    velocityX: 0,
  })

  // Timers
  const autoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const viewTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const fartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const bubbleFadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lookCountRef = useRef(0)
  const isSpeakingRef = useRef(false)

  // Expression with optional auto-reset
  const setExpressionTimed = useCallback((name: Expression, durationMs = 0) => {
    setExpression(name)
    if (durationMs > 0) {
      setTimeout(() => setExpression('normal'), durationMs)
    }
  }, [])

  // Update DOM position (monkey + vine)
  const updatePosition = useCallback(() => {
    const { x, y } = posRef.current
    if (monkeyRef.current) {
      monkeyRef.current.style.left = (x - 70) + 'px'
      monkeyRef.current.style.top = y + 'px'
    }
    if (vineRef.current) {
      vineRef.current.style.left = (x - 1) + 'px'
      vineRef.current.style.height = (y + 10) + 'px'
    }
  }, [])

  // View switching
  const setMonkeyView = useCallback((newView: MonkeyView, dir?: FacingDir) => {
    viewRef.current = newView
    if (dir) facingDirRef.current = dir
    setView(newView)
    setFacingLeft(newView === 'side' && facingDirRef.current === 'left')

    if (newView === 'behind') {
      startFartTimer()
    } else {
      stopFartTimer()
    }
  }, [])

  // Fart animation
  const doFart = useCallback(() => {
    const { x, y } = posRef.current
    const buttX = x
    const buttY = y + 158
    const container = containerRef.current
    if (!container) return

    const fartEmojis = ['💨', '💨', '☁️', '💩', '🌬️']
    const count = 2 + Math.floor(Math.random() * 3)
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div')
      p.className = 'cm-fart-particle'
      p.textContent = fartEmojis[Math.floor(Math.random() * fartEmojis.length)]
      const angle = -90 + (Math.random() - 0.5) * 120
      const dist = 15 + Math.random() * 30
      const rad = angle * Math.PI / 180
      const tx = Math.cos(rad) * dist
      const ty = Math.sin(rad) * dist
      p.style.left = (buttX - 8 + Math.random() * 16) + 'px'
      p.style.top = (buttY - 4 + Math.random() * 8) + 'px'
      p.style.setProperty('--tx', tx + 'px')
      p.style.setProperty('--ty', Math.abs(ty) + 'px')
      p.style.animationDelay = (i * 0.1) + 's'
      p.style.fontSize = (12 + Math.random() * 8) + 'px'
      container.appendChild(p)
      setTimeout(() => p.remove(), 1800)
    }

    const puff = document.createElement('div')
    puff.className = 'cm-fart-puff'
    puff.style.left = (buttX - 20) + 'px'
    puff.style.top = (buttY - 10) + 'px'
    container.appendChild(puff)
    setTimeout(() => puff.remove(), 1200)

    setExpressionTimed('mischief', 1500)
  }, [setExpressionTimed])

  function startFartTimer() {
    stopFartTimer()
    const scheduleNext = () => {
      fartTimerRef.current = setTimeout(() => {
        if (viewRef.current === 'behind') doFart()
        if (viewRef.current === 'behind') scheduleNext()
      }, 4000 + Math.random() * 4000)
    }
    fartTimerRef.current = setTimeout(() => {
      if (viewRef.current === 'behind') doFart()
      scheduleNext()
    }, 1000 + Math.random() * 2000)
  }

  function stopFartTimer() {
    if (fartTimerRef.current) { clearTimeout(fartTimerRef.current); fartTimerRef.current = null }
  }

  // Spawn particles
  const spawnParticles = useCallback((x: number, y: number, emojis: string[]) => {
    const container = containerRef.current
    if (!container) return
    for (let i = 0; i < 2; i++) {
      const p = document.createElement('div')
      p.className = 'cm-particle'
      p.textContent = emojis[Math.floor(Math.random() * emojis.length)]
      p.style.left = (x - 8 + Math.random() * 20) + 'px'
      p.style.top = (y - 8 + Math.random() * 16) + 'px'
      p.style.animationDelay = (i * 0.2) + 's'
      container.appendChild(p)
      setTimeout(() => p.remove(), 1500)
    }
  }, [])

  // Remove bubble
  const removeBubble = useCallback(() => {
    if (bubbleTimerRef.current) { clearTimeout(bubbleTimerRef.current); bubbleTimerRef.current = null }
    if (bubbleFadeTimerRef.current) { clearTimeout(bubbleFadeTimerRef.current); bubbleFadeTimerRef.current = null }
    setBubbleText(null)
  }, [])

  // Show bubble
  const showBubble = useCallback((text: string) => {
    removeBubble()
    const { x, y } = posRef.current
    const screenMid = window.innerWidth / 2
    let bLeft = x < screenMid ? x + 80 : x - 350
    bLeft = Math.max(10, Math.min(bLeft, window.innerWidth - 350))

    setBubbleText(text)
    setBubblePos({ left: bLeft, top: Math.max(30, y + 20) })

    bubbleFadeTimerRef.current = setTimeout(() => {
      // handled via ThoughtBubble's own fading state
    }, 15000)
    bubbleTimerRef.current = setTimeout(() => removeBubble(), 20000)
  }, [removeBubble])

  // Look (AI observation)
  const look = useCallback(async () => {
    if (isSpeakingRef.current || isHidden) return
    isSpeakingRef.current = true
    setExpressionTimed('thinking')

    try {
      const idx = lookCountRef.current % OBSERVATION_PROMPTS.length
      lookCountRef.current++

      const result = await window.api.monkeyLook(OBSERVATION_PROMPTS[idx])

      if (result && result.says) {
        currentObservationRef.current = result.says
        setExpressionTimed('happy', 3000)
        showBubble(result.says)
        spawnParticles(posRef.current.x, posRef.current.y + 40, ['💭'])
      }
    } catch (err) {
      console.error('look() error:', err)
    } finally {
      isSpeakingRef.current = false
    }
  }, [isHidden, setExpressionTimed, showBubble, spawnParticles])

  // Auto-talk
  const startAutoTalk = useCallback(() => {
    if (autoTimerRef.current) clearInterval(autoTimerRef.current)
    autoTimerRef.current = setInterval(() => look(), 18000)
    setTimeout(() => look(), 2000)
  }, [look])

  const stopAutoTalk = useCallback(() => {
    if (autoTimerRef.current) { clearInterval(autoTimerRef.current); autoTimerRef.current = null }
  }, [])

  // Dismiss
  const dismiss = useCallback(() => {
    setIsHidden(true)
    removeBubble()
    stopAutoTalk()
    setTailLeft(Math.min(posRef.current.x, window.innerWidth - 50))
    setTailVisible(true)
  }, [removeBubble, stopAutoTalk])

  // Summon
  const summon = useCallback(() => {
    setIsHidden(false)
    setTailVisible(false)
    const sw = window.innerWidth
    posRef.current.x = sw * (0.3 + Math.random() * 0.4)
    posRef.current.y = 50
    updatePosition()

    const monkey = monkeyRef.current
    if (monkey) {
      monkey.classList.remove('cm-hidden')
      monkey.classList.add('cm-bounce')
      setTimeout(() => {
        monkey.classList.remove('cm-bounce')
        monkey.classList.add('cm-idle')
      }, 700)
    }
    if (vineRef.current) vineRef.current.style.opacity = '1'

    setExpressionTimed('excited', 1500)
    spawnParticles(posRef.current.x, posRef.current.y + 50, ['✨'])
    startAutoTalk()
  }, [updatePosition, setExpressionTimed, spawnParticles, startAutoTalk])

  // Bubble action handler
  const handleBubbleAction = useCallback((action: string) => {
    const obs = currentObservationRef.current
    if (action === 'chat') {
      removeBubble()
      // TODO: open ChatBar with context
    } else if (action === 'copy') {
      try {
        navigator.clipboard.writeText(obs)
      } catch {
        // fallback
      }
    } else {
      // think / build / find — call via IPC
      removeBubble()
      window.api.monkeyAgent(action, obs)
    }
  }, [removeBubble])

  // Initialize
  useEffect(() => {
    const sw = window.innerWidth
    posRef.current.x = sw * 0.45
    posRef.current.y = 50
    updatePosition()

    const monkey = monkeyRef.current
    if (monkey) {
      monkey.classList.add('cm-bounce')
      setTimeout(() => {
        monkey.classList.remove('cm-bounce')
        monkey.classList.add('cm-idle')
      }, 700)
    }

    startAutoTalk()

    return () => {
      stopAutoTalk()
      stopFartTimer()
      if (viewTimerRef.current) clearInterval(viewTimerRef.current)
    }
  }, [])

  // Eye tracking
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (viewRef.current !== 'front' || isHidden) return
      const pupilL = document.getElementById('cm-pupil-left')
      const pupilR = document.getElementById('cm-pupil-right')
      if (!pupilL || !pupilR) return

      const dx = e.clientX - posRef.current.x
      const dy = e.clientY - (posRef.current.y + 86)
      const dist = Math.sqrt(dx * dx + dy * dy)

      if (dist > 30 && dist < 500) {
        const maxMove = 3
        const px = Math.max(-maxMove, Math.min(maxMove, (dx / 200) * maxMove))
        const py = Math.max(-maxMove, Math.min(maxMove, (dy / 200) * maxMove))
        pupilL.style.transform = `translate(${px}px, ${py}px)`
        pupilR.style.transform = `translate(${px}px, ${py}px)`
      }
    }
    document.addEventListener('mousemove', handleMouseMove)
    return () => document.removeEventListener('mousemove', handleMouseMove)
  }, [isHidden])

  // Drag handling
  useEffect(() => {
    const monkey = monkeyRef.current
    if (!monkey) return

    const handleMouseDown = (e: MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      const ds = dragStateRef.current
      ds.isDragging = true
      ds.wasDragged = false
      ds.offset.x = e.clientX - posRef.current.x
      ds.offset.y = e.clientY - posRef.current.y
      ds.lastDragX = e.clientX
      ds.velocityX = 0
      monkey.classList.remove('cm-idle', 'cm-hanging', 'cm-swinging')
      monkey.style.transition = 'none'
      if (vineRef.current) vineRef.current.style.transition = 'none'
      setExpressionTimed('surprised')
    }

    const handleMouseMove = (e: MouseEvent) => {
      const ds = dragStateRef.current
      if (!ds.isDragging) return
      const dx = e.clientX - ds.lastDragX
      ds.velocityX = dx
      ds.lastDragX = e.clientX

      const totalDx = Math.abs(e.clientX - (posRef.current.x + ds.offset.x))
      const totalDy = Math.abs(e.clientY - (posRef.current.y + ds.offset.y))
      if (totalDx > 5 || totalDy > 5) ds.wasDragged = true

      posRef.current.x = e.clientX - ds.offset.x
      posRef.current.y = Math.max(0, Math.min(280, e.clientY - ds.offset.y))
      updatePosition()

      if (Math.abs(dx) > 3) {
        setMonkeyView('side', dx > 0 ? 'right' : 'left')
      }
    }

    const handleMouseUp = () => {
      const ds = dragStateRef.current
      if (!ds.isDragging) return
      ds.isDragging = false
      monkey.style.transition = ''
      if (vineRef.current) vineRef.current.style.transition = ''

      if (!ds.wasDragged) return

      const wasFast = Math.abs(ds.velocityX) > 8

      if (wasFast) {
        monkey.classList.add('cm-swinging')
        if (vineRef.current) vineRef.current.classList.add('cm-stretching')
        setMonkeyView('side', ds.velocityX > 0 ? 'right' : 'left')
        setExpressionTimed('excited')
        spawnParticles(posRef.current.x, posRef.current.y + 60, ['💨'])
        setTimeout(() => {
          monkey.classList.remove('cm-swinging')
          if (vineRef.current) vineRef.current.classList.remove('cm-stretching')
          setMonkeyView('behind')
          spawnParticles(posRef.current.x, posRef.current.y + 150, ['🍑'])
          setTimeout(() => {
            setMonkeyView('front')
            setExpressionTimed('mischief', 1500)
            monkey.classList.add('cm-idle')
          }, 1500)
        }, 2500)
      } else {
        setMonkeyView('front')
        setExpressionTimed('happy', 1500)
        setTimeout(() => monkey.classList.add('cm-idle'), 200)
      }
    }

    monkey.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      monkey.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [updatePosition, setMonkeyView, setExpressionTimed, spawnParticles])

  // Click to dismiss
  useEffect(() => {
    const monkey = monkeyRef.current
    if (!monkey) return

    const handleClick = (e: MouseEvent) => {
      if (dragStateRef.current.wasDragged) return
      e.stopPropagation()

      monkey.classList.remove('cm-idle', 'cm-squish')
      void monkey.offsetWidth
      monkey.classList.add('cm-squish')

      setTimeout(() => dismiss(), 350)
    }

    monkey.addEventListener('click', handleClick)
    return () => monkey.removeEventListener('click', handleClick)
  }, [dismiss])

  // Idle view switching
  useEffect(() => {
    viewTimerRef.current = setInterval(() => {
      const ds = dragStateRef.current
      if (ds.isDragging || isSpeakingRef.current || isHidden) return
      const r = Math.random()
      if (r < 0.06) {
        setMonkeyView('behind')
        setTimeout(() => { if (!ds.isDragging) setMonkeyView('front') }, 2500 + Math.random() * 2000)
      } else if (r < 0.18) {
        const dir: FacingDir = Math.random() > 0.5 ? 'right' : 'left'
        setMonkeyView('side', dir)
        setTimeout(() => { if (!ds.isDragging) setMonkeyView('front') }, 2000 + Math.random() * 2000)
      }
    }, 8000)

    return () => {
      if (viewTimerRef.current) clearInterval(viewTimerRef.current)
    }
  }, [isHidden, setMonkeyView])

  // Apply expression to SVG paths
  useEffect(() => {
    const expr = EXPRESSIONS[expression] || EXPRESSIONS.normal
    const mouth = document.getElementById('cm-mouth')
    const browL = document.getElementById('cm-brow-left')
    const browR = document.getElementById('cm-brow-right')
    const monkey = monkeyRef.current
    const head = document.getElementById('cm-head-front')

    if (mouth) mouth.setAttribute('d', expr.mouth)
    if (browL) browL.setAttribute('d', expr.browL)
    if (browR) browR.setAttribute('d', expr.browR)

    if (monkey) {
      if (expr.blush) monkey.classList.add('cm-blushing')
      else monkey.classList.remove('cm-blushing')
    }

    if (head) {
      head.style.animation = expr.headTilt ? 'cmHeadTilt 2s ease-in-out infinite' : ''
    }
  }, [expression])

  // Apply hidden state
  useEffect(() => {
    const monkey = monkeyRef.current
    const vine = vineRef.current
    if (!monkey) return

    if (isHidden) {
      monkey.classList.remove('cm-idle', 'cm-squish')
      monkey.classList.add('cm-hidden')
      if (vine) vine.style.opacity = '0'
    }
  }, [isHidden])

  // Listen for glass mode toggle from main app
  useEffect(() => {
    const handler = (event: { mode: string }) => {
      if (event.mode === 'draw') {
        if (!isHidden) {
          startAutoTalk()
          setExpressionTimed('happy', 1500)
        }
      } else {
        removeBubble()
        stopAutoTalk()
      }
    }
    window.api.onModeChange(handler)
  }, [isHidden, startAutoTalk, stopAutoTalk, removeBubble, setExpressionTimed])

  return (
    <div ref={containerRef} style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 995 }}>
      {/* Vine */}
      <div ref={vineRef} id="cute-vine" />

      {/* Monkey */}
      <div
        ref={monkeyRef}
        id="cute-monkey"
        className={`cm-idle${facingLeft ? ' cm-facing-left' : ''}`}
      >
        <svg viewBox="0 0 140 210" fill="none" xmlns="http://www.w3.org/2000/svg">

          {/* ====== FRONT VIEW ====== */}
          <g id="cm-view-front" style={{ display: view === 'front' ? undefined : 'none' }}>
            {/* Tail */}
            <g className="cm-tail">
              <path d="M45 155 Q30 165 25 175 Q20 188 30 192 Q40 195 42 184 Q44 176 38 168"
                    stroke="#a06830" strokeWidth="5" fill="none" strokeLinecap="round"/>
              <path d="M45 155 Q30 165 25 175 Q20 188 30 192 Q40 195 42 184"
                    stroke="#c08040" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.3"/>
            </g>

            {/* Body */}
            <ellipse cx="70" cy="148" rx="22" ry="26" fill="#a06830"/>
            {/* Belly */}
            <ellipse cx="70" cy="152" rx="16" ry="18" fill="#d4a574"/>
            {/* Belly button */}
            <circle cx="70" cy="156" r="2" fill="#8a5e3c" opacity="0.35"/>
            <path d="M69 155 Q70 158 71 155" stroke="#8a5e3c" strokeWidth="0.8" fill="none" opacity="0.4"/>

            {/* LEFT ARM */}
            <path d="M50 130 Q44 108 42 82" stroke="#a06830" strokeWidth="8" fill="none" strokeLinecap="round"/>
            <circle cx="42" cy="82" r="5" fill="#a06830"/>
            <path d="M42 82 Q46 48 60 12" stroke="#a06830" strokeWidth="7" fill="none" strokeLinecap="round"/>
            <circle cx="60" cy="12" r="5" fill="#d4a574"/>

            {/* RIGHT ARM */}
            <path d="M90 130 Q96 108 98 82" stroke="#a06830" strokeWidth="8" fill="none" strokeLinecap="round"/>
            <circle cx="98" cy="82" r="5" fill="#a06830"/>
            <path d="M98 82 Q94 48 80 12" stroke="#a06830" strokeWidth="7" fill="none" strokeLinecap="round"/>
            <circle cx="80" cy="12" r="5" fill="#d4a574"/>

            {/* Legs */}
            <path d="M56 170 Q50 184 52 192" stroke="#a06830" strokeWidth="7" fill="none" strokeLinecap="round"/>
            <ellipse cx="52" cy="194" rx="6" ry="4" fill="#d4a574"/>
            <path d="M84 170 Q90 184 88 192" stroke="#a06830" strokeWidth="7" fill="none" strokeLinecap="round"/>
            <ellipse cx="88" cy="194" rx="6" ry="4" fill="#d4a574"/>

            {/* Neck */}
            <line x1="70" y1="117" x2="70" y2="123" stroke="#a06830" strokeWidth="9" strokeLinecap="round"/>

            {/* HEAD */}
            <g id="cm-head-front">
              {/* Ears */}
              <g className="cm-ear cm-ear-left">
                <circle cx="40" cy="82" r="11" fill="#a06830"/>
                <circle cx="40" cy="82" r="7" fill="#d4a574"/>
              </g>
              <g className="cm-ear cm-ear-right">
                <circle cx="100" cy="82" r="11" fill="#a06830"/>
                <circle cx="100" cy="82" r="7" fill="#d4a574"/>
              </g>

              {/* Skull + Face */}
              <ellipse cx="70" cy="86" rx="32" ry="29" fill="#a06830"/>
              <ellipse cx="70" cy="91" rx="24" ry="20" fill="#d4a574"/>

              {/* Eyes — blue */}
              <g className="cm-eye" id="cm-eye-left">
                <ellipse cx="57" cy="86" rx="9" ry="10.5" fill="white" stroke="#b0c4de" strokeWidth="0.5"/>
                <g className="cm-pupil" id="cm-pupil-left">
                  <circle cx="57" cy="88" r="6" fill="#4a90d9"/>
                  <circle cx="57" cy="88" r="4" fill="#2a5fa0"/>
                  <circle cx="54.5" cy="84.5" r="2.8" fill="white" opacity="0.95"/>
                  <circle cx="59" cy="90" r="1.3" fill="white" opacity="0.55"/>
                  <circle cx="55.5" cy="87" r="0.8" fill="white" opacity="0.35"/>
                </g>
              </g>
              <g className="cm-eye" id="cm-eye-right">
                <ellipse cx="83" cy="86" rx="9" ry="10.5" fill="white" stroke="#b0c4de" strokeWidth="0.5"/>
                <g className="cm-pupil" id="cm-pupil-right">
                  <circle cx="83" cy="88" r="6" fill="#4a90d9"/>
                  <circle cx="83" cy="88" r="4" fill="#2a5fa0"/>
                  <circle cx="80.5" cy="84.5" r="2.8" fill="white" opacity="0.95"/>
                  <circle cx="85" cy="90" r="1.3" fill="white" opacity="0.55"/>
                  <circle cx="81.5" cy="87" r="0.8" fill="white" opacity="0.35"/>
                </g>
              </g>

              {/* Eyebrows */}
              <path id="cm-brow-left" d="M49 74 Q55 71 63 74" stroke="#8a6a4a" strokeWidth="2.2" fill="none" strokeLinecap="round"/>
              <path id="cm-brow-right" d="M77 74 Q85 71 91 74" stroke="#8a6a4a" strokeWidth="2.2" fill="none" strokeLinecap="round"/>

              {/* Nose */}
              <ellipse cx="70" cy="97" rx="3.5" ry="2.5" fill="#8a5e3c"/>
              <circle cx="68" cy="97" r="1.1" fill="#6a4020"/>
              <circle cx="72" cy="97" r="1.1" fill="#6a4020"/>

              {/* Mouth */}
              <g id="cm-mouth-group">
                <path id="cm-mouth" d="M62 103 Q70 111 78 103" stroke="#7a5020" strokeWidth="2" fill="none" strokeLinecap="round"/>
              </g>

              {/* Blush */}
              <ellipse className="cm-blush" cx="44" cy="98" rx="6" ry="3.5" fill="#e8a0a0" transform="rotate(-5 44 98)"/>
              <ellipse className="cm-blush" cx="96" cy="98" rx="6" ry="3.5" fill="#e8a0a0" transform="rotate(5 96 98)"/>
            </g>
          </g>

          {/* ====== SIDE VIEW (3/4 angle) ====== */}
          <g id="cm-view-side" style={{ display: view === 'side' ? undefined : 'none' }}>
            {/* Tail */}
            <g className="cm-tail">
              <path d="M40 155 Q20 150 12 162 Q6 178 16 186 Q26 192 30 182 Q34 174 26 166"
                    stroke="#a06830" strokeWidth="5" fill="none" strokeLinecap="round"/>
              <path d="M40 155 Q20 150 12 162 Q6 178 16 186 Q26 192 30 182"
                    stroke="#c08040" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.3"/>
            </g>

            {/* Body */}
            <ellipse cx="72" cy="148" rx="20" ry="26" fill="#a06830"/>
            <ellipse cx="76" cy="152" rx="14" ry="18" fill="#d4a574"/>
            <circle cx="78" cy="156" r="1.8" fill="#8a5e3c" opacity="0.3"/>

            {/* Back arm */}
            <path d="M55 130 Q50 108 48 82" stroke="#8a5828" strokeWidth="7" fill="none" strokeLinecap="round"/>
            <circle cx="48" cy="82" r="4" fill="#8a5828"/>
            <path d="M48 82 Q50 48 60 10" stroke="#8a5828" strokeWidth="6" fill="none" strokeLinecap="round"/>
            <circle cx="60" cy="10" r="4.5" fill="#c09060"/>

            {/* Back leg */}
            <path d="M58 170 Q52 184 54 192" stroke="#8a5828" strokeWidth="6" fill="none" strokeLinecap="round"/>
            <ellipse cx="54" cy="194" rx="5" ry="3.5" fill="#c09060"/>

            {/* Front leg */}
            <path d="M86 170 Q92 184 90 192" stroke="#a06830" strokeWidth="7" fill="none" strokeLinecap="round"/>
            <ellipse cx="90" cy="194" rx="6" ry="4" fill="#d4a574"/>

            {/* Front arm */}
            <path d="M88 130 Q94 108 96 82" stroke="#a06830" strokeWidth="8" fill="none" strokeLinecap="round"/>
            <circle cx="96" cy="82" r="5" fill="#a06830"/>
            <path d="M96 82 Q92 48 80 10" stroke="#a06830" strokeWidth="7" fill="none" strokeLinecap="round"/>
            <circle cx="80" cy="10" r="5" fill="#d4a574"/>

            {/* Neck */}
            <line x1="74" y1="117" x2="74" y2="123" stroke="#a06830" strokeWidth="8" strokeLinecap="round"/>

            {/* HEAD (3/4 view) */}
            <g>
              {/* Back ear */}
              <g className="cm-ear">
                <circle cx="48" cy="78" r="10" fill="#a06830"/>
                <circle cx="48" cy="78" r="6.5" fill="#d4a574"/>
              </g>

              <ellipse cx="74" cy="84" rx="30" ry="28" fill="#a06830"/>
              <ellipse cx="80" cy="90" rx="22" ry="19" fill="#d4a574"/>

              {/* Front ear */}
              <g className="cm-ear">
                <circle cx="102" cy="76" r="11" fill="#a06830"/>
                <circle cx="102" cy="76" r="7" fill="#d4a574"/>
              </g>

              {/* Far eye */}
              <g className="cm-eye">
                <ellipse cx="68" cy="84" rx="7" ry="8.5" fill="white" stroke="#b0c4de" strokeWidth="0.5"/>
                <g className="cm-pupil">
                  <circle cx="69" cy="86" r="4.5" fill="#4a90d9"/>
                  <circle cx="69" cy="86" r="3" fill="#2a5fa0"/>
                  <circle cx="67" cy="83" r="2" fill="white" opacity="0.9"/>
                  <circle cx="71" cy="88" r="0.8" fill="white" opacity="0.4"/>
                </g>
              </g>

              {/* Near eye */}
              <g className="cm-eye">
                <ellipse cx="92" cy="84" rx="9" ry="10.5" fill="white" stroke="#b0c4de" strokeWidth="0.5"/>
                <g className="cm-pupil" id="cm-pupil-side">
                  <circle cx="93" cy="86" r="6" fill="#4a90d9"/>
                  <circle cx="93" cy="86" r="4" fill="#2a5fa0"/>
                  <circle cx="90.5" cy="82.5" r="2.8" fill="white" opacity="0.95"/>
                  <circle cx="95" cy="88" r="1.2" fill="white" opacity="0.5"/>
                  <circle cx="91" cy="85" r="0.7" fill="white" opacity="0.35"/>
                </g>
              </g>

              {/* Brows */}
              <path d="M60 73 Q66 70 74 73" stroke="#8a6a4a" strokeWidth="2" fill="none" strokeLinecap="round"/>
              <path d="M84 72 Q92 69 100 73" stroke="#8a6a4a" strokeWidth="2.2" fill="none" strokeLinecap="round"/>

              {/* Nose */}
              <ellipse cx="98" cy="93" rx="3.5" ry="2.5" fill="#8a5e3c"/>
              <circle cx="97" cy="93" r="1" fill="#6a4020"/>

              {/* Mouth */}
              <path d="M84 100 Q94 107 102 101" stroke="#7a5020" strokeWidth="2" fill="none" strokeLinecap="round"/>

              {/* Blush */}
              <ellipse className="cm-blush" cx="100" cy="96" rx="5" ry="3" fill="#e8a0a0"/>

              {/* Hair tuft */}
              <path d="M62 56 Q68 50 74 56 Q80 48 86 56" stroke="#a06830" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
            </g>
          </g>

          {/* ====== BEHIND VIEW ====== */}
          <g id="cm-view-behind" style={{ display: view === 'behind' ? undefined : 'none' }}>
            {/* Tail */}
            <g className="cm-tail">
              <path d="M70 148 Q55 132 42 142 Q30 155 36 168 Q42 178 50 170 Q56 162 48 152"
                    stroke="#a06830" strokeWidth="5.5" fill="none" strokeLinecap="round"/>
              <path d="M70 148 Q55 132 42 142 Q30 155 36 168 Q42 178 50 170"
                    stroke="#c08040" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.3"/>
            </g>

            {/* Body */}
            <ellipse cx="70" cy="148" rx="24" ry="26" fill="#a06830"/>

            {/* Anthropic logo butthole */}
            <g transform="translate(70, 158)">
              <circle cx="0" cy="0" r="5.5" fill="#d97706" opacity="0.45"/>
              <line x1="0" y1="-4.5" x2="0" y2="-1.5" stroke="#f97316" strokeWidth="1.4" strokeLinecap="round"/>
              <line x1="3.9" y1="-2.25" x2="1.3" y2="-0.75" stroke="#f97316" strokeWidth="1.4" strokeLinecap="round"/>
              <line x1="3.9" y1="2.25" x2="1.3" y2="0.75" stroke="#f97316" strokeWidth="1.4" strokeLinecap="round"/>
              <line x1="0" y1="4.5" x2="0" y2="1.5" stroke="#f97316" strokeWidth="1.4" strokeLinecap="round"/>
              <line x1="-3.9" y1="2.25" x2="-1.3" y2="0.75" stroke="#f97316" strokeWidth="1.4" strokeLinecap="round"/>
              <line x1="-3.9" y1="-2.25" x2="-1.3" y2="-0.75" stroke="#f97316" strokeWidth="1.4" strokeLinecap="round"/>
              <circle cx="0" cy="0" r="1.5" fill="white" opacity="0.9"/>
            </g>

            {/* Arms */}
            <path d="M48 130 Q42 108 40 82" stroke="#a06830" strokeWidth="8" fill="none" strokeLinecap="round"/>
            <circle cx="40" cy="82" r="5" fill="#a06830"/>
            <path d="M40 82 Q44 48 58 10" stroke="#a06830" strokeWidth="7" fill="none" strokeLinecap="round"/>
            <circle cx="58" cy="10" r="5" fill="#d4a574"/>

            <path d="M92 130 Q98 108 100 82" stroke="#a06830" strokeWidth="8" fill="none" strokeLinecap="round"/>
            <circle cx="100" cy="82" r="5" fill="#a06830"/>
            <path d="M100 82 Q96 48 82 10" stroke="#a06830" strokeWidth="7" fill="none" strokeLinecap="round"/>
            <circle cx="82" cy="10" r="5" fill="#d4a574"/>

            {/* Legs */}
            <path d="M56 170 Q50 184 52 192" stroke="#a06830" strokeWidth="7" fill="none" strokeLinecap="round"/>
            <ellipse cx="52" cy="194" rx="6" ry="4" fill="#d4a574"/>
            <path d="M84 170 Q90 184 88 192" stroke="#a06830" strokeWidth="7" fill="none" strokeLinecap="round"/>
            <ellipse cx="88" cy="194" rx="6" ry="4" fill="#d4a574"/>

            {/* Neck */}
            <line x1="70" y1="117" x2="70" y2="123" stroke="#a06830" strokeWidth="9" strokeLinecap="round"/>

            {/* Head from behind */}
            <g>
              <g className="cm-ear"><circle cx="38" cy="82" r="11" fill="#a06830"/><circle cx="38" cy="82" r="7" fill="#d4a574"/></g>
              <g className="cm-ear"><circle cx="102" cy="82" r="11" fill="#a06830"/><circle cx="102" cy="82" r="7" fill="#d4a574"/></g>
              <ellipse cx="70" cy="86" rx="32" ry="29" fill="#a06830"/>
              <path d="M50 60 Q56 54 62 60 Q68 52 74 58 Q80 52 86 60 Q92 54 98 60"
                    stroke="#8a5828" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.45"/>
              <path d="M70 66 Q66 60 70 58 Q74 56 72 62" stroke="#8a5828" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity="0.35"/>
            </g>
          </g>

        </svg>
      </div>

      {/* Dismissed tail */}
      <svg
        id="monkey-tail"
        className={tailVisible ? 'visible' : ''}
        width="55" height="110" viewBox="0 0 55 110"
        style={{ left: tailLeft + 'px' }}
        onClick={(e) => { e.stopPropagation(); summon() }}
      >
        <path d="M 28 0 C 38 20, 14 36, 28 52 C 42 66, 16 78, 28 90 Q 36 100, 30 106 Q 24 112, 28 106 Q 32 100, 26 98"
              stroke="transparent" strokeWidth="28" fill="none"/>
        <path className="tail-stroke"
              d="M 28 0 C 38 20, 14 36, 28 52 C 42 66, 16 78, 28 90 Q 36 100, 30 106 Q 24 112, 28 106 Q 32 100, 26 98"
              stroke="#8B5E3C" strokeWidth="6" fill="none" strokeLinecap="round"
              style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.3))' }}/>
        <path d="M 28 2 C 36 18, 18 32, 28 46 C 38 58, 20 70, 28 82"
              stroke="#A87448" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.3"/>
      </svg>

      {/* Thought Bubble */}
      {bubbleText && (
        <ThoughtBubble
          text={bubbleText}
          left={bubblePos.left}
          top={bubblePos.top}
          monkeyX={posRef.current.x}
          monkeyY={posRef.current.y + 60}
          onDismiss={removeBubble}
          onAction={handleBubbleAction}
        />
      )}
    </div>
  )
}
