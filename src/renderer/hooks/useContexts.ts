// Hook: manages window context state for multi-window annotation layers

import { useState, useEffect, useCallback } from 'react'
import type { WindowContext } from '../../shared/types'

export function useContexts() {
  const [contexts, setContexts] = useState<WindowContext[]>([])
  const [focusedContextId, setFocusedContextId] = useState<string | null>(null)

  useEffect(() => {
    window.api.onContextUpdate((event) => {
      setContexts(event.contexts)
      if (event.focusedContextId !== undefined) {
        setFocusedContextId(event.focusedContextId)
      }
    })
  }, [])

  const setFocused = useCallback((contextId: string | null) => {
    setFocusedContextId(contextId)
    window.api.setFocusedContext(contextId)
  }, [])

  return { contexts, focusedContextId, setFocusedContext: setFocused }
}
