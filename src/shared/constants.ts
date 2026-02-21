// Havruta constants shared across processes

export const HOTKEY = 'CommandOrControl+\\'
export const CHAT_HOTKEY = 'CommandOrControl+Shift+C'

export const COLORS = {
  userAnnotation: '#F59E0B',
  userAnnotationBg: 'rgba(245, 158, 11, 0.15)',
  claudeAnnotation: '#6366F1',
  claudeAnnotationBg: 'rgba(99, 102, 241, 0.9)',
  claudeAnnotationText: '#FFFFFF',
  glassDim: 'rgba(0, 0, 0, 0.08)',
  edgeGlow: 'rgba(245, 158, 11, 0.15)',
  dotGrid: 'rgba(255, 255, 255, 0.06)',
  watcherPulse: 'rgba(99, 102, 241, 0.4)',
  analystShimmer: 'rgba(99, 102, 241, 0.3)',
  chatBg: 'rgba(20, 20, 30, 0.85)',
  chatBorder: 'rgba(99, 102, 241, 0.25)',
  categoryContradiction: '#EF4444',
  categoryConnection: '#6366F1',
  categorySuggestion: '#10B981',
  categoryWarning: '#F59E0B',
  categoryQuestion: '#8B5CF6',
  categoryInsight: '#3B82F6',
} as const

export const TIMING = {
  modeTransitionMs: 50,
  gestureDebounceMs: 300,
  thinkingPulseMs: 1500,
  annotationFadeInMs: 300,
  screenshotDelayMs: 50,
  contextPaddingPx: 250,
} as const

export const CLAUDE_MODELS = {
  watcher: 'claude-haiku-4-5',
  analyst: 'claude-sonnet-4-6',
  thinker: 'claude-opus-4-6',
} as const

export const CONFIDENCE = {
  showOnGlass: 0.5,
  addCaveat: 0.8,
  askInChat: 0.3,
  silentLog: 0.3,
} as const

export const MEMORY = {
  serverUrl: 'http://localhost:8000',
  userId: 'havruta-user',
  namespace: 'havruta',
} as const

export const SCREENPIPE = {
  baseUrl: 'http://localhost:3030',
  pollIntervalMs: 1000,
} as const

export const WATCHER_CONFIG = {
  minIntervalMs: 5000,
  pollIntervalMs: 2000,
  significanceThreshold: 20,
} as const
