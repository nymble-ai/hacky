// Hook: manages annotation state with context-based filtering and thinking indicators

import { useState, useEffect, useCallback } from 'react'
import type { ClaudeAnnotation, ThinkingEvent, CascadeTier } from '../../shared/types'

interface ThinkingState {
  active: boolean
  tier: CascadeTier | null
  position: { x: number; y: number } | null
}

export function useAnnotations(focusedContextId: string | null) {
  const [annotations, setAnnotations] = useState<ClaudeAnnotation[]>([])
  const [thinking, setThinking] = useState<ThinkingState>({
    active: false,
    tier: null,
    position: null,
  })

  useEffect(() => {
    window.api.onClaudeResponse((event) => {
      if (event.type === 'new' && event.annotation) {
        setAnnotations((prev) => [...prev, event.annotation!])
      } else if (event.type === 'update' && event.updateId && event.annotation) {
        setAnnotations((prev) =>
          prev.map((a) =>
            a.id === event.updateId
              ? { ...a, ...event.annotation!, id: a.id }
              : a
          )
        )
      }
      setThinking({ active: false, tier: null, position: null })
    })

    window.api.onThinkingChange((event: ThinkingEvent) => {
      setThinking({
        active: event.active,
        tier: event.tier,
        position: event.position ?? null,
      })
    })
  }, [])

  const dismissAnnotation = useCallback((id: string) => {
    setAnnotations((prev) => prev.filter((a) => a.id !== id))
    window.api.dismissAnnotation(id)
  }, [])

  const isAnnotationFocused = useCallback((annotation: ClaudeAnnotation): boolean => {
    if (!focusedContextId) return true
    return annotation.contextId === focusedContextId
  }, [focusedContextId])

  return { annotations, thinking, dismissAnnotation, isAnnotationFocused }
}
