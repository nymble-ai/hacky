// Hook: manages annotation state (user + Claude) and thinking indicators
// Supports new, update, and no_change responses from the analyst

import { useState, useEffect, useCallback } from 'react'
import type { ClaudeAnnotation, ThinkingEvent, CascadeTier } from '../../shared/types'

interface ThinkingState {
  active: boolean
  tier: CascadeTier | null
  position: { x: number; y: number } | null
}

export function useAnnotations() {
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
              ? { ...a, content: event.annotation!.content, importance: event.annotation!.importance }
              : a
          )
        )
      }
      // 'no_change' — do nothing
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
    // Notify main process so it removes from Claude's context
    window.api.dismissAnnotation?.(id)
  }, [])

  return { annotations, thinking, dismissAnnotation }
}
