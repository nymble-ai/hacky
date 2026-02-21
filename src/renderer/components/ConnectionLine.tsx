// ConnectionLine: animated SVG path between two points for cross-window connections

import { motion } from 'framer-motion'
import { COLORS } from '../../shared/constants'

interface ConnectionLineProps {
  from: { x: number; y: number }
  to: { x: number; y: number }
  label: string
  onDismiss?: () => void
}

export default function ConnectionLine({ from, to, label, onDismiss }: ConnectionLineProps) {
  const midX = (from.x + to.x) / 2
  const midY = (from.y + to.y) / 2
  const pathLength = Math.sqrt((to.x - from.x) ** 2 + (to.y - from.y) ** 2)

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      pointerEvents: 'none',
      zIndex: 10000,
    }}>
      <svg width="100%" height="100%" style={{ position: 'absolute', top: 0, left: 0 }}>
        <motion.line
          x1={from.x}
          y1={from.y}
          x2={to.x}
          y2={to.y}
          stroke={COLORS.claudeAnnotation}
          strokeWidth={2}
          strokeDasharray="8 4"
          strokeOpacity={0.6}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </svg>

      {/* Label at midpoint */}
      <div
        style={{
          position: 'fixed',
          left: midX,
          top: midY,
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <div style={{
          padding: '3px 8px',
          borderRadius: 6,
          background: COLORS.claudeAnnotationBg,
          backdropFilter: 'blur(8px)',
          border: `1px solid ${COLORS.claudeAnnotation}30`,
          fontSize: 10,
          color: COLORS.claudeAnnotationText,
          fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
          whiteSpace: 'nowrap',
        }}>
          {label}
        </div>

        {onDismiss && (
          <div
            onClick={onDismiss}
            style={{
              width: 16,
              height: 16,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: 9,
              color: 'rgba(255,255,255,0.5)',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = 'rgba(255,255,255,0.9)' }}
            onMouseLeave={(e) => { e.currentTarget.style.color = 'rgba(255,255,255,0.5)' }}
          >
            ✕
          </div>
        )}
      </div>
    </div>
  )
}
