// Hook: manages annotation state (user + Claude) and thinking indicators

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
      setAnnotations((prev) => [...prev, event.annotation])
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
  }, [])

  return { annotations, thinking, dismissAnnotation }
}
