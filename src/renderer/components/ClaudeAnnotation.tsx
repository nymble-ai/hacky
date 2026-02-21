// Renders Claude's response as a draggable, dismissable annotation on the glass

import { useState, useRef, useCallback } from 'react'
import { motion } from 'framer-motion'
import { COLORS, TIMING } from '../../shared/constants'
import type { ClaudeAnnotation as AnnotationType, CascadeTier } from '../../shared/types'

interface ClaudeAnnotationProps {
  annotation: AnnotationType
  onDismiss: (id: string) => void
}

const TIER_LABELS: Record<CascadeTier, string> = {
  watcher: '✦',
  analyst: '✦ Claude',
  thinker: '✦ Deep Analysis',
}

export default function ClaudeAnnotationView({ annotation, onDismiss }: ClaudeAnnotationProps) {
  const { id, content, position, tier, importance } = annotation
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const dragStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 })

  const maxWidth = tier === 'thinker' ? 360 : 280
  const fontSize = importance > 0.8 ? 14 : 13

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-dismiss]')) return
    setIsDragging(true)
    dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }, [offset])

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging) return
    setOffset({
      x: dragStart.current.ox + (e.clientX - dragStart.current.x),
      y: dragStart.current.oy + (e.clientY - dragStart.current.y),
    })
  }, [isDragging])

  const handlePointerUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  return (
    <motion.div
      key={id}
      initial={{ opacity: 0, scale: 0.9, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: TIMING.annotationFadeInMs / 1000, ease: 'easeOut' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{
        position: 'fixed',
        left: position.x + offset.x,
        top: position.y + offset.y,
        maxWidth,
        zIndex: 10001,
        pointerEvents: 'auto',
        cursor: isDragging ? 'grabbing' : 'grab',
        userSelect: 'none',
      }}
    >
      <motion.div
        initial={{ boxShadow: `0 0 20px ${COLORS.claudeAnnotation}40` }}
        animate={{ boxShadow: `0 0 0px ${COLORS.claudeAnnotation}00` }}
        transition={{ duration: 1.5, ease: 'easeOut' }}
        style={{
          background: COLORS.claudeAnnotationBg,
          borderRadius: 8,
          padding: '8px 12px',
          backdropFilter: 'blur(12px)',
          border: `1px solid ${COLORS.claudeAnnotation}40`,
          position: 'relative',
        }}
      >
        {/* Close button */}
        <div
          data-dismiss="true"
          onClick={() => onDismiss(id)}
          style={{
            position: 'absolute',
            top: 4,
            right: 6,
            width: 18,
            height: 18,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            fontSize: 12,
            color: 'rgba(255,255,255,0.4)',
            background: 'transparent',
            transition: 'color 0.15s, background 0.15s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = 'rgba(255,255,255,0.9)'
            e.currentTarget.style.background = 'rgba(255,255,255,0.15)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'rgba(255,255,255,0.4)'
            e.currentTarget.style.background = 'transparent'
          }}
        >
          ✕
        </div>

        {/* Tier label */}
        <div
          style={{
            fontSize: 10,
            fontWeight: 600,
            letterSpacing: '0.05em',
            color: `${COLORS.claudeAnnotationText}99`,
            marginBottom: 4,
            paddingRight: 16,
            fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
          }}
        >
          {TIER_LABELS[tier]}
        </div>

        {/* Content */}
        <div
          style={{
            fontSize,
            lineHeight: 1.45,
            color: COLORS.claudeAnnotationText,
            fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
            fontWeight: 400,
          }}
        >
          {content}
        </div>
      </motion.div>
    </motion.div>
  )
}
