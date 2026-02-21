// Chat handler: processes direct text messages from user to Claude (with screenshot)

import { CLAUDE_MODELS } from '../../shared/constants'
import { callClaudeVision, callClaudeText } from '../claude/client'
import { CHAT_SYSTEM_PROMPT } from '../claude/prompts'
import { worldModel } from '../world-model/manager'
import { captureDesktop } from '../screen-capture'
import { enrichContext, storeInteraction } from '../memory/memory-service'
import { resolveAnalystAction, type ResolveResult } from '../annotation/resolver'
import type { ChatMessage, AnalystAction } from '../../shared/types'

function extractJSON(raw: string): any {
  let cleaned = raw.trim()
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '')
  return JSON.parse(cleaned)
}

export interface ChatResult {
  reply: ChatMessage
  annotationResult?: ResolveResult
  sessionIntent?: string
}

export async function handleChatMessage(userText: string): Promise<ChatResult> {
  const contextSummary = worldModel.getContextSummary()
  const memoryContext = await enrichContext(userText)
  const existingAnnotations = worldModel.formatExistingAnnotations()

  const prompt = [
    userText,
    contextSummary ? `\n\nCurrent screen context:\n${contextSummary}` : '',
    memoryContext,
    existingAnnotations,
  ].filter(Boolean).join('\n')

  let response: string

  const screenshot = await captureDesktop()
  if (screenshot) {
    const sharp = (await import('sharp')).default
    const rawPng = screenshot.toPNG()
    const resized = await sharp(rawPng)
      .resize({ width: 1920, height: 1080, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 70 })
      .toBuffer()
    const screenshotBase64 = resized.toString('base64')

    response = await callClaudeVision({
      model: CLAUDE_MODELS.analyst,
      systemPrompt: CHAT_SYSTEM_PROMPT,
      imageBase64: screenshotBase64,
      userText: prompt,
      maxTokens: 1024,
      mediaType: 'image/jpeg',
    })
  } else {
    response = await callClaudeText({
      model: CLAUDE_MODELS.analyst,
      systemPrompt: CHAT_SYSTEM_PROMPT,
      userText: prompt,
      maxTokens: 1024,
    })
  }

  let reply = response
  let annotationResult: ResolveResult | undefined
  let sessionIntent: string | undefined

  try {
    const parsed = extractJSON(response)

    reply = parsed.reply || response

    if (parsed.sessionIntent) {
      sessionIntent = parsed.sessionIntent
      worldModel.setSessionIntent(sessionIntent)
    }

    if (parsed.annotation && parsed.annotation.action === 'new_annotation') {
      const analystAction: AnalystAction = {
        action: 'new_annotation',
        content: parsed.annotation.content || '',
        importance: parsed.annotation.importance ?? 0.7,
        confidence: parsed.annotation.confidence ?? 0.7,
        category: parsed.annotation.category ?? 'insight',
        urgency: parsed.annotation.urgency,
        anchorText: parsed.annotation.anchorText,
        anchorWindow: parsed.annotation.anchorWindow,
      }
      annotationResult = resolveAnalystAction(analystAction, 'chat_message', 'analyst')
    }
  } catch {
    // Response wasn't valid JSON — use raw text as reply
  }

  const replyMessage: ChatMessage = {
    id: `chat-reply-${Date.now()}`,
    role: 'claude',
    content: reply,
    timestamp: Date.now(),
    annotationIds: annotationResult?.annotation ? [annotationResult.annotation.id] : undefined,
  }

  await storeInteraction('chat_message', userText, reply)

  return { reply: replyMessage, annotationResult, sessionIntent }
}
