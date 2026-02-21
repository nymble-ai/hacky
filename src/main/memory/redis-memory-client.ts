// HTTP client for the Redis Agent Memory Server REST API (localhost:8000)

import { MEMORY } from '../../shared/constants'

export async function memoryHealthCheck(): Promise<boolean> {
  try {
    const res = await fetch(`${MEMORY.serverUrl}/docs`, { signal: AbortSignal.timeout(2000) })
    return res.ok
  } catch {
    return false
  }
}

export async function getOrCreateWorkingMemory(sessionId: string): Promise<any> {
  try {
    const res = await fetch(`${MEMORY.serverUrl}/v1/working-memory/${sessionId}`, {
      signal: AbortSignal.timeout(3000),
    })
    if (res.status === 404) {
      return { messages: [], created: true }
    }
    if (!res.ok) return null
    return await res.json()
  } catch (err) {
    console.warn('[memory] Failed to get working memory:', err)
    return null
  }
}

export async function setWorkingMemory(
  sessionId: string,
  messages: Array<{ role: string; content: string }>,
  userId?: string
): Promise<boolean> {
  try {
    const body: any = {
      messages,
      session_id: sessionId,
    }
    if (userId) body.user_id = userId

    const res = await fetch(`${MEMORY.serverUrl}/v1/working-memory/${sessionId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    })
    return res.ok
  } catch (err) {
    console.warn('[memory] Failed to set working memory:', err)
    return false
  }
}

export async function searchLongTermMemory(
  query: string,
  filters?: Record<string, any>,
  limit: number = 5
): Promise<Array<{ text: string; topics?: string[]; entities?: string[]; relevance_score?: number }>> {
  try {
    const body: any = { text: query, limit }
    if (filters) body.filters = filters

    const res = await fetch(`${MEMORY.serverUrl}/v1/long-term-memory/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return []
    const data = await res.json()
    return data?.memories ?? []
  } catch (err) {
    console.warn('[memory] Failed to search long-term memory:', err)
    return []
  }
}

export async function createLongTermMemories(
  memories: Array<{
    text: string
    memory_type?: string
    topics?: string[]
    entities?: string[]
    user_id?: string
    namespace?: string
  }>
): Promise<boolean> {
  try {
    const res = await fetch(`${MEMORY.serverUrl}/v1/long-term-memory`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memories }),
      signal: AbortSignal.timeout(5000),
    })
    return res.ok
  } catch (err) {
    console.warn('[memory] Failed to create long-term memories:', err)
    return false
  }
}

export async function getMemoryPrompt(
  query: string,
  sessionId: string,
  longTermSearch?: { text: string; limit?: number; user_id?: string }
): Promise<{ messages: Array<{ role: string; content: string }> } | null> {
  try {
    const body: any = {
      query,
      session: { session_id: sessionId },
    }
    if (longTermSearch) body.long_term_search = longTermSearch

    const res = await fetch(`${MEMORY.serverUrl}/v1/memory/prompt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return null
    return await res.json()
  } catch (err) {
    console.warn('[memory] Failed to get memory prompt:', err)
    return null
  }
}

export async function deleteLongTermMemory(memoryId: string): Promise<boolean> {
  try {
    const res = await fetch(`${MEMORY.serverUrl}/v1/long-term-memory/${memoryId}`, {
      method: 'DELETE',
      signal: AbortSignal.timeout(3000),
    })
    return res.ok
  } catch (err) {
    console.warn('[memory] Failed to delete memory:', err)
    return false
  }
}
