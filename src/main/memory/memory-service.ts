// Memory service: Havruta-specific wrapper around Redis Agent Memory Server

import { MEMORY } from '../../shared/constants'
import {
  memoryHealthCheck,
  setWorkingMemory,
  searchLongTermMemory,
  createLongTermMemories,
  getMemoryPrompt,
} from './redis-memory-client'

let available = false
let sessionId = `havruta-${Date.now()}`

export function getSessionId(): string {
  return sessionId
}

export async function initMemoryService(): Promise<boolean> {
  available = await memoryHealthCheck()
  if (available) {
    console.log('[memory] Redis Agent Memory Server connected')
  } else {
    console.warn('[memory] Redis Agent Memory Server not available — running without persistent memory')
  }
  return available
}

export function isMemoryAvailable(): boolean {
  return available
}

export async function enrichContext(query: string): Promise<string> {
  if (!available) return ''

  const memories = await searchLongTermMemory(
    query,
    { user_id: { eq: MEMORY.userId } },
    5
  )

  if (memories.length === 0) return ''

  const lines = memories.map((m) => `- ${m.text}`)
  return `\n\nRelevant memories from past sessions:\n${lines.join('\n')}`
}

export async function storeInteraction(
  trigger: string,
  userInput: string,
  claudeResponse: string
): Promise<void> {
  if (!available) return

  const messages = [
    { role: 'user', content: `[${trigger}] ${userInput}` },
    { role: 'assistant', content: claudeResponse },
  ]

  await setWorkingMemory(sessionId, messages, MEMORY.userId)
}

export async function storeObservation(
  observation: string,
  topics: string[],
  entities: string[]
): Promise<void> {
  if (!available) return

  await createLongTermMemories([
    {
      text: observation,
      memory_type: 'semantic',
      topics,
      entities,
      user_id: MEMORY.userId,
      namespace: MEMORY.namespace,
    },
  ])
}

export async function searchRelevantMemories(query: string, limit: number = 5): Promise<string[]> {
  if (!available) return []
  const results = await searchLongTermMemory(query, { user_id: { eq: MEMORY.userId } }, limit)
  return results.map((m) => m.text)
}

export async function onSessionStart(): Promise<string | null> {
  if (!available) return null

  const memories = await searchLongTermMemory(
    'recent user activity and context',
    { user_id: { eq: MEMORY.userId } },
    3
  )

  if (memories.length === 0) return null

  const summary = memories.map((m) => m.text).join('. ')
  return `Welcome back! From your previous sessions: ${summary}`
}
