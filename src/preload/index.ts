// Preload script: bridges main process APIs to the renderer via contextBridge

import { contextBridge, ipcRenderer } from 'electron'
import type {
  GestureCapture,
  ModeChangeEvent,
  ClaudeResponseEvent,
  ThinkingEvent,
  HavrutaAPI,
} from '../shared/types'

const api: HavrutaAPI = {
  setDrawMode: (enabled: boolean) => {
    ipcRenderer.send('set-draw-mode', enabled)
  },

  captureGesture: (capture: GestureCapture) => {
    ipcRenderer.send('capture-gesture', capture)
  },

  dismissAnnotation: (id: string) => {
    ipcRenderer.send('dismiss-annotation', id)
  },

  onModeChange: (callback: (event: ModeChangeEvent) => void) => {
    ipcRenderer.on('mode-change', (_event, data: ModeChangeEvent) => callback(data))
  },

  onClaudeResponse: (callback: (event: ClaudeResponseEvent) => void) => {
    ipcRenderer.on('claude-response', (_event, data: ClaudeResponseEvent) => callback(data))
  },

  onThinkingChange: (callback: (event: ThinkingEvent) => void) => {
    ipcRenderer.on('thinking-change', (_event, data: ThinkingEvent) => callback(data))
  },
}

contextBridge.exposeInMainWorld('api', api)
