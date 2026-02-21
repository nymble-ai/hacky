// IPC handler registration connecting main process services to renderer

import { ipcMain } from 'electron'
import { getOverlayWindow } from './overlay-window'
import { captureDesktop, compositeGestureOnScreenshot } from './screen-capture'
import { runWatcher, runAnalyst, createAnnotationFromResponse } from './claude/cascade'
import type { GestureCapture, ModeChangeEvent, ThinkingEvent, ClaudeResponseEvent, GlassMode } from '../shared/types'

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

  ipcMain.on('capture-gesture', async (_event, capture: GestureCapture) => {
    const win = getOverlayWindow()
    if (!win) return

    console.log('[ipc] Gesture captured, bbox:', capture.bbox)

    // Signal thinking indicator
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
      // Composite the gesture onto the screenshot
      const compositeBase64 = await compositeGestureOnScreenshot(
        capture.gesturePng,
        capture.bbox
      )

      if (!compositeBase64) {
        console.error('[ipc] Failed to composite gesture')
        win.webContents.send('thinking-change', { ...thinkingEvent, active: false })
        return
      }

      // Phase 1: run Watcher (always escalates) then Analyst
      const watcherResult = await runWatcher(compositeBase64, 'The user just drew an annotation on their screen.')

      console.log('[ipc] Watcher:', watcherResult.noticed)

      // Send watcher acknowledgment pulse
      win.webContents.send('thinking-change', {
        tier: 'watcher' as const,
        active: true,
        position: thinkingEvent.position,
      })

      if (watcherResult.escalate) {
        // Run Analyst with streaming
        let lastProgressText = ''
        const analystResponse = await runAnalyst(
          compositeBase64,
          watcherResult.reason ?? 'User drew an annotation. Provide an insightful observation.',
          (progressText) => {
            lastProgressText = progressText
          }
        )

        const annotation = createAnnotationFromResponse(
          analystResponse,
          capture.bbox,
          'analyst'
        )

        const responseEvent: ClaudeResponseEvent = { annotation }
        win.webContents.send('claude-response', responseEvent)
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
