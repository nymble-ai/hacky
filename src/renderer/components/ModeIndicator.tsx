// Mode indicator: shows current mode (draw/interact-through) with visual feedback

import { motion, AnimatePresence } from 'framer-motion'
import { COLORS } from '../../shared/constants'
import type { GlassMode, DrawTool } from '../../shared/types'

const TOOL_LABELS: Record<DrawTool, string> = {
  draw: '✏️ Draw',
  arrow: '↗ Arrow',
  note: '📝 Note',
}

interface ModeIndicatorProps {
  mode: GlassMode
  currentTool: DrawTool
}

export default function ModeIndicator({ mode, currentTool }: ModeIndicatorProps) {
  const isDrawMode = mode === 'draw'

  return (
    <>
      {/* Edge glow overlay for draw mode */}
      <AnimatePresence>
        {isDrawMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            style={{
              position: 'fixed',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 9998,
              boxShadow: `inset 0 0 60px ${COLORS.edgeGlow}`,
            }}
          />
        )}
      </AnimatePresence>

      {/* Tool indicator in draw mode */}
      <AnimatePresence>
        {isDrawMode && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            style={{
              position: 'fixed',
              top: 16,
              left: '50%',
              transform: 'translateX(-50%)',
              padding: '6px 16px',
              borderRadius: 20,
              background: 'rgba(0, 0, 0, 0.6)',
              backdropFilter: 'blur(8px)',
              color: '#fff',
              fontSize: 13,
              fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
              fontWeight: 500,
              letterSpacing: '0.02em',
              zIndex: 9999,
              pointerEvents: 'none',
              userSelect: 'none',
            }}
          >
            {TOOL_LABELS[currentTool]}
            <span style={{ opacity: 0.5, marginLeft: 12, fontSize: 11 }}>
              D / A / N to switch
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle watermark in interact-through mode */}
      <AnimatePresence>
        {!isDrawMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.3 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              bottom: 8,
              right: 12,
              fontSize: 11,
              fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
              color: '#fff',
              pointerEvents: 'none',
              userSelect: 'none',
              zIndex: 9999,
              textShadow: '0 1px 3px rgba(0,0,0,0.5)',
            }}
          >
            Havruta — ⌘\ to draw
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
