// IPC handler registration connecting main process services to renderer

import { ipcMain } from 'electron'
import { getOverlayWindow } from './overlay-window'
import { captureDesktop, compositeGestureOnScreenshot } from './screen-capture'
import { runWatcher, runAnalyst, createAnnotationFromResponse } from './claude/cascade'
import type { GestureCapture, ClaudeAnnotation, ModeChangeEvent, ThinkingEvent, ClaudeResponseEvent, GlassMode } from '../shared/types'

// Track all active annotations so Claude can see what already exists
const activeAnnotations: Map<string, ClaudeAnnotation> = new Map()

function formatExistingAnnotations(): string {
  if (activeAnnotations.size === 0) return ''

  const lines = Array.from(activeAnnotations.values()).map(
    (a) => `- [${a.id}] "${a.content}" (at roughly x:${Math.round(a.position.x)}, y:${Math.round(a.position.y)})`
  )
  return `\n\nYour existing annotations on the glass (you can update one instead of creating a new one if the user's gesture is about the same topic):\n${lines.join('\n')}`
}

export function registerIpcHandlers(): void {
  ipcMain.on('set-draw-mode', (_event, enabled: boolean) => {
    const win = getOverlayWindow()
    if (!win) return

    if (enabled) {
      win.setIgnoreMouseEvents(false)
      captureDesktop().then(() => {
        console.log('[ipc] Desktop captured for compositing')
      })
    } else {
      win.setIgnoreMouseEvents(true, { forward: true })
    }

    const modeEvent: ModeChangeEvent = {
      mode: enabled ? 'draw' : 'interact-through',
    }
    win.webContents.send('mode-change', modeEvent)
  })

  ipcMain.on('dismiss-annotation', (_event, annotationId: string) => {
    activeAnnotations.delete(annotationId)
  })

  ipcMain.on('capture-gesture', async (_event, capture: GestureCapture) => {
    const win = getOverlayWindow()
    if (!win) return

    console.log('[ipc] Gesture captured, group:', capture.gestureGroupId)

    const thinkingEvent: ThinkingEvent = {
      tier: 'analyst',
      active: true,
      position: {
        x: capture.bbox.x + capture.bbox.width / 2,
        y: capture.bbox.y + capture.bbox.height / 2,
      },
    }
    win.webContents.send('thinking-change', thinkingEvent)

    try {
      const compositeBase64 = await compositeGestureOnScreenshot(
        capture.gesturePng,
        capture.bbox
      )

      if (!compositeBase64) {
        console.error('[ipc] Failed to composite gesture')
        win.webContents.send('thinking-change', { ...thinkingEvent, active: false })
        return
      }

      const watcherResult = await runWatcher(compositeBase64, 'The user just drew an annotation on their screen.')
      console.log('[ipc] Watcher:', watcherResult.noticed)

      win.webContents.send('thinking-change', {
        tier: 'watcher' as const,
        active: true,
        position: thinkingEvent.position,
      })

      if (watcherResult.escalate) {
        // Build context with existing annotations so Claude can reason about relationships
        let context = watcherResult.reason ?? 'User drew an annotation. Provide an insightful observation.'
        context += formatExistingAnnotations()

        const analystResult = await runAnalyst(compositeBase64, context)

        if (analystResult.action === 'no_change') {
          console.log('[ipc] Analyst: no change —', analystResult.reason)
          win.webContents.send('claude-response', {
            type: 'no_change',
            reason: analystResult.reason,
          } satisfies ClaudeResponseEvent)

        } else if (analystResult.action === 'update_annotation') {
          console.log('[ipc] Analyst: updating annotation', analystResult.annotationId)
          const existing = activeAnnotations.get(analystResult.annotationId)
          if (existing) {
            existing.content = analystResult.content
            existing.importance = analystResult.importance
          }
          win.webContents.send('claude-response', {
            type: 'update',
            updateId: analystResult.annotationId,
            annotation: existing ?? createAnnotationFromResponse(
              analystResult.content,
              capture.bbox,
              'analyst',
              capture.gestureGroupId,
              analystResult.importance
            ),
          } satisfies ClaudeResponseEvent)

        } else {
          console.log('[ipc] Analyst: new annotation —', analystResult.content.slice(0, 60))
          const annotation = createAnnotationFromResponse(
            analystResult.content,
            capture.bbox,
            'analyst',
            capture.gestureGroupId,
            analystResult.importance
          )
          activeAnnotations.set(annotation.id, annotation)
          win.webContents.send('claude-response', {
            type: 'new',
            annotation,
          } satisfies ClaudeResponseEvent)
        }
      }
    } catch (err) {
      console.error('[ipc] Error processing gesture:', err)
    } finally {
      win.webContents.send('thinking-change', { ...thinkingEvent, active: false })
    }
  })
}

export function sendModeChange(mode: GlassMode): void {
  const win = getOverlayWindow()
  if (!win) return
  win.webContents.send('mode-change', { mode } satisfies ModeChangeEvent)
}
