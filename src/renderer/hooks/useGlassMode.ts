// Hook: tracks glass mode (interact-through vs draw) via IPC

import { useState, useEffect } from 'react'
import type { GlassMode, DrawTool } from '../../shared/types'

export function useGlassMode() {
  const [mode, setMode] = useState<GlassMode>('interact-through')
  const [currentTool, setCurrentTool] = useState<DrawTool>('draw')

  useEffect(() => {
    window.api.onModeChange((event) => {
      setMode(event.mode)
    })
  }, [])

  // Keyboard shortcuts for tool switching (only active in draw mode)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (mode !== 'draw') return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      switch (e.key.toLowerCase()) {
        case 'd':
          setCurrentTool('draw')
          break
        case 'a':
          setCurrentTool('arrow')
          break
        case 'n':
          setCurrentTool('note')
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mode])

  return { mode, currentTool, setCurrentTool }
}
