// Havruta root component: orchestrates glass mode, drawing surface, and annotations

import { AnimatePresence } from 'framer-motion'
import Glass from './components/Glass'
import ModeIndicator from './components/ModeIndicator'
import ThinkingIndicator from './components/ThinkingIndicator'
import ClaudeAnnotationView from './components/ClaudeAnnotation'
import { useGlassMode } from './hooks/useGlassMode'
import { useAnnotations } from './hooks/useAnnotations'

export default function App() {
  const { mode, currentTool } = useGlassMode()
  const { annotations, thinking, dismissAnnotation } = useAnnotations()

  return (
    <div
      className={mode === 'draw' ? 'glass-draw-mode' : 'glass-interact-mode'}
      style={{
        width: '100vw',
        height: '100vh',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Glass mode={mode} currentTool={currentTool} />

      <ModeIndicator mode={mode} currentTool={currentTool} />

      <ThinkingIndicator
        active={thinking.active}
        tier={thinking.tier}
        position={thinking.position}
      />

      <AnimatePresence>
        {annotations.map((annotation) => (
          <ClaudeAnnotationView
            key={annotation.id}
            annotation={annotation}
            onDismiss={dismissAnnotation}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}
