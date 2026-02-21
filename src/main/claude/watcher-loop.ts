// Watcher background loop: monitors World Model diffs and escalates to Analyst

import { CLAUDE_MODELS, WATCHER_CONFIG } from '../../shared/constants'
import { getOverlayWindow } from '../overlay-window'
import type { WatcherLogEntry } from '../../shared/types'
import { callClaudeText } from './client'
import { WATCHER_PROMPT } from './prompts'
import { worldModel } from '../world-model/manager'
import { enrichContext } from '../memory/memory-service'
import type { WorldModelDiff } from '../world-model/differ'

interface WatcherResult {
  noticed: string
  escalate: boolean
  reason?: string
  confidence: number
}

let watcherTimer: ReturnType<typeof setInterval> | null = null
let lastCallTime = 0
let running = false

export let isAnalystBusy = false

export function setAnalystBusy(busy: boolean): void {
  isAnalystBusy = busy
}

type EscalationCallback = (reason: string, diff: WorldModelDiff, confidence: number) => void
type PulseCallback = (noticed: string) => void

let onEscalate: EscalationCallback | null = null
let onPulse: PulseCallback | null = null

export function startWatcherLoop(
  escalateCallback: EscalationCallback,
  pulseCallback: PulseCallback
): void {
  onEscalate = escalateCallback
  onPulse = pulseCallback
  running = true

  watcherTimer = setInterval(async () => {
    if (!running) return
    await tick()
  }, WATCHER_CONFIG.pollIntervalMs)

  console.log('[watcher] Background loop started')
}

export function stopWatcherLoop(): void {
  running = false
  if (watcherTimer) {
    clearInterval(watcherTimer)
    watcherTimer = null
  }
}

function extractJSON(raw: string): any {
  let cleaned = raw.trim()
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '')
  return JSON.parse(cleaned)
}

async function tick(): Promise<void> {
  const now = Date.now()
  if (now - lastCallTime < WATCHER_CONFIG.minIntervalMs) return
  if (isAnalystBusy) return

  const diff = worldModel.consumeLatestDiff()
  if (!diff || !diff.isSignificant) return

  lastCallTime = now

  try {
    const contextSummary = worldModel.getContextSummary()
    const memoryContext = await enrichContext(diff.summary)
    const existingAnnotations = worldModel.formatExistingAnnotations()

    const prompt = [
      `Screen change detected: ${diff.summary}`,
      contextSummary ? `\nWorld Model:\n${contextSummary}` : '',
      memoryContext,
      existingAnnotations,
    ].filter(Boolean).join('\n')

    const response = await callClaudeText({
      model: CLAUDE_MODELS.watcher,
      systemPrompt: WATCHER_PROMPT,
      userText: prompt,
      maxTokens: 256,
    })

    let result: WatcherResult
    try {
      result = extractJSON(response)
    } catch {
      result = { noticed: response, escalate: false, confidence: 0.5 }
    }

    console.log('[watcher]', result.noticed)

    const win = getOverlayWindow()
    if (win) {
      const logEntry: WatcherLogEntry = {
        timestamp: Date.now(),
        noticed: result.noticed,
        escalated: result.escalate,
        confidence: result.confidence,
      }
      win.webContents.send('watcher-log', logEntry)
    }

    if (result.escalate && onEscalate) {
      onEscalate(result.reason ?? result.noticed, diff, result.confidence)
    } else if (onPulse) {
      onPulse(result.noticed)
    }
  } catch (err) {
    console.error('[watcher] Error in tick:', err)
  }
}
