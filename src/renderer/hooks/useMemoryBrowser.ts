// Hook: manages memory browsing — search, results, delete

import { useState, useEffect, useCallback } from 'react'
import type { MemoryResult } from '../../shared/types'

export function useMemoryBrowser(active: boolean) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<MemoryResult[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    window.api.onMemoryResults((r) => {
      setResults(r)
      setLoading(false)
    })
  }, [])

  useEffect(() => {
    if (active) {
      setLoading(true)
      window.api.searchMemories(query)
    }
  }, [active, query])

  const search = useCallback((q: string) => {
    setQuery(q)
    setLoading(true)
    window.api.searchMemories(q)
  }, [])

  const deleteMemory = useCallback((id: string) => {
    window.api.deleteMemory(id)
    setResults((prev) => prev.filter((m) => m.id !== id))
  }, [])

  return { query, results, loading, search, deleteMemory }
}
