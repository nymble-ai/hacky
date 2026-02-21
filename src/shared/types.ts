// Shared type definitions for Havruta main/renderer processes

export type GlassMode = 'interact-through' | 'draw'

export type DrawTool = 'draw' | 'arrow' | 'note'

export type CascadeTier = 'watcher' | 'analyst' | 'thinker'

export type AnnotationAuthor = 'user' | 'claude'

export interface BoundingBox {
  x: number
  y: number
  width: number
  height: number
}

export interface GestureCapture {
  bbox: BoundingBox
  gesturePng: string // base64
  shapeIds: string[]
  gestureGroupId: string
  previousAnnotationId?: string // if this is a modification of an existing gesture
}

export type AnalystAction =
  | { action: 'new_annotation'; content: string; importance: number }
  | { action: 'update_annotation'; annotationId: string; content: string; importance: number }
  | { action: 'no_change'; reason: string }

export interface ClaudeAnnotation {
  id: string
  tier: CascadeTier
  content: string
  position: { x: number; y: number }
  importance: number
  createdAt: number
  gestureGroupId?: string
}

export interface ModeChangeEvent {
  mode: GlassMode
}

export interface ClaudeResponseEvent {
  type: 'new' | 'update' | 'no_change'
  annotation?: ClaudeAnnotation
  updateId?: string
  reason?: string
}

export interface ThinkingEvent {
  tier: CascadeTier
  active: boolean
  position?: { x: number; y: number }
}

export interface HavrutaAPI {
  setDrawMode: (enabled: boolean) => void
  captureGesture: (capture: GestureCapture) => void
  dismissAnnotation: (id: string) => void
  onModeChange: (callback: (event: ModeChangeEvent) => void) => void
  onClaudeResponse: (callback: (event: ClaudeResponseEvent) => void) => void
  onThinkingChange: (callback: (event: ThinkingEvent) => void) => void
}

declare global {
  interface Window {
    api: HavrutaAPI
  }
}
