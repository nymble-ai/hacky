// Annotation placement engine: resolves semantic text references to pixel coordinates

import Fuse from 'fuse.js'
import { screen } from 'electron'
import type { TextMapEntry } from '../world-model/differ'
import type { ClaudeAnnotation } from '../../shared/types'

export interface ResolvedPosition {
  x: number
  y: number
  anchorBbox: { x: number; y: number; width: number; height: number }
}

export function resolveAnchor(
  anchorText: string,
  anchorWindow: string | undefined,
  textMap: TextMapEntry[],
  existingAnnotations: ClaudeAnnotation[]
): ResolvedPosition | null {
  let candidates = textMap
  if (anchorWindow) {
    const windowFiltered = textMap.filter((e) =>
      e.windowId.toLowerCase().includes(anchorWindow.toLowerCase())
    )
    if (windowFiltered.length > 0) candidates = windowFiltered
  }

  if (candidates.length === 0) return null

  const fuse = new Fuse(candidates, {
    keys: ['text'],
    threshold: 0.4,
    includeScore: true,
  })

  const results = fuse.search(anchorText)

  let match: TextMapEntry | null = null
  if (results.length > 0) {
    match = results[0].item
  } else {
    match = candidates.find((e) =>
      e.text.toLowerCase().includes(anchorText.toLowerCase())
    ) ?? null
  }

  if (!match) return null

  const display = screen.getPrimaryDisplay()
  const { width: screenW, height: screenH } = display.workAreaSize

  const annotationWidth = 280
  const annotationHeight = 100

  let x = match.x + match.width + 30
  let y = match.y

  if (x + annotationWidth > screenW) {
    x = match.x - annotationWidth - 30
  }
  if (x < 10) {
    x = match.x
    y = match.y - annotationHeight - 20
  }
  if (y < 10) {
    y = match.y + match.height + 20
  }
  if (y + annotationHeight > screenH) {
    y = screenH - annotationHeight - 10
  }

  for (const existing of existingAnnotations) {
    if (existing.status !== 'active') continue
    const dx = Math.abs(existing.position.x - x)
    const dy = Math.abs(existing.position.y - y)
    if (dx < 50 && dy < 50) {
      y += 60
      if (y + annotationHeight > screenH) y = screenH - annotationHeight - 10
    }
  }

  return {
    x,
    y,
    anchorBbox: { x: match.x, y: match.y, width: match.width, height: match.height },
  }
}
