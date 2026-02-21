// Hook: listens to tldraw store events for shape creation, moves, and resizes.
// Tracks shapes to dedup and detect modifications vs new gestures.

import { useCallback, useRef, useEffect } from 'react'
import { Editor } from 'tldraw'
import type { TLShapeId } from '@tldraw/editor'
import { TIMING } from '../../shared/constants'
import type { GlassMode, BoundingBox } from '../../shared/types'

let gestureCounter = 0
function newGestureGroupId(): string {
  return `gesture-${++gestureCounter}-${Date.now()}`
}

export function useGestureCapture(editor: Editor | null, mode: GlassMode) {
  const pendingNewShapes = useRef<Set<TLShapeId>>(new Set())
  const pendingMovedShapes = useRef<Set<TLShapeId>>(new Set())
  const processedShapes = useRef<Set<TLShapeId>>(new Set())
  const shapeBounds = useRef<Map<TLShapeId, string>>(new Map()) // id -> "x,y,w,h" for change detection
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastCaptureKey = useRef<string>('') // dedup: prevent identical captures within short window
  const lastCaptureTime = useRef<number>(0)

  const processGesture = useCallback(() => {
    if (!editor) return

    const newIds = Array.from(pendingNewShapes.current)
    const movedIds = Array.from(pendingMovedShapes.current)
    pendingNewShapes.current.clear()
    pendingMovedShapes.current.clear()

    // Combine all shape IDs that need processing
    const allIds = [...new Set([...newIds, ...movedIds])]
    if (allIds.length === 0) return

    // Compute bounding box
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    for (const id of allIds) {
      const bounds = editor.getShapePageBounds(id)
      if (!bounds) continue
      minX = Math.min(minX, bounds.x)
      minY = Math.min(minY, bounds.y)
      maxX = Math.max(maxX, bounds.x + bounds.w)
      maxY = Math.max(maxY, bounds.y + bounds.h)
    }
    if (minX === Infinity) return

    const bbox: BoundingBox = {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    }

    // Dedup: skip if same shapes captured within last 2 seconds
    const captureKey = allIds.sort().join(',')
    const now = Date.now()
    if (captureKey === lastCaptureKey.current && now - lastCaptureTime.current < 2000) {
      return
    }
    lastCaptureKey.current = captureKey
    lastCaptureTime.current = now

    const gestureGroupId = newGestureGroupId()

    for (const id of allIds) {
      processedShapes.current.add(id)
      const bounds = editor.getShapePageBounds(id)
      if (bounds) {
        shapeBounds.current.set(id, `${bounds.x},${bounds.y},${bounds.w},${bounds.h}`)
      }
    }

    exportGestureAsPng(editor, allIds, bbox).then((gesturePng) => {
      if (!gesturePng) return

      window.api.captureGesture({
        bbox,
        gesturePng,
        shapeIds: allIds.map(String),
        gestureGroupId,
      })
    })
  }, [editor])

  useEffect(() => {
    if (!editor || mode !== 'draw') return

    const cleanup = editor.store.listen(
      (entry) => {
        const { changes } = entry

        // New shapes
        for (const record of Object.values(changes.added)) {
          if (record.typeName === 'shape') {
            const id = record.id as TLShapeId
            if (!processedShapes.current.has(id)) {
              pendingNewShapes.current.add(id)
            }
          }
        }

        // Updated shapes — detect moves and resizes
        for (const [_from, to] of Object.values(changes.updated)) {
          if (to.typeName === 'shape' && processedShapes.current.has(to.id as TLShapeId)) {
            const id = to.id as TLShapeId
            const bounds = editor.getShapePageBounds(id)
            if (bounds) {
              const newKey = `${bounds.x},${bounds.y},${bounds.w},${bounds.h}`
              const oldKey = shapeBounds.current.get(id)
              if (oldKey && oldKey !== newKey) {
                pendingMovedShapes.current.add(id)
              }
            }
          }
        }

        const hasPending = pendingNewShapes.current.size > 0 || pendingMovedShapes.current.size > 0
        if (hasPending) {
          if (debounceTimer.current) clearTimeout(debounceTimer.current)
          debounceTimer.current = setTimeout(processGesture, TIMING.gestureDebounceMs)
        }
      },
      { source: 'user', scope: 'document' }
    )

    return () => {
      cleanup()
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
      pendingNewShapes.current.clear()
      pendingMovedShapes.current.clear()
    }
  }, [editor, mode, processGesture])
}

async function exportGestureAsPng(
  editor: Editor,
  shapeIds: TLShapeId[],
  _bbox: BoundingBox
): Promise<string | null> {
  try {
    const svgResult = await editor.getSvgString(shapeIds, {
      background: false,
      padding: 0,
    })

    if (!svgResult) return null

    const img = new Image()
    const svgBlob = new Blob([svgResult.svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(svgBlob)

    return new Promise((resolve) => {
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = svgResult.width
        canvas.height = svgResult.height
        const ctx = canvas.getContext('2d')
        if (!ctx) { resolve(null); return }
        ctx.drawImage(img, 0, 0)
        URL.revokeObjectURL(url)
        const dataUrl = canvas.toDataURL('image/png')
        resolve(dataUrl.replace(/^data:image\/png;base64,/, ''))
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        resolve(null)
      }
      img.src = url
    })
  } catch (err) {
    console.error('[gesture] Failed to export gesture as PNG:', err)
    return null
  }
}
