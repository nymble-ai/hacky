// Screenpipe REST client: connects to local Screenpipe service for OCR data

import { SCREENPIPE } from '../../shared/constants'

export interface ScreenpipeOCRResult {
  frameId: number
  text: string
  appName: string
  windowName: string
  timestamp: string
}

export async function screenpipeHealthCheck(): Promise<boolean> {
  try {
    const res = await fetch(`${SCREENPIPE.baseUrl}/health`, { signal: AbortSignal.timeout(2000) })
    if (!res.ok) {
      console.error(`[screenpipe] Health check failed: HTTP ${res.status}`)
      return false
    }
    return true
  } catch (err) {
    console.error('[screenpipe] Health check failed — is Screenpipe running?', err)
    return false
  }
}

export async function getLatestOCR(limit: number = 5): Promise<ScreenpipeOCRResult[]> {
  const url = `${SCREENPIPE.baseUrl}/search?content_type=ocr&limit=${limit}`
  let res: Response

  try {
    res = await fetch(url, { signal: AbortSignal.timeout(5000) })
  } catch (err) {
    console.error('[screenpipe] Failed to fetch OCR data:', err)
    return []
  }

  if (!res.ok) {
    console.error(`[screenpipe] /search returned HTTP ${res.status}`)
    return []
  }

  let data: any
  try {
    data = await res.json()
  } catch (err) {
    console.error('[screenpipe] Failed to parse JSON response:', err)
    return []
  }

  const items = data?.data ?? []
  if (items.length === 0) {
    console.warn('[screenpipe] /search returned 0 results')
    return []
  }

  const results: ScreenpipeOCRResult[] = []
  for (const item of items) {
    const content = item.content ?? item
    if (!content.text || content.text.trim().length === 0) continue

    results.push({
      frameId: content.frame_id ?? 0,
      text: content.text,
      appName: content.app_name ?? 'Unknown',
      windowName: content.window_name ?? 'Unknown',
      timestamp: content.timestamp ?? new Date().toISOString(),
    })
  }

  return results
}
