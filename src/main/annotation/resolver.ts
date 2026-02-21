// Annotation resolver: creates full ClaudeAnnotation objects from analyst output

import { screen } from 'electron'
import { resolveAnchor } from './placement'
import { worldModel } from '../world-model/manager'
import { CONFIDENCE } from '../../shared/constants'
import type {
  AnalystAction,
  AnnotationTrigger,
  AnnotationCategory,
  BoundingBox,
  ClaudeAnnotation,
  ChatMessage,
  CascadeTier,
} from '../../shared/types'

let annotationCounter = 0

function nextAnnotationId(tier: CascadeTier): string {
  return `claude-${tier}-${++annotationCounter}-${Date.now()}`
}

function fallbackPosition(gestureBbox?: BoundingBox): { x: number; y: number } {
  if (!gestureBbox) {
    const display = screen.getPrimaryDisplay()
    return { x: display.workAreaSize.width / 2 - 140, y: 100 }
  }

  const display = screen.getPrimaryDisplay()
  const { width: screenW, height: screenH } = display.workAreaSize
  const annotationWidth = 280
  const annotationHeight = 100

  let x = gestureBbox.x + gestureBbox.width + 30
  let y = gestureBbox.y

  if (x + annotationWidth > screenW) x = gestureBbox.x - annotationWidth - 30
  if (x < 10) { x = gestureBbox.x; y = gestureBbox.y - annotationHeight - 20 }
  if (y < 10) y = gestureBbox.y + gestureBbox.height + 20
  if (y + annotationHeight > screenH) y = screenH - annotationHeight - 10

  return { x, y }
}

export interface ResolveResult {
  type: 'annotation' | 'chat_clarification' | 'no_change'
  annotation?: ClaudeAnnotation
  chatMessage?: ChatMessage
  reason?: string
}

export function resolveAnalystAction(
  action: AnalystAction,
  trigger: AnnotationTrigger,
  tier: CascadeTier = 'analyst',
  gestureBbox?: BoundingBox,
  gestureGroupId?: string
): ResolveResult {
  if (action.action === 'no_change') {
    return { type: 'no_change', reason: action.reason }
  }

  if (action.action === 'clarification_needed') {
    const msg: ChatMessage = {
      id: `chat-clarify-${Date.now()}`,
      role: 'claude',
      content: action.question,
      timestamp: Date.now(),
    }
    return { type: 'chat_clarification', chatMessage: msg }
  }

  if (action.action === 'update_annotation') {
    const existing = worldModel.getAnnotation(action.annotationId)
    if (existing) {
      worldModel.updateAnnotation(action.annotationId, {
        content: action.content,
        importance: action.importance,
        confidence: action.confidence,
        category: action.category,
      })
      return { type: 'annotation', annotation: { ...existing, content: action.content, importance: action.importance, confidence: action.confidence, category: action.category } }
    }
  }

  // new_annotation
  const newAction = action as Extract<AnalystAction, { action: 'new_annotation' }>
  const confidence = newAction.confidence ?? 0.7
  const category: AnnotationCategory = newAction.category ?? 'insight'

  if (confidence < CONFIDENCE.askInChat) {
    const msg: ChatMessage = {
      id: `chat-lowconf-${Date.now()}`,
      role: 'claude',
      content: newAction.content,
      timestamp: Date.now(),
    }
    return { type: 'chat_clarification', chatMessage: msg }
  }

  let position = fallbackPosition(gestureBbox)

  if (newAction.anchorText) {
    const resolved = resolveAnchor(
      newAction.anchorText,
      newAction.anchorWindow,
      worldModel.getTextMap(),
      worldModel.getAnnotationsArray()
    )
    if (resolved) {
      position = { x: resolved.x, y: resolved.y }
    }
  }

  const now = Date.now()
  const annotation: ClaudeAnnotation = {
    id: nextAnnotationId(tier),
    tier,
    content: newAction.content,
    position,
    importance: newAction.importance,
    createdAt: now,
    updatedAt: now,
    triggeredAt: now,
    trigger,
    parentAnnotationId: newAction.parentAnnotationId,
    gestureGroupId,
    confidence,
    category,
    contextIds: newAction.anchorWindows ?? (newAction.anchorWindow ? [newAction.anchorWindow] : []),
    anchorText: newAction.anchorText,
    anchorWindow: newAction.anchorWindow ?? newAction.anchorWindows?.[0],
    relatedAnnotationIds: newAction.relatedAnnotationIds ?? [],
    userReaction: 'none',
    status: 'active',
    urgency: newAction.urgency ?? 'normal',
    memoryIds: [],
  }

  worldModel.addAnnotation(annotation)
  return { type: 'annotation', annotation }
}
