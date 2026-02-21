// World Model Manager: central state hub for screen content, annotations, and context

import { computeDiff, type TextMapEntry, type WorldModelDiff } from './differ'
import type { ClaudeAnnotation, WindowContext, UserReaction } from '../../shared/types'

export interface WorldModelWindow {
  appName: string
  windowTitle: string
  lastSeen: number
}

export interface WorldModelState {
  windows: Map<string, WorldModelWindow>
  textMap: TextMapEntry[]
  annotations: Map<string, ClaudeAnnotation>
  recentChanges: WorldModelDiff[]
  sessionContext: {
    intent: string | null
    focusAreas: string[]
    activeSince: number
  }
}

class WorldModelManager {
  private state: WorldModelState = {
    windows: new Map(),
    textMap: [],
    annotations: new Map(),
    recentChanges: [],
    sessionContext: {
      intent: null,
      focusAreas: [],
      activeSince: Date.now(),
    },
  }

  private prevTextMap: TextMapEntry[] = []
  private prevWindowIds: Set<string> = new Set()
  private latestDiff: WorldModelDiff | null = null

  updateFromOCR(entries: TextMapEntry[], windowIds: Set<string>): WorldModelDiff {
    const diff = computeDiff(this.prevTextMap, entries, this.prevWindowIds, windowIds)
    this.prevTextMap = this.state.textMap
    this.prevWindowIds = new Set(this.state.windows.keys())
    this.state.textMap = entries

    for (const wId of windowIds) {
      const existing = this.state.windows.get(wId)
      if (existing) {
        existing.lastSeen = Date.now()
      }
    }

    if (diff.isSignificant) {
      this.state.recentChanges.push(diff)
      if (this.state.recentChanges.length > 50) {
        this.state.recentChanges = this.state.recentChanges.slice(-30)
      }
    }

    this.latestDiff = diff
    return diff
  }

  updateWindows(windows: Map<string, WorldModelWindow>): void {
    this.state.windows = windows
  }

  getLatestDiff(): WorldModelDiff | null {
    return this.latestDiff
  }

  consumeLatestDiff(): WorldModelDiff | null {
    const diff = this.latestDiff
    this.latestDiff = null
    return diff
  }

  // --- Annotation management (consolidated from ipc-handlers) ---

  addAnnotation(annotation: ClaudeAnnotation): void {
    this.state.annotations.set(annotation.id, annotation)
  }

  updateAnnotation(id: string, updates: Partial<ClaudeAnnotation>): void {
    const existing = this.state.annotations.get(id)
    if (existing) {
      Object.assign(existing, updates, { updatedAt: Date.now() })
    }
  }

  removeAnnotation(id: string): void {
    this.state.annotations.delete(id)
  }

  getAnnotation(id: string): ClaudeAnnotation | undefined {
    return this.state.annotations.get(id)
  }

  getAnnotations(): Map<string, ClaudeAnnotation> {
    return this.state.annotations
  }

  getAnnotationsArray(): ClaudeAnnotation[] {
    return Array.from(this.state.annotations.values())
  }

  trackAnnotationInteraction(id: string, reaction: UserReaction): void {
    const ann = this.state.annotations.get(id)
    if (ann) {
      ann.userReaction = reaction
      ann.lastInteractedAt = Date.now()
      if (reaction === 'dismissed') {
        ann.status = 'dismissed'
      }
    }
  }

  // --- Text map queries ---

  getTextMap(): TextMapEntry[] {
    return this.state.textMap
  }

  getRecentChanges(limit: number = 10): WorldModelDiff[] {
    return this.state.recentChanges.slice(-limit)
  }

  // --- Session context ---

  setSessionIntent(intent: string): void {
    this.state.sessionContext.intent = intent
    this.state.sessionContext.focusAreas = [intent]
  }

  getSessionIntent(): string | null {
    return this.state.sessionContext.intent
  }

  // --- Context summary for Claude prompts ---

  getContextSummary(): string {
    const parts: string[] = []

    if (this.state.sessionContext.intent) {
      parts.push(`Session focus: ${this.state.sessionContext.intent}`)
    }

    const windowList = Array.from(this.state.windows.values())
    if (windowList.length > 0) {
      parts.push(`Visible windows: ${windowList.map((w) => `${w.appName} - ${w.windowTitle}`).join(', ')}`)
    }

    const annotations = this.getAnnotationsArray()
    if (annotations.length > 0) {
      const annLines = annotations
        .filter((a) => a.status === 'active')
        .map((a) => {
          const age = Math.round((Date.now() - a.createdAt) / 1000)
          const reaction = a.userReaction !== 'none' ? ` [user ${a.userReaction}]` : ''
          return `- [${a.id}] (${a.category}, confidence:${a.confidence}, ${age}s ago${reaction}) "${a.content}"`
        })
      parts.push(`Active annotations:\n${annLines.join('\n')}`)
    }

    return parts.join('\n\n')
  }

  formatExistingAnnotations(): string {
    const annotations = this.getAnnotationsArray().filter((a) => a.status === 'active')
    if (annotations.length === 0) return ''

    const lines = annotations.map((a) => {
      const meta = [`${a.category}`, `confidence:${a.confidence}`, `${a.urgency}`]
      if (a.anchorText) meta.push(`anchored:"${a.anchorText}"`)
      if (a.userReaction !== 'none') meta.push(`user-${a.userReaction}`)
      return `- [${a.id}] "${a.content}" (${meta.join(', ')})`
    })

    return `\n\nYour existing annotations on the glass:\n${lines.join('\n')}`
  }

  // --- Window contexts for renderer ---

  getWindowContexts(): WindowContext[] {
    const counts = new Map<string, number>()
    for (const ann of this.state.annotations.values()) {
      if (ann.status === 'active') {
        for (const cId of ann.contextIds) {
          counts.set(cId, (counts.get(cId) ?? 0) + 1)
        }
      }
    }

    return Array.from(this.state.windows.entries()).map(([id, w]) => ({
      contextId: id,
      appName: w.appName,
      windowTitle: w.windowTitle,
      annotationCount: counts.get(id) ?? 0,
      lastSeen: w.lastSeen,
    }))
  }
}

export const worldModel = new WorldModelManager()
