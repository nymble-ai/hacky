// Havruta constants shared across processes

export const HOTKEY = 'CommandOrControl+\\'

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
  watcher: 'claude-sonnet-4-6',
  analyst: 'claude-sonnet-4-6',
  thinker: 'claude-sonnet-4-6',
} as const
