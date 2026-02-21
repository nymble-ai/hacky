// IPC handler registration: connects main process services to renderer

import { ipcMain } from 'electron'
import { getOverlayWindow } from './overlay-window'
import { captureDesktop, compositeGestureOnScreenshot } from './screen-capture'
import { runWatcher, runAnalyst, runAnalystFromWatcher, runDeepDiveThink, runDeepDiveBuild, runDeepDiveFind, runDeepDiveSynthesis } from './claude/cascade'
import { resolveAnalystAction } from './annotation/resolver'
import { worldModel } from './world-model/manager'
import { storeInteraction, isMemoryAvailable } from './memory/memory-service'
import { searchLongTermMemory, deleteLongTermMemory } from './memory/redis-memory-client'
import { cascadeCallCounts } from './claude/cascade'
import { isScreenpipeRunning } from './screenpipe/poller'
import { MEMORY } from '../shared/constants'
import { handleChatMessage } from './chat/handler'
import { setAnalystBusy } from './claude/watcher-loop'
import { getCurrentMode } from './hotkey'
import type {
  GestureCapture,
  GlassMode,
  ModeChangeEvent,
  ThinkingEvent,
  ClaudeResponseEvent,
  ChatMessage,
  ChatResponseEvent,
  ContextUpdateEvent,
  UserReaction,
} from '../shared/types'
import type { WorldModelDiff } from './world-model/differ'

export function registerIpcHandlers(): void {
  // --- Mode toggle ---
  ipcMain.on('set-draw-mode', (_event, enabled: boolean) => {
    const win = getOverlayWindow()
    if (!win) return

    if (enabled) {
      win.setIgnoreMouseEvents(false)
      captureDesktop().then(() => console.log('[ipc] Desktop captured for compositing'))
    } else {
      win.setIgnoreMouseEvents(true, { forward: true })
    }

    win.webContents.send('mode-change', { mode: enabled ? 'draw' : 'interact-through' } satisfies ModeChangeEvent)
  })

  // --- Gesture capture pipeline ---
  ipcMain.on('capture-gesture', async (_event, capture: GestureCapture) => {
    const win = getOverlayWindow()
    if (!win) return

    console.log('[ipc] Gesture captured, group:', capture.gestureGroupId)
    setAnalystBusy(true)

    const center = {
      x: capture.bbox.x + capture.bbox.width / 2,
      y: capture.bbox.y + capture.bbox.height / 2,
    }

    win.webContents.send('thinking-change', { tier: 'analyst', active: true, position: center } satisfies ThinkingEvent)

    try {
      const compositeBase64 = await compositeGestureOnScreenshot(capture.gesturePng, capture.bbox)
      if (!compositeBase64) {
        console.error('[ipc] Failed to composite gesture')
        win.webContents.send('thinking-change', { tier: 'analyst', active: false, position: center } satisfies ThinkingEvent)
        return
      }

      const watcherResult = await runWatcher(compositeBase64, 'The user just drew an annotation on their screen.')
      console.log('[ipc] Watcher:', watcherResult.noticed)

      win.webContents.send('thinking-change', { tier: 'watcher', active: true, position: center } satisfies ThinkingEvent)

      if (watcherResult.escalate) {
        const context = watcherResult.reason ?? 'User drew an annotation. Provide an insightful observation.'
        const analystResult = await runAnalyst(compositeBase64, context)
        const resolved = resolveAnalystAction(analystResult, 'user_gesture', 'analyst', capture.bbox, capture.gestureGroupId)

        if (resolved.type === 'annotation' && resolved.annotation) {
          win.webContents.send('claude-response', { type: 'new', annotation: resolved.annotation } satisfies ClaudeResponseEvent)
          await storeInteraction('user_gesture', watcherResult.noticed, resolved.annotation.content)
        } else if (resolved.type === 'chat_clarification' && resolved.chatMessage) {
          win.webContents.send('chat-response', { message: resolved.chatMessage } satisfies ChatResponseEvent)
        } else {
          win.webContents.send('claude-response', { type: 'no_change', reason: resolved.reason } satisfies ClaudeResponseEvent)
        }
      }
    } catch (err) {
      console.error('[ipc] Error processing gesture:', err)
    } finally {
      setAnalystBusy(false)
      win.webContents.send('thinking-change', { tier: 'analyst', active: false, position: center } satisfies ThinkingEvent)
    }
  })

  // --- Annotation dismissal ---
  ipcMain.on('dismiss-annotation', (_event, annotationId: string) => {
    worldModel.trackAnnotationInteraction(annotationId, 'dismissed')
    worldModel.removeAnnotation(annotationId)
  })

  // --- Annotation interaction tracking ---
  ipcMain.on('report-annotation-interaction', (_event, id: string, reaction: UserReaction) => {
    worldModel.trackAnnotationInteraction(id, reaction)
  })

  // --- Chat ---
  ipcMain.on('send-chat-message', async (_event, text: string) => {
    const win = getOverlayWindow()
    if (!win) return

    win.webContents.send('thinking-change', { tier: 'analyst', active: true } satisfies ThinkingEvent)

    try {
      const result = await handleChatMessage(text)

      win.webContents.send('chat-response', {
        message: result.reply,
        annotation: result.annotationResult?.annotation,
      } satisfies ChatResponseEvent)

      if (result.annotationResult?.annotation) {
        win.webContents.send('claude-response', {
          type: 'new',
          annotation: result.annotationResult.annotation,
        } satisfies ClaudeResponseEvent)
      }
    } catch (err) {
      console.error('[ipc] Chat error:', err)
      const errorMsg: ChatMessage = {
        id: `chat-error-${Date.now()}`,
        role: 'claude',
        content: 'Sorry, I encountered an error processing your message.',
        timestamp: Date.now(),
      }
      win.webContents.send('chat-response', { message: errorMsg } satisfies ChatResponseEvent)
    } finally {
      win.webContents.send('thinking-change', { tier: 'analyst', active: false } satisfies ThinkingEvent)
    }
  })

  // --- Overlay interactive region hover (manage click-through per-region) ---
  ipcMain.on('set-overlay-interactive', (_event, interactive: boolean) => {
    const win = getOverlayWindow()
    if (!win) return

    if (interactive) {
      win.setIgnoreMouseEvents(false)
    } else {
      const mode = getCurrentMode()
      if (mode === 'interact-through') {
        win.setIgnoreMouseEvents(true, { forward: true })
      }
    }
  })

  // --- Session intent ---
  ipcMain.on('set-session-intent', (_event, intent: string) => {
    worldModel.setSessionIntent(intent)
    console.log('[ipc] Session intent set:', intent)
  })

  // --- Context focus ---
  ipcMain.on('set-focused-context', (_event, contextId: string | null) => {
    const win = getOverlayWindow()
    if (!win) return
    const contexts = worldModel.getWindowContexts()
    win.webContents.send('context-update', { contexts, focusedContextId: contextId } satisfies ContextUpdateEvent)
  })

  // --- Dashboard status ---
  ipcMain.on('request-dashboard-status', () => {
    const win = getOverlayWindow()
    if (!win) return
    win.webContents.send('dashboard-status', {
      windowCount: worldModel.getWindowContexts().length,
      textMapSize: worldModel.getTextMap().length,
      annotationCount: worldModel.getAnnotationsArray().filter((a) => a.status === 'active').length,
      sessionIntent: worldModel.getSessionIntent(),
      watcherCalls: cascadeCallCounts.watcher,
      analystCalls: cascadeCallCounts.analyst,
      screenpipeConnected: isScreenpipeRunning(),
      memoryConnected: isMemoryAvailable(),
    })
  })

  // --- Memory browser ---
  ipcMain.on('search-memories', async (_event, query: string) => {
    const win = getOverlayWindow()
    if (!win) return
    const results = await searchLongTermMemory(
      query || 'all user information',
      { user_id: { eq: MEMORY.userId } },
      20
    )
    const mapped = results.map((m: any) => ({
      id: m.id ?? `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: m.text ?? '',
      topics: m.topics ?? [],
      entities: m.entities ?? [],
      createdAt: m.created_at ?? m.createdAt,
    }))
    win.webContents.send('memory-results', mapped)
  })

  ipcMain.on('delete-memory', async (_event, memoryId: string) => {
    await deleteLongTermMemory(memoryId)
  })
}

// --- Watcher escalation handler (called from watcher-loop) ---
export async function handleWatcherEscalation(reason: string, diff: WorldModelDiff, _confidence: number): Promise<void> {
  const win = getOverlayWindow()
  if (!win) return

  setAnalystBusy(true)
  win.webContents.send('thinking-change', { tier: 'analyst', active: true } satisfies ThinkingEvent)

  try {
    const analystResult = await runAnalystFromWatcher(reason, diff.summary)
    const resolved = resolveAnalystAction(analystResult, 'watcher_escalation', 'analyst')

    if (resolved.type === 'annotation' && resolved.annotation) {
      win.webContents.send('claude-response', { type: 'new', annotation: resolved.annotation } satisfies ClaudeResponseEvent)
      await storeInteraction('watcher_escalation', reason, resolved.annotation.content)
    } else if (resolved.type === 'chat_clarification' && resolved.chatMessage) {
      win.webContents.send('chat-response', { message: resolved.chatMessage } satisfies ChatResponseEvent)
    }
  } catch (err) {
    console.error('[ipc] Watcher escalation error:', err)
  } finally {
    setAnalystBusy(false)
    win.webContents.send('thinking-change', { tier: 'analyst', active: false } satisfies ThinkingEvent)
  }
}

export function sendModeChange(mode: GlassMode): void {
  const win = getOverlayWindow()
  if (!win) return
  win.webContents.send('mode-change', { mode } satisfies ModeChangeEvent)
}

export function broadcastContextUpdate(): void {
  const win = getOverlayWindow()
  if (!win) return
  const contexts = worldModel.getWindowContexts()
  win.webContents.send('context-update', { contexts, focusedContextId: null } satisfies ContextUpdateEvent)
}
