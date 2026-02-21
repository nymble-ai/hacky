// Screenpipe poller: periodically fetches OCR data and feeds the World Model

import { SCREENPIPE } from '../../shared/constants'
import { screenpipeHealthCheck, getLatestOCR } from './client'
import type { ScreenpipeOCRResult } from './client'

export type OCRUpdateCallback = (results: ScreenpipeOCRResult[]) => void

let pollTimer: ReturnType<typeof setInterval> | null = null
let running = false
let lastTimestamp = ''
let pollCount = 0

export async function startScreenpipePoller(onUpdate: OCRUpdateCallback): Promise<boolean> {
  const healthy = await screenpipeHealthCheck()
  if (!healthy) {
    console.error('[screenpipe] NOT RUNNING — screen intelligence disabled. Start Screenpipe with: screenpipe --disable-audio --port 3030')
    return false
  }

  console.log('[screenpipe] Connected, starting poller')
  running = true

  const poll = async () => {
    if (!running) return
    pollCount++

    try {
      const results = await getLatestOCR(3)

      if (results.length === 0) {
        if (pollCount % 10 === 0) {
          console.warn(`[screenpipe] No OCR data after ${pollCount} polls — Screenpipe may not be capturing`)
        }
        return
      }

      const newResults = lastTimestamp
        ? results.filter((r) => r.timestamp > lastTimestamp)
        : results

      if (newResults.length > 0) {
        lastTimestamp = results[0].timestamp
        console.log(`[screenpipe] ${newResults.length} new OCR result(s) — app: ${newResults[0].appName}, window: "${newResults[0].windowName}", text: ${newResults[0].text.length} chars`)
        onUpdate(newResults)
      }
    } catch (err) {
      console.error('[screenpipe] Poll error:', err)
    }
  }

  pollTimer = setInterval(poll, SCREENPIPE.pollIntervalMs)
  await poll()
  return true
}

export function stopScreenpipePoller(): void {
  running = false
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  console.log('[screenpipe] Poller stopped')
}

export function isScreenpipeRunning(): boolean {
  return running
}
