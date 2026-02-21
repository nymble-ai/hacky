// Havruta main process entry point
// Transparent AI thinking layer over your entire desktop

import { app, BrowserWindow } from 'electron'
import { createOverlayWindow } from './overlay-window'
import { registerHotkey, unregisterHotkey } from './hotkey'
import { registerIpcHandlers, sendModeChange } from './ipc-handlers'
import { captureDesktop } from './screen-capture'
import dotenv from 'dotenv'

dotenv.config()

app.whenReady().then(() => {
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

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createOverlayWindow()
    }
  })
})

app.on('will-quit', () => {
  unregisterHotkey()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
