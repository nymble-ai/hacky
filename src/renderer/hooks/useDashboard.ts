// Hook: manages dashboard state — watcher log and system status

import { useState, useEffect, useRef } from 'react'
import type { WatcherLogEntry, DashboardStatus } from '../../shared/types'

export function useDashboard(active: boolean) {
  const [watcherLog, setWatcherLog] = useState<WatcherLogEntry[]>([])
  const [status, setStatus] = useState<DashboardStatus | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    window.api.onWatcherLog((entry) => {
      setWatcherLog((prev) => [...prev.slice(-99), entry])
    })

    window.api.onDashboardStatus((s) => {
      setStatus(s)
    })
  }, [])

  useEffect(() => {
    if (active) {
      window.api.requestDashboardStatus()
      pollRef.current = setInterval(() => {
        window.api.requestDashboardStatus()
      }, 2000)
    }
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current)
        pollRef.current = null
      }
    }
  }, [active])

  return { watcherLog, status }
}
