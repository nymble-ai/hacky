// Screenpipe poller: periodically fetches OCR data and feeds the World Model

import { SCREENPIPE } from '../../shared/constants'
import { screenpipeHealthCheck, getLatestFrame, getFrameOCR } from './client'
import type { ScreenpipeOCREntry, ScreenpipeFrame } from './client'

export type OCRUpdateCallback = (
  entries: Array<ScreenpipeOCREntry & { windowId: string }>,
  windows: Map<string, { appName: string; windowTitle: string }>
) => void

let pollTimer: ReturnType<typeof setInterval> | null = null
let running = false
let lastFrameId = -1

export async function startScreenpipePoller(onUpdate: OCRUpdateCallback): Promise<boolean> {
  const healthy = await screenpipeHealthCheck()
  if (!healthy) {
    console.warn('[screenpipe] Not running — falling back to gesture-only mode')
    return false
  }

  console.log('[screenpipe] Connected, starting poller')
  running = true

  const poll = async () => {
    if (!running) return

    try {
      const frame = await getLatestFrame()
      if (!frame || frame.frameId === lastFrameId) return
      lastFrameId = frame.frameId

      const ocrEntries = await getFrameOCR(frame.frameId)
      if (ocrEntries.length === 0) return

      const windowId = `${frame.appName}:${frame.windowName}`
      const windows = new Map<string, { appName: string; windowTitle: string }>()
      windows.set(windowId, { appName: frame.appName, windowTitle: frame.windowName })

      const entries = ocrEntries.map((e) => ({
        ...e,
        windowId,
      }))

      onUpdate(entries, windows)
    } catch (err) {
      console.warn('[screenpipe] Poll error:', err)
    }
  }

  pollTimer = setInterval(poll, SCREENPIPE.pollIntervalMs)
  poll()
  return true
}

export function stopScreenpipePoller(): void {
  running = false
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

export function isScreenpipeRunning(): boolean {
  return running
}
