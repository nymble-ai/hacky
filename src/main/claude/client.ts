// Claude API client wrapper: vision, text-only, and streaming

import Anthropic from '@anthropic-ai/sdk'

let client: Anthropic | null = null

export function getClaudeClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY environment variable is not set')
    }
    client = new Anthropic({ apiKey })
  }
  return client
}

export interface ClaudeVisionRequest {
  model: string
  systemPrompt: string
  imageBase64: string
  userText?: string
  maxTokens?: number
  mediaType?: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif'
}

export async function callClaudeVision(request: ClaudeVisionRequest): Promise<string> {
  const anthropic = getClaudeClient()

  const userContent: Anthropic.Messages.ContentBlockParam[] = [
    {
      type: 'image',
      source: {
        type: 'base64',
        media_type: request.mediaType ?? 'image/png',
        data: request.imageBase64,
      },
    },
  ]

  if (request.userText) {
    userContent.push({ type: 'text', text: request.userText })
  }

  const response = await anthropic.messages.create({
    model: request.model,
    max_tokens: request.maxTokens ?? 1024,
    system: request.systemPrompt,
    messages: [
      {
        role: 'user',
        content: userContent,
      },
    ],
  })

  const textBlock = response.content.find((block) => block.type === 'text')
  return textBlock?.text ?? ''
}

export interface ClaudeTextRequest {
  model: string
  systemPrompt: string
  userText: string
  maxTokens?: number
}

export async function callClaudeText(request: ClaudeTextRequest): Promise<string> {
  const anthropic = getClaudeClient()

  const response = await anthropic.messages.create({
    model: request.model,
    max_tokens: request.maxTokens ?? 1024,
    system: request.systemPrompt,
    messages: [
      {
        role: 'user',
        content: request.userText,
      },
    ],
  })

  const textBlock = response.content.find((block) => block.type === 'text')
  return textBlock?.text ?? ''
}

export async function callClaudeVisionStreaming(
  request: ClaudeVisionRequest,
  onText: (text: string) => void
): Promise<string> {
  const anthropic = getClaudeClient()

  const userContent: Anthropic.Messages.ContentBlockParam[] = [
    {
      type: 'image',
      source: {
        type: 'base64',
        media_type: 'image/png',
        data: request.imageBase64,
      },
    },
  ]

  if (request.userText) {
    userContent.push({ type: 'text', text: request.userText })
  }

  const stream = anthropic.messages.stream({
    model: request.model,
    max_tokens: request.maxTokens ?? 1024,
    system: request.systemPrompt,
    messages: [
      {
        role: 'user',
        content: userContent,
      },
    ],
  })

  let fullText = ''

  stream.on('text', (text) => {
    fullText += text
    onText(fullText)
  })

  await stream.finalMessage()
  return fullText
}
