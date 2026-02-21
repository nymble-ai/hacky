// Renders Claude's response as a draggable, dismissable, collapsible annotation with metadata

import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { COLORS, TIMING, CONFIDENCE } from '../../shared/constants'
import type { ClaudeAnnotation as AnnotationType, CascadeTier, AnnotationCategory } from '../../shared/types'

interface ClaudeAnnotationProps {
  annotation: AnnotationType
  onDismiss: (id: string) => void
  isFocused?: boolean
}

const TIER_LABELS: Record<CascadeTier, string> = {
  watcher: '✦',
  analyst: '✦ Claude',
  thinker: '✦ Deep Analysis',
}

const CATEGORY_COLORS: Partial<Record<AnnotationCategory, string>> = {
  contradiction: COLORS.categoryContradiction,
  connection: COLORS.categoryConnection,
  suggestion: COLORS.categorySuggestion,
  warning: COLORS.categoryWarning,
  question: COLORS.categoryQuestion,
  insight: COLORS.categoryInsight,
}

export default function ClaudeAnnotationView({ annotation, onDismiss, isFocused = true }: ClaudeAnnotationProps) {
  const { id, content, position, tier, importance, confidence, category } = annotation
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const dragStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 })

  const maxWidth = tier === 'thinker' ? 360 : 280
  const fontSize = importance > 0.8 ? 14 : 13
  const showCaveat = confidence < CONFIDENCE.addCaveat
  const categoryColor = CATEGORY_COLORS[category] ?? COLORS.claudeAnnotation
  const opacity = isFocused ? 1 : 0.3

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-action]')) return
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
    if (isDragging) {
      setIsDragging(false)
      window.api.reportAnnotationInteraction(id, 'moved')
    }
  }, [isDragging, id])

  const handleExpand = useCallback(() => {
    setCollapsed(!collapsed)
    if (collapsed) {
      window.api.reportAnnotationInteraction(id, 'expanded')
    }
  }, [collapsed, id])

  return (
    <motion.div
      key={id}
      initial={{ opacity: 0, scale: 0.9, y: 6 }}
      animate={{ opacity, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: TIMING.annotationFadeInMs / 1000, ease: 'easeOut' }}
      onMouseEnter={() => window.api.setOverlayInteractive(true)}
      onMouseLeave={() => window.api.setOverlayInteractive(false)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{
        position: 'fixed',
        left: position.x + offset.x,
        top: position.y + offset.y,
        maxWidth: collapsed ? 'auto' : maxWidth,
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
          padding: collapsed ? '4px 10px' : '8px 12px',
          backdropFilter: 'blur(12px)',
          border: `1px solid ${COLORS.claudeAnnotation}40`,
          position: 'relative',
        }}
      >
        {/* Action buttons */}
        <div style={{ position: 'absolute', top: 4, right: 4, display: 'flex', gap: 2 }}>
          <ActionButton icon={collapsed ? '＋' : '−'} title={collapsed ? 'Expand' : 'Collapse'} onClick={handleExpand} />
          <ActionButton icon="✕" title="Dismiss" onClick={() => onDismiss(id)} />
        </div>

        {/* Tier label + category dot + confidence badge */}
        <div style={{
          fontSize: 10,
          fontWeight: 600,
          letterSpacing: '0.05em',
          color: `${COLORS.claudeAnnotationText}99`,
          marginBottom: collapsed ? 0 : 4,
          paddingRight: 40,
          fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}>
          {/* Category dot */}
          <div style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: categoryColor,
            flexShrink: 0,
          }} />
          {TIER_LABELS[tier]}
          {showCaveat && (
            <span style={{
              color: COLORS.categoryWarning,
              fontSize: 10,
              fontWeight: 700,
            }} title={`Confidence: ${Math.round(confidence * 100)}%`}>
              ?
            </span>
          )}
        </div>

        {/* Content */}
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.15 }}
              style={{ overflow: 'hidden' }}
            >
              <div style={{
                fontSize,
                lineHeight: 1.45,
                color: COLORS.claudeAnnotationText,
                fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
                fontWeight: 400,
              }}>
                {content}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}

function ActionButton({ icon, title, onClick }: { icon: string; title: string; onClick: () => void }) {
  return (
    <div
      data-action="true"
      onClick={onClick}
      title={title}
      style={{
        width: 18,
        height: 18,
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        fontSize: 11,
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
      {icon}
    </div>
  )
}
