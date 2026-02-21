// Havruta root component: orchestrates glass mode, drawing surface, annotations, chat, and contexts

import { useState, useCallback } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Glass from './components/Glass'
import ModeIndicator from './components/ModeIndicator'
import ThinkingIndicator from './components/ThinkingIndicator'
import ClaudeAnnotationView from './components/ClaudeAnnotation'
import ChatBar from './components/ChatBar'
import ContextNavigator from './components/ContextNavigator'
import { useGlassMode } from './hooks/useGlassMode'
import { useAnnotations } from './hooks/useAnnotations'
import { useContexts } from './hooks/useContexts'

export default function App() {
  const { mode, currentTool } = useGlassMode()
  const { contexts, focusedContextId, setFocusedContext } = useContexts()
  const { annotations, thinking, dismissAnnotation, isAnnotationFocused } = useAnnotations(focusedContextId)
  const [isClaudeFocused, setIsClaudeFocused] = useState(false)

  const handleFocusChange = useCallback((focused: boolean) => {
    setIsClaudeFocused(focused)
  }, [])

  const annotationOpacity = isClaudeFocused ? 0.15 : 1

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

      {/* Focus-mode dim overlay */}
      <AnimatePresence>
        {isClaudeFocused && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.35)',
              pointerEvents: 'none',
              zIndex: 10000,
            }}
          />
        )}
      </AnimatePresence>

      <div style={{ opacity: annotationOpacity, transition: 'opacity 0.2s ease' }}>
        <AnimatePresence>
          {annotations.map((annotation) => (
            <ClaudeAnnotationView
              key={annotation.id}
              annotation={annotation}
              onDismiss={dismissAnnotation}
              isFocused={isAnnotationFocused(annotation)}
            />
          ))}
        </AnimatePresence>
      </div>

      <ChatBar
        onFocusChange={handleFocusChange}
        annotations={annotations}
        sessionSummary=""
      />

      <ContextNavigator
        contexts={contexts}
        focusedContextId={focusedContextId}
        onFocusContext={setFocusedContext}
      />
    </div>
  )
}
