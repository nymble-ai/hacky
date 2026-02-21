// ContextNavigator: vertical strip showing window contexts with annotation counts

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { COLORS } from '../../shared/constants'
import type { WindowContext } from '../../shared/types'

interface ContextNavigatorProps {
  contexts: WindowContext[]
  focusedContextId: string | null
  onFocusContext: (contextId: string | null) => void
}

const CONTEXT_COLORS = ['#6366F1', '#EC4899', '#10B981', '#F59E0B', '#3B82F6', '#8B5CF6']

export default function ContextNavigator({ contexts, focusedContextId, onFocusContext }: ContextNavigatorProps) {
  const [hovered, setHovered] = useState(false)

  if (contexts.length === 0) return null

  return (
    <div
      onMouseEnter={() => { setHovered(true); window.api.setOverlayInteractive(true) }}
      onMouseLeave={() => { setHovered(false); window.api.setOverlayInteractive(false) }}
      style={{
        position: 'fixed',
        right: 8,
        top: '50%',
        transform: 'translateY(-50%)',
        zIndex: 10002,
        pointerEvents: 'auto',
      }}
    >
      <motion.div
        animate={{ width: hovered ? 180 : 36 }}
        transition={{ duration: 0.15 }}
        style={{
          background: COLORS.chatBg,
          backdropFilter: 'blur(12px)',
          border: `1px solid ${COLORS.chatBorder}`,
          borderRadius: 12,
          padding: '8px 6px',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          overflow: 'hidden',
        }}
      >
        {/* All contexts button */}
        <ContextItem
          label="All"
          color="rgba(255,255,255,0.5)"
          count={contexts.reduce((s, c) => s + c.annotationCount, 0)}
          isActive={focusedContextId === null}
          expanded={hovered}
          onClick={() => onFocusContext(null)}
        />

        {contexts.map((ctx, i) => (
          <ContextItem
            key={ctx.contextId}
            label={ctx.windowTitle || ctx.appName}
            color={CONTEXT_COLORS[i % CONTEXT_COLORS.length]}
            count={ctx.annotationCount}
            isActive={focusedContextId === ctx.contextId}
            expanded={hovered}
            onClick={() => onFocusContext(
              focusedContextId === ctx.contextId ? null : ctx.contextId
            )}
          />
        ))}
      </motion.div>
    </div>
  )
}

function ContextItem({
  label,
  color,
  count,
  isActive,
  expanded,
  onClick,
}: {
  label: string
  color: string
  count: number
  isActive: boolean
  expanded: boolean
  onClick: () => void
}) {
  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '4px 6px',
        borderRadius: 8,
        cursor: 'pointer',
        background: isActive ? 'rgba(255,255,255,0.1)' : 'transparent',
        transition: 'background 0.15s',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
      }}
      onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}
      onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = 'transparent' }}
    >
      <div style={{
        width: 10,
        height: 10,
        borderRadius: '50%',
        background: color,
        flexShrink: 0,
        border: isActive ? '2px solid white' : 'none',
        boxSizing: 'border-box',
      }} />

      <AnimatePresence>
        {expanded && (
          <motion.span
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: 'auto' }}
            exit={{ opacity: 0, width: 0 }}
            style={{
              fontSize: 11,
              color: 'rgba(255,255,255,0.7)',
              fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
              overflow: 'hidden',
              flex: 1,
              textOverflow: 'ellipsis',
            }}
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>

      {count > 0 && (
        <div style={{
          minWidth: 16,
          height: 16,
          borderRadius: 8,
          background: `${color}40`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 9,
          color: 'rgba(255,255,255,0.8)',
          fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
          fontWeight: 600,
          flexShrink: 0,
        }}>
          {count}
        </div>
      )}
    </div>
  )
}
