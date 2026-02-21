// Intelligence cascade: Watcher -> Analyst -> Thinker routing layer
// Phase 1: all tiers route to Sonnet. Model swap is a config change.

import { CLAUDE_MODELS } from '../../shared/constants'
import { callClaudeVision, callClaudeVisionStreaming } from './client'
import { WATCHER_PROMPT, ANALYST_PROMPT, THINKER_PROMPT } from './prompts'
import type { CascadeTier, BoundingBox, ClaudeAnnotation } from '../../shared/types'

interface CascadeConfig {
  model: string
  systemPrompt: string
}

const cascadeConfig: Record<CascadeTier, CascadeConfig> = {
  watcher: { model: CLAUDE_MODELS.watcher, systemPrompt: WATCHER_PROMPT },
  analyst: { model: CLAUDE_MODELS.analyst, systemPrompt: ANALYST_PROMPT },
  thinker: { model: CLAUDE_MODELS.thinker, systemPrompt: THINKER_PROMPT },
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
    return JSON.parse(response) as WatcherResult
  } catch {
    return { noticed: response, escalate: true, reason: 'Could not parse watcher response' }
  }
}

export async function runAnalyst(
  imageBase64: string,
  context?: string,
  onProgress?: (text: string) => void
): Promise<string> {
  const config = cascadeConfig.analyst

  if (onProgress) {
    return callClaudeVisionStreaming(
      {
        model: config.model,
        systemPrompt: config.systemPrompt,
        imageBase64,
        userText: context,
        maxTokens: 1024,
      },
      onProgress
    )
  }

  return callClaudeVision({
    model: config.model,
    systemPrompt: config.systemPrompt,
    imageBase64,
    userText: context,
    maxTokens: 1024,
  })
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
  tier: CascadeTier
): ClaudeAnnotation {
  annotationCounter++

  // Phase 1 placement: offset to the right of the gesture
  const x = gestureBbox.x + gestureBbox.width + 30
  const y = gestureBbox.y + gestureBbox.height / 2

  return {
    id: `claude-${tier}-${annotationCounter}-${Date.now()}`,
    tier,
    content,
    position: { x, y },
    importance: tier === 'thinker' ? 0.9 : tier === 'analyst' ? 0.7 : 0.3,
    createdAt: Date.now(),
  }
}
