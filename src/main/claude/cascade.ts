// Intelligence cascade: Watcher -> Analyst -> Thinker routing layer

import { screen } from 'electron'
import { CLAUDE_MODELS } from '../../shared/constants'
import { callClaudeVision } from './client'
import { WATCHER_PROMPT, ANALYST_PROMPT, THINKER_PROMPT } from './prompts'
import type { CascadeTier, BoundingBox, ClaudeAnnotation, AnalystAction } from '../../shared/types'

interface CascadeConfig {
  model: string
  systemPrompt: string
}

const cascadeConfig: Record<CascadeTier, CascadeConfig> = {
  watcher: { model: CLAUDE_MODELS.watcher, systemPrompt: WATCHER_PROMPT },
  analyst: { model: CLAUDE_MODELS.analyst, systemPrompt: ANALYST_PROMPT },
  thinker: { model: CLAUDE_MODELS.thinker, systemPrompt: THINKER_PROMPT },
}

function extractJSON(raw: string): any {
  // Strip markdown code fences if present
  let cleaned = raw.trim()
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '')
  return JSON.parse(cleaned)
}

interface WatcherResult {
  noticed: string
  escalate: boolean
  reason?: string
}

export async function runWatcher(imageBase64: string, context?: string): Promise<WatcherResult> {
  const config = cascadeConfig.watcher
  const response = await callClaudeVision({
    model: config.model,
    systemPrompt: config.systemPrompt,
    imageBase64,
    userText: context,
    maxTokens: 256,
  })

  try {
    return extractJSON(response) as WatcherResult
  } catch {
    return { noticed: response, escalate: true, reason: 'Could not parse watcher response' }
  }
}

export async function runAnalyst(
  imageBase64: string,
  context?: string,
): Promise<AnalystAction> {
  const config = cascadeConfig.analyst

  const response = await callClaudeVision({
    model: config.model,
    systemPrompt: config.systemPrompt,
    imageBase64,
    userText: context,
    maxTokens: 1024,
  })

  try {
    const parsed = extractJSON(response)
    if (parsed.action === 'no_change') {
      return { action: 'no_change', reason: parsed.reason || 'No significant change' }
    }
    if (parsed.action === 'update_annotation' && parsed.annotationId) {
      return {
        action: 'update_annotation',
        annotationId: parsed.annotationId,
        content: parsed.content || '',
        importance: parsed.importance ?? 0.7,
      }
    }
    return {
      action: 'new_annotation',
      content: parsed.content || '',
      importance: parsed.importance ?? 0.7,
    }
  } catch {
    // Fallback: use raw response but clean it up
    const cleaned = response.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim()
    return { action: 'new_annotation', content: cleaned, importance: 0.7 }
  }
}

export async function runThinker(imageBase64: string, context?: string): Promise<string> {
  const config = cascadeConfig.thinker
  return callClaudeVision({
    model: config.model,
    systemPrompt: config.systemPrompt,
    imageBase64,
    userText: context,
    maxTokens: 2048,
  })
}

let annotationCounter = 0

export function createAnnotationFromResponse(
  content: string,
  gestureBbox: BoundingBox,
  tier: CascadeTier,
  gestureGroupId?: string,
  importance: number = 0.7
): ClaudeAnnotation {
  annotationCounter++

  const display = screen.getPrimaryDisplay()
  const { width: screenW, height: screenH } = display.workAreaSize

  let x = gestureBbox.x + gestureBbox.width + 30
  let y = gestureBbox.y

  const annotationWidth = 280
  const annotationHeight = 100

  if (x + annotationWidth > screenW) {
    x = gestureBbox.x - annotationWidth - 30
  }
  if (x < 10) {
    x = gestureBbox.x
    y = gestureBbox.y - annotationHeight - 20
  }
  if (y < 10) {
    y = gestureBbox.y + gestureBbox.height + 20
  }
  if (y + annotationHeight > screenH) {
    y = screenH - annotationHeight - 10
  }

  return {
    id: `claude-${tier}-${annotationCounter}-${Date.now()}`,
    tier,
    content,
    position: { x, y },
    importance,
    createdAt: Date.now(),
    gestureGroupId,
  }
}
