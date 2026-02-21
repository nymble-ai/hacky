// Intelligence cascade: Watcher -> Analyst -> Thinker routing layer

import { CLAUDE_MODELS } from '../../shared/constants'
import { callClaudeVision, callClaudeText } from './client'
import { WATCHER_PROMPT, ANALYST_PROMPT, ANALYST_WATCHER_ESCALATION_PROMPT, THINKER_PROMPT } from './prompts'
import { worldModel } from '../world-model/manager'
import { enrichContext } from '../memory/memory-service'
import type { CascadeTier, AnalystAction, AnnotationCategory } from '../../shared/types'

export const cascadeCallCounts = { watcher: 0, analyst: 0, thinker: 0 }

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
  let cleaned = raw.trim()
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '')
  return JSON.parse(cleaned)
}

interface WatcherResult {
  noticed: string
  escalate: boolean
  reason?: string
  confidence: number
}

export async function runWatcher(imageBase64: string, context?: string): Promise<WatcherResult> {
  cascadeCallCounts.watcher++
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
    return { noticed: response, escalate: true, reason: 'Could not parse watcher response', confidence: 0.5 }
  }
}

function parseAnalystAction(parsed: any): AnalystAction {
  const confidence = parsed.confidence ?? 0.7
  const category: AnnotationCategory = parsed.category ?? 'insight'

  if (parsed.action === 'clarification_needed') {
    return {
      action: 'clarification_needed',
      question: parsed.question ?? parsed.content ?? 'Could you clarify?',
      confidence,
      context: parsed.context ?? '',
    }
  }

  if (parsed.action === 'no_change') {
    return { action: 'no_change', reason: parsed.reason || 'No significant change' }
  }

  if (parsed.action === 'update_annotation' && parsed.annotationId) {
    return {
      action: 'update_annotation',
      annotationId: parsed.annotationId,
      content: parsed.content || '',
      importance: parsed.importance ?? 0.7,
      confidence,
      category,
    }
  }

  return {
    action: 'new_annotation',
    content: parsed.content || '',
    importance: parsed.importance ?? 0.7,
    confidence,
    category,
    urgency: parsed.urgency,
    anchorText: parsed.anchorText,
    anchorWindow: parsed.anchorWindow ?? parsed.anchorWindows?.[0],
    anchorWindows: parsed.anchorWindows,
    relatedAnnotationIds: parsed.relatedAnnotationIds,
    parentAnnotationId: parsed.parentAnnotationId,
  }
}

export async function runAnalyst(
  imageBase64: string,
  context?: string,
): Promise<AnalystAction> {
  cascadeCallCounts.analyst++
  const config = cascadeConfig.analyst
  const memoryContext = await enrichContext(context ?? 'user gesture annotation')
  const existingAnnotations = worldModel.formatExistingAnnotations()

  const fullContext = [
    context ?? '',
    memoryContext,
    existingAnnotations,
  ].filter(Boolean).join('\n')

  const response = await callClaudeVision({
    model: config.model,
    systemPrompt: config.systemPrompt,
    imageBase64,
    userText: fullContext,
    maxTokens: 1024,
  })

  try {
    return parseAnalystAction(extractJSON(response))
  } catch {
    const cleaned = response.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim()
    return { action: 'new_annotation', content: cleaned, importance: 0.7, confidence: 0.6, category: 'insight' }
  }
}

export async function runAnalystFromWatcher(
  watcherReason: string,
  diffSummary: string
): Promise<AnalystAction> {
  cascadeCallCounts.analyst++
  const contextSummary = worldModel.getContextSummary()
  const memoryContext = await enrichContext(diffSummary)
  const existingAnnotations = worldModel.formatExistingAnnotations()

  const prompt = [
    `The Watcher detected a significant screen change and escalated to you.`,
    `Watcher's reason: ${watcherReason}`,
    `Change summary: ${diffSummary}`,
    contextSummary ? `\nWorld Model:\n${contextSummary}` : '',
    memoryContext,
    existingAnnotations,
  ].filter(Boolean).join('\n')

  const response = await callClaudeText({
    model: CLAUDE_MODELS.analyst,
    systemPrompt: ANALYST_WATCHER_ESCALATION_PROMPT,
    userText: prompt,
    maxTokens: 1024,
  })

  try {
    return parseAnalystAction(extractJSON(response))
  } catch {
    const cleaned = response.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim()
    return { action: 'new_annotation', content: cleaned, importance: 0.7, confidence: 0.6, category: 'insight' }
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
