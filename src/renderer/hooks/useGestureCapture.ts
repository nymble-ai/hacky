// Hook: listens to tldraw store events for new shape creation,
// debounces, computes bounding box, and triggers the capture pipeline

import { useCallback, useRef, useEffect } from 'react'
import { Editor } from 'tldraw'
import type { TLShapeId } from '@tldraw/editor'
import { TIMING } from '../../shared/constants'
import type { GlassMode, BoundingBox } from '../../shared/types'

export function useGestureCapture(editor: Editor | null, mode: GlassMode) {
  const pendingShapes = useRef<Set<TLShapeId>>(new Set())
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const processGesture = useCallback(() => {
    if (!editor || pendingShapes.current.size === 0) return

    const shapeIds = Array.from(pendingShapes.current)
    pendingShapes.current.clear()

    // Compute combined bounding box of all new shapes
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity

    for (const id of shapeIds) {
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

    // Export the gesture region as SVG -> convert to PNG via canvas
    exportGestureAsPng(editor, shapeIds, bbox).then((gesturePng) => {
      if (!gesturePng) return

      window.api.captureGesture({
        bbox,
        gesturePng,
        shapeIds: shapeIds.map(String),
      })
    })
  }, [editor])

  useEffect(() => {
    if (!editor || mode !== 'draw') return

    const cleanup = editor.store.listen(
      (entry) => {
        const { changes } = entry
        const added = Object.values(changes.added)

        for (const record of added) {
          if (record.typeName === 'shape') {
            pendingShapes.current.add(record.id as TLShapeId)
          }
        }

        if (pendingShapes.current.size > 0) {
          if (debounceTimer.current) clearTimeout(debounceTimer.current)
          debounceTimer.current = setTimeout(processGesture, TIMING.gestureDebounceMs)
        }
      },
      { source: 'user', scope: 'document' }
    )

    return () => {
      cleanup()
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
      pendingShapes.current.clear()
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

    // Convert SVG to PNG via offscreen canvas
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
        const base64 = dataUrl.replace(/^data:image\/png;base64,/, '')
        resolve(base64)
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
