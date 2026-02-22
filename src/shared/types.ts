// Shared type definitions for Havruta main/renderer processes

export type GlassMode = 'interact-through' | 'draw'

export type DrawTool = 'draw' | 'arrow' | 'note'

export type CascadeTier = 'watcher' | 'analyst' | 'thinker'

export type AnnotationAuthor = 'user' | 'claude'

export type AnnotationTrigger = 'user_gesture' | 'watcher_escalation' | 'chat_message' | 'follow_up' | 'session_resume'

export type AnnotationCategory =
  | 'contradiction' | 'connection' | 'suggestion' | 'question'
  | 'summary' | 'warning' | 'insight' | 'explanation' | 'clarification_needed'

export type AnnotationStatus = 'active' | 'fading' | 'ghosted' | 'resolved' | 'dismissed'

export type AnnotationUrgency = 'low' | 'normal' | 'high' | 'time_sensitive'

export type UserReaction = 'none' | 'expanded' | 'dismissed' | 'moved' | 'asked_followup'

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
  previousAnnotationId?: string
}

export type AnalystAction =
  | {
      action: 'new_annotation'
      content: string
      importance: number
      confidence: number
      category: AnnotationCategory
      urgency?: AnnotationUrgency
      anchorText?: string
      anchorWindow?: string
      anchorWindows?: string[]
      relatedAnnotationIds?: string[]
      parentAnnotationId?: string
    }
  | {
      action: 'update_annotation'
      annotationId: string
      content: string
      importance: number
      confidence: number
      category: AnnotationCategory
    }
  | { action: 'no_change'; reason: string }
  | {
      action: 'clarification_needed'
      question: string
      confidence: number
      context: string
    }
  | {
      action: 'deep_dive_result'
      parentAnnotationId: string
      deepDiveType: 'think' | 'build' | 'find' | 'synthesis'
      content: string
      importance: number
      confidence: number
      category: AnnotationCategory
    }

export interface ClaudeAnnotation {
  id: string
  tier: CascadeTier
  content: string
  position: { x: number; y: number }
  importance: number

  // Temporal
  createdAt: number
  updatedAt: number
  triggeredAt: number

  // Provenance
  trigger: AnnotationTrigger
  parentAnnotationId?: string
  gestureGroupId?: string

  // Confidence + Classification
  confidence: number
  category: AnnotationCategory

  // Context Anchoring (supports multiple windows for cross-app observations)
  contextIds: string[]
  anchorText?: string
  anchorWindow?: string

  // Relationships
  relatedAnnotationIds: string[]

  // User Interaction
  userReaction: UserReaction
  lastInteractedAt?: number

  // Lifecycle
  status: AnnotationStatus
  resolvedReason?: string

  // Urgency
  urgency: AnnotationUrgency
  relevanceDecayMinutes?: number

  // Memory linkage
  memoryIds: string[]

  // Deep-dive tree
  childAnnotationIds: string[]
  treeDepth: number
  isCollapsed: boolean
  deepDiveType?: 'think' | 'build' | 'find' | 'synthesis'
  deepDiveParentContent?: string
}

// --- IPC Event Types ---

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

export interface ChatMessage {
  id: string
  role: 'user' | 'claude'
  content: string
  timestamp: number
  annotationIds?: string[]
}

export interface ChatResponseEvent {
  message: ChatMessage
  annotation?: ClaudeAnnotation
}

export interface WindowContext {
  contextId: string
  appName: string
  windowTitle: string
  annotationCount: number
  lastSeen: number
}

export interface ContextUpdateEvent {
  contexts: WindowContext[]
  focusedContextId: string | null
}

// --- Dashboard + Memory Types ---

export interface WatcherLogEntry {
  timestamp: number
  noticed: string
  escalated: boolean
  confidence: number
}

export interface DashboardStatus {
  windowCount: number
  textMapSize: number
  annotationCount: number
  sessionIntent: string | null
  watcherCalls: number
  analystCalls: number
  screenpipeConnected: boolean
  memoryConnected: boolean
}

export interface MemoryResult {
  id: string
  text: string
  topics: string[]
  entities: string[]
  createdAt?: string
}

// --- Preload API ---

export interface HavrutaAPI {
  setDrawMode: (enabled: boolean) => void
  captureGesture: (capture: GestureCapture) => void
  dismissAnnotation: (id: string) => void
  onModeChange: (callback: (event: ModeChangeEvent) => void) => void
  onClaudeResponse: (callback: (event: ClaudeResponseEvent) => void) => void
  onThinkingChange: (callback: (event: ThinkingEvent) => void) => void

  sendChatMessage: (message: string) => void
  onChatResponse: (callback: (event: ChatResponseEvent) => void) => void

  setFocusedContext: (contextId: string | null) => void
  onContextUpdate: (callback: (event: ContextUpdateEvent) => void) => void

  setSessionIntent: (intent: string) => void

  reportAnnotationInteraction: (id: string, reaction: UserReaction) => void

  onToggleChat: (callback: () => void) => void
  setOverlayInteractive: (interactive: boolean) => void

  // Dashboard
  onWatcherLog: (callback: (entry: WatcherLogEntry) => void) => void
  requestDashboardStatus: () => void
  onDashboardStatus: (callback: (status: DashboardStatus) => void) => void

  // Memory browser
  searchMemories: (query: string) => void
  onMemoryResults: (callback: (results: MemoryResult[]) => void) => void
  deleteMemory: (id: string) => void

  // Deep-dive
  deepDiveAnnotation: (annotationId: string, parentContent: string) => void
  onWatcherObservation: (callback: (data: { text: string; position?: { x: number; y: number } }) => void) => void

  // Monkey
  monkeyLook: (prompt: string) => Promise<{ says: string } | null>
  monkeyAgent: (action: string, context: string) => void
}

export interface WatcherObservationEvent {
  text: string
  position?: { x: number; y: number }
}

declare global {
  interface Window {
    api: HavrutaAPI
  }
}
