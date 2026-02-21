// Thinking indicator: pulsing ring animation while Claude processes a gesture

import { motion, AnimatePresence } from 'framer-motion'
import { COLORS, TIMING } from '../../shared/constants'
import type { CascadeTier } from '../../shared/types'

interface ThinkingIndicatorProps {
  active: boolean
  tier: CascadeTier | null
  position: { x: number; y: number } | null
}

export default function ThinkingIndicator({ active, tier, position }: ThinkingIndicatorProps) {
  if (!position) return null

  const isWatcher = tier === 'watcher'
  const size = isWatcher ? 16 : 24
  const color = isWatcher ? COLORS.watcherPulse : COLORS.analystShimmer

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key={`thinking-${tier}`}
          initial={{ opacity: 0, scale: 0.3 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.3 }}
          transition={{ duration: 0.2 }}
          style={{
            position: 'fixed',
            left: position.x - size / 2,
            top: position.y - size / 2,
            width: size,
            height: size,
            pointerEvents: 'none',
            zIndex: 10000,
          }}
        >
          {/* Expanding ring pulse — "raindrop on glass" */}
          <motion.div
            animate={{
              scale: [1, 2.5, 1],
              opacity: [0.8, 0, 0.8],
            }}
            transition={{
              duration: TIMING.thinkingPulseMs / 1000,
              repeat: Infinity,
              ease: 'easeOut',
            }}
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              border: `2px solid ${color}`,
              position: 'absolute',
            }}
          />

          {/* Center dot */}
          <motion.div
            animate={{
              scale: [0.8, 1.1, 0.8],
              opacity: [0.6, 1, 0.6],
            }}
            transition={{
              duration: TIMING.thinkingPulseMs / 1000,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: color,
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
            }}
          />

          {/* Label for analyst */}
          {!isWatcher && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.7 }}
              style={{
                position: 'absolute',
                top: size + 4,
                left: '50%',
                transform: 'translateX(-50%)',
                whiteSpace: 'nowrap',
                fontSize: 11,
                fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
                color: COLORS.claudeAnnotation,
                textShadow: '0 1px 3px rgba(0,0,0,0.5)',
              }}
            >
              Examining…
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
