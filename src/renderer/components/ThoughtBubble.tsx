// ThoughtBubble.tsx — Cloud-shaped thought bubble connected to monkey by trail dots

import { useRef, useEffect, useState, useCallback } from 'react'

interface ThoughtBubbleProps {
  text: string
  left: number
  top: number
  monkeyX: number
  monkeyY: number
  onDismiss: () => void
  onAction: (action: string) => void
}

export default function ThoughtBubble({
  text,
  left: initialLeft,
  top: initialTop,
  monkeyX,
  monkeyY,
  onDismiss,
  onAction,
}: ThoughtBubbleProps) {
  const bubbleRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [fading, setFading] = useState(false)
  const [pos, setPos] = useState({ left: initialLeft, top: initialTop })
  const [dotPositions, setDotPositions] = useState<Array<{ x: number; y: number }>>([])
  const dragStateRef = useRef({ dragging: false, offset: { x: 0, y: 0 } })

  // Fade in on mount
  useEffect(() => {
    requestAnimationFrame(() => setVisible(true))

    // Auto-fade after 15s
    const fadeTimer = setTimeout(() => setFading(true), 15000)
    return () => clearTimeout(fadeTimer)
  }, [])

  // Update trail dots whenever position changes
  const updateTrailDots = useCallback(() => {
    const bubble = bubbleRef.current
    if (!bubble) return

    const cloud = bubble.querySelector('.thought-cloud') as HTMLElement | null
    const bw = cloud?.offsetWidth ?? 300
    const bh = cloud?.offsetHeight ?? 100
    const bLeft = pos.left
    const bTop = pos.top

    let edgeX: number, edgeY: number
    if (monkeyX < bLeft) {
      edgeX = bLeft
      edgeY = Math.max(bTop, Math.min(bTop + bh, monkeyY))
    } else if (monkeyX > bLeft + bw) {
      edgeX = bLeft + bw
      edgeY = Math.max(bTop, Math.min(bTop + bh, monkeyY))
    } else {
      edgeX = Math.max(bLeft, Math.min(bLeft + bw, monkeyX))
      edgeY = monkeyY < bTop ? bTop : bTop + bh
    }

    const steps = [0.7, 0.5, 0.25]
    const newDots = steps.map((t) => ({
      x: monkeyX + (edgeX - monkeyX) * t,
      y: monkeyY + (edgeY - monkeyY) * t,
    }))
    setDotPositions(newDots)
  }, [pos, monkeyX, monkeyY])

  useEffect(() => {
    updateTrailDots()
  }, [updateTrailDots])

  // Drag handling
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const ds = dragStateRef.current
      if (!ds.dragging) return
      setPos({
        left: e.clientX - ds.offset.x,
        top: e.clientY - ds.offset.y,
      })
    }
    const handleMouseUp = () => {
      if (dragStateRef.current.dragging) {
        dragStateRef.current.dragging = false
        if (bubbleRef.current) bubbleRef.current.style.cursor = 'grab'
      }
    }
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [])

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.bubble-action-btn, .copy-icon-btn, .panel-close')) return
    dragStateRef.current.dragging = true
    dragStateRef.current.offset = {
      x: e.clientX - pos.left,
      y: e.clientY - pos.top,
    }
    if (bubbleRef.current) bubbleRef.current.style.cursor = 'grabbing'
    e.preventDefault()
  }

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation()
    onAction('copy')
    const svg = (e.currentTarget as HTMLElement).querySelector('svg')
    if (svg) {
      svg.style.stroke = 'rgba(107,196,160,0.8)'
      setTimeout(() => { svg.style.stroke = '' }, 1000)
    }
  }

  const dotSizes = [16, 10, 6]

  return (
    <>
      {/* Trail dots (fixed position, connecting monkey head to bubble) */}
      {dotPositions.map((dot, i) => (
        <div
          key={i}
          className="thought-dot"
          style={{
            position: 'fixed',
            left: dot.x - dotSizes[i] / 2,
            top: dot.y - dotSizes[i] / 2,
            width: dotSizes[i],
            height: dotSizes[i],
          }}
        />
      ))}

      {/* Bubble */}
      <div
        ref={bubbleRef}
        className={`thought-bubble${visible ? ' visible' : ''}${fading ? ' fading' : ''}`}
        style={{ left: pos.left, top: pos.top, cursor: 'grab' }}
        onMouseDown={handleMouseDown}
      >
        {/* Close button */}
        <div
          className="panel-close"
          style={{
            position: 'absolute', top: -10, right: -10,
            width: 26, height: 26,
            background: 'rgba(255,253,245,0.95)',
            border: '1.5px solid rgba(200,160,120,0.25)',
            borderRadius: '50%',
            color: 'rgba(139,94,60,0.5)',
            fontSize: 14, lineHeight: '23px', textAlign: 'center',
            cursor: 'pointer', zIndex: 10, pointerEvents: 'auto',
            boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
          }}
          onClick={(e) => { e.stopPropagation(); onDismiss() }}
        >
          &times;
        </div>

        <div className="thought-cloud">
          <div
            className="bubble-text"
            style={{ userSelect: 'text', cursor: 'text' }}
          >
            {text}
          </div>

          {/* Action buttons */}
          <div className="bubble-actions">
            <span className="bubble-action-btn act-think" onClick={(e) => { e.stopPropagation(); onAction('think') }}>think</span>
            <span className="bubble-action-btn act-build" onClick={(e) => { e.stopPropagation(); onAction('build') }}>build</span>
            <span className="bubble-action-btn act-find" onClick={(e) => { e.stopPropagation(); onAction('find') }}>find</span>
            <span className="copy-icon-btn" title="copy" onClick={handleCopy}>
              <svg viewBox="0 0 24 24" style={{ width: 12, height: 12, stroke: 'rgba(139,94,60,0.35)', fill: 'none', strokeWidth: 2 }} strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2"/>
                <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
              </svg>
            </span>
            <span className="bubble-action-btn" onClick={(e) => { e.stopPropagation(); onAction('chat') }}>chat</span>
          </div>
        </div>
      </div>
    </>
  )
}
