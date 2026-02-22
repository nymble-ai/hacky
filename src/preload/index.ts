// Preload script: bridges main process APIs to the renderer via contextBridge

import { contextBridge, ipcRenderer } from 'electron'
import type {
  GestureCapture,
  ModeChangeEvent,
  ClaudeResponseEvent,
  ThinkingEvent,
  ChatResponseEvent,
  ContextUpdateEvent,
  UserReaction,
  WatcherLogEntry,
  DashboardStatus,
  MemoryResult,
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

  sendChatMessage: (message: string) => {
    ipcRenderer.send('send-chat-message', message)
  },

  onChatResponse: (callback: (event: ChatResponseEvent) => void) => {
    ipcRenderer.on('chat-response', (_event, data: ChatResponseEvent) => callback(data))
  },

  setFocusedContext: (contextId: string | null) => {
    ipcRenderer.send('set-focused-context', contextId)
  },

  onContextUpdate: (callback: (event: ContextUpdateEvent) => void) => {
    ipcRenderer.on('context-update', (_event, data: ContextUpdateEvent) => callback(data))
  },

  setSessionIntent: (intent: string) => {
    ipcRenderer.send('set-session-intent', intent)
  },

  reportAnnotationInteraction: (id: string, reaction: UserReaction) => {
    ipcRenderer.send('report-annotation-interaction', id, reaction)
  },

  onToggleChat: (callback: () => void) => {
    ipcRenderer.on('toggle-chat', () => callback())
  },

  setOverlayInteractive: (interactive: boolean) => {
    ipcRenderer.send('set-overlay-interactive', interactive)
  },

  onWatcherLog: (callback: (entry: WatcherLogEntry) => void) => {
    ipcRenderer.on('watcher-log', (_event, data: WatcherLogEntry) => callback(data))
  },

  requestDashboardStatus: () => {
    ipcRenderer.send('request-dashboard-status')
  },

  onDashboardStatus: (callback: (status: DashboardStatus) => void) => {
    ipcRenderer.on('dashboard-status', (_event, data: DashboardStatus) => callback(data))
  },

  searchMemories: (query: string) => {
    ipcRenderer.send('search-memories', query)
  },

  onMemoryResults: (callback: (results: MemoryResult[]) => void) => {
    ipcRenderer.on('memory-results', (_event, data: MemoryResult[]) => callback(data))
  },

  deleteMemory: (id: string) => {
    ipcRenderer.send('delete-memory', id)
  },

  // Deep-dive
  deepDiveAnnotation: (annotationId: string, parentContent: string) => {
    ipcRenderer.send('deep-dive-annotation', annotationId, parentContent)
  },

  onWatcherObservation: (callback: (data: { text: string; position?: { x: number; y: number } }) => void) => {
    ipcRenderer.on('watcher-observation', (_event, data) => callback(data))
  },

  // Monkey
  monkeyLook: (prompt: string) => {
    return ipcRenderer.invoke('monkey-look', prompt)
  },

  monkeyAgent: (action: string, context: string) => {
    ipcRenderer.send('monkey-agent', action, context)
  },
}

contextBridge.exposeInMainWorld('api', api)
