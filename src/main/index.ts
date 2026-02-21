// Havruta main process entry point
// Transparent AI thinking layer over your entire desktop

import { app, BrowserWindow, globalShortcut } from 'electron'
import { createOverlayWindow } from './overlay-window'
import { registerHotkey, unregisterHotkey } from './hotkey'
import { registerIpcHandlers, sendModeChange, handleWatcherEscalation, broadcastContextUpdate } from './ipc-handlers'
import { captureDesktop } from './screen-capture'
import { CHAT_HOTKEY } from '../shared/constants'
import { worldModel } from './world-model/manager'
import { startScreenpipePoller, stopScreenpipePoller } from './screenpipe/poller'
import { initMemoryService, onSessionStart } from './memory/memory-service'
import { startWatcherLoop, stopWatcherLoop } from './claude/watcher-loop'
import type { TextMapEntry } from './world-model/differ'
import dotenv from 'dotenv'

dotenv.config()

app.whenReady().then(async () => {
  registerIpcHandlers()

  const overlayWindow = createOverlayWindow()

  registerHotkey((mode) => {
    console.log(`[main] Mode changed to: ${mode}`)
    const win = BrowserWindow.getAllWindows()[0]
    if (!win) return

    if (mode === 'draw') {
      win.setIgnoreMouseEvents(false)
      captureDesktop().then(() => console.log('[main] Desktop captured on mode switch'))
    } else {
      win.setIgnoreMouseEvents(true, { forward: true })
    }

    sendModeChange(mode)
  })

  // --- Chat hotkey (Cmd+Shift+C) ---
  const chatRegistered = globalShortcut.register(CHAT_HOTKEY, () => {
    const win = BrowserWindow.getAllWindows()[0]
    if (!win) return
    win.webContents.send('toggle-chat')
  })
  if (chatRegistered) {
    console.log(`[hotkey] Registered chat shortcut: ${CHAT_HOTKEY}`)
  } else {
    console.error(`[hotkey] Failed to register chat shortcut: ${CHAT_HOTKEY}`)
  }

  // --- Phase 2 initialization ---

  const screenpipeRunning = await startScreenpipePoller((results) => {
    const now = Date.now()
    const windowsMap = new Map<string, { appName: string; windowTitle: string; lastSeen: number }>()
    const textMapEntries: TextMapEntry[] = []

    for (const r of results) {
      const windowId = `${r.appName}:${r.windowName}`
      windowsMap.set(windowId, { appName: r.appName, windowTitle: r.windowName, lastSeen: now })

      textMapEntries.push({
        text: r.text,
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        windowId,
        frameId: r.frameId,
        lastSeen: now,
      })
    }

    worldModel.updateWindows(windowsMap)
    worldModel.updateFromOCR(textMapEntries, new Set(windowsMap.keys()))
    broadcastContextUpdate()
  })

  if (screenpipeRunning) {
    console.log('[main] Screenpipe integration active')
  }

  const memoryAvailable = await initMemoryService()
  if (memoryAvailable) {
    const welcomeBack = await onSessionStart()
    if (welcomeBack) {
      console.log('[main] Memory:', welcomeBack)
    }
  }

  startWatcherLoop(
    (reason, diff, confidence) => handleWatcherEscalation(reason, diff, confidence),
    (noticed) => {
      const win = BrowserWindow.getAllWindows()[0]
      if (win) {
        win.webContents.send('thinking-change', { tier: 'watcher', active: true })
        setTimeout(() => {
          win.webContents.send('thinking-change', { tier: 'watcher', active: false })
        }, 1000)
      }
    }
  )
  console.log('[main] Watcher loop active')

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createOverlayWindow()
    }
  })
})

app.on('will-quit', () => {
  unregisterHotkey()
  stopScreenpipePoller()
  stopWatcherLoop()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
