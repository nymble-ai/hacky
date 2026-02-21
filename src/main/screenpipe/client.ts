// Screenpipe REST client: connects to local Screenpipe service for OCR data

import { SCREENPIPE } from '../../shared/constants'

export interface ScreenpipeOCREntry {
  text: string
  x: number
  y: number
  width: number
  height: number
}

export interface ScreenpipeFrame {
  frameId: number
  text: string
  appName: string
  windowName: string
  timestamp: string
}

export async function screenpipeHealthCheck(): Promise<boolean> {
  try {
    const res = await fetch(`${SCREENPIPE.baseUrl}/health`, { signal: AbortSignal.timeout(2000) })
    return res.ok
  } catch {
    return false
  }
}

export async function getLatestFrame(): Promise<ScreenpipeFrame | null> {
  try {
    const res = await fetch(
      `${SCREENPIPE.baseUrl}/search?content_type=ocr&limit=1`,
      { signal: AbortSignal.timeout(3000) }
    )
    if (!res.ok) return null
    const data = await res.json()
    const items = data?.data ?? data?.results ?? []
    if (items.length === 0) return null

    const item = items[0]
    const content = item.content ?? item
    return {
      frameId: content.frame_id ?? content.frameId ?? 0,
      text: content.text ?? '',
      appName: content.app_name ?? content.appName ?? 'Unknown',
      windowName: content.window_name ?? content.windowName ?? 'Unknown',
      timestamp: content.timestamp ?? new Date().toISOString(),
    }
  } catch (err) {
    console.warn('[screenpipe] Failed to get latest frame:', err)
    return null
  }
}

export async function getFrameOCR(frameId: number): Promise<ScreenpipeOCREntry[]> {
  try {
    const res = await fetch(
      `${SCREENPIPE.baseUrl}/frames/${frameId}/ocr`,
      { signal: AbortSignal.timeout(3000) }
    )
    if (!res.ok) return []
    const data = await res.json()
    const positions = data?.text_positions ?? data?.textPositions ?? []
    return positions.map((p: any) => ({
      text: p.text ?? '',
      x: p.x ?? 0,
      y: p.y ?? 0,
      width: p.width ?? 0,
      height: p.height ?? 0,
    }))
  } catch (err) {
    console.warn('[screenpipe] Failed to get frame OCR:', err)
    return []
  }
}
