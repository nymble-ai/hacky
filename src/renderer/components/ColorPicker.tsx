// Collapsible color picker: single dot that expands to a row of color swatches

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const COLOR_HEX: Record<string, string> = {
  yellow: '#F59E0B',
  orange: '#F97316',
  red: '#EF4444',
  white: '#FFFFFF',
  'light-blue': '#38BDF8',
  'light-green': '#4ADE80',
}

interface ColorPickerProps {
  colors: readonly string[]
  activeIndex: number
  onSelect: (index: number) => void
}

export default function ColorPicker({ colors, activeIndex, onSelect }: ColorPickerProps) {
  const [expanded, setExpanded] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!expanded) return
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setExpanded(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [expanded])

  const activeColor = COLOR_HEX[colors[activeIndex]] || '#F59E0B'

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        bottom: 14,
        right: 20,
        zIndex: 99999,
        pointerEvents: 'auto',
      }}
    >
      <AnimatePresence mode="wait">
        {expanded ? (
          <motion.div
            key="expanded"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15 }}
            style={{
              display: 'flex',
              gap: 6,
              padding: '6px 10px',
              borderRadius: 16,
              background: 'rgba(0,0,0,0.6)',
              backdropFilter: 'blur(12px)',
              alignItems: 'center',
            }}
          >
            {colors.map((c, i) => (
              <motion.div
                key={c}
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => { onSelect(i); setExpanded(false) }}
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: COLOR_HEX[c] || '#fff',
                  border: i === activeIndex ? '2.5px solid white' : '2px solid rgba(255,255,255,0.2)',
                  cursor: 'pointer',
                  boxShadow: i === activeIndex ? '0 0 8px ' + (COLOR_HEX[c] || '#fff') + '80' : 'none',
                }}
                title={c + ' (Shift+' + (i + 1) + ')'}
              />
            ))}
            <span style={{
              color: 'rgba(255,255,255,0.4)',
              fontSize: 9,
              marginLeft: 2,
              fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
              whiteSpace: 'nowrap',
            }}>
              C to cycle
            </span>
          </motion.div>
        ) : (
          <motion.div
            key="collapsed"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15 }}
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setExpanded(true)}
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: activeColor,
              border: '2.5px solid rgba(255,255,255,0.5)',
              cursor: 'pointer',
              boxShadow: '0 0 10px ' + activeColor + '60, 0 2px 8px rgba(0,0,0,0.3)',
            }}
            title="Pick color (C to cycle)"
          />
        )}
      </AnimatePresence>
    </div>
  )
}
