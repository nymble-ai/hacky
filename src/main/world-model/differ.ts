// Computes diffs between consecutive World Model text map snapshots

export interface TextMapEntry {
  text: string
  x: number
  y: number
  width: number
  height: number
  windowId: string
  frameId: number
  lastSeen: number
}

export interface WorldModelDiff {
  newTexts: string[]
  removedTexts: string[]
  windowChanges: Array<{ type: 'opened' | 'closed'; windowId: string }>
  isSignificant: boolean
  summary: string
  timestamp: number
}

const SIGNIFICANCE_THRESHOLD = 20

export function computeDiff(
  prevTextMap: TextMapEntry[],
  newTextMap: TextMapEntry[],
  prevWindows: Set<string>,
  newWindows: Set<string>
): WorldModelDiff {
  const prevTexts = new Set(prevTextMap.map((e) => e.text))
  const newTexts = new Set(newTextMap.map((e) => e.text))

  const added: string[] = []
  const removed: string[] = []

  for (const t of newTexts) {
    if (!prevTexts.has(t)) added.push(t)
  }
  for (const t of prevTexts) {
    if (!newTexts.has(t)) removed.push(t)
  }

  const windowChanges: WorldModelDiff['windowChanges'] = []
  for (const w of newWindows) {
    if (!prevWindows.has(w)) windowChanges.push({ type: 'opened', windowId: w })
  }
  for (const w of prevWindows) {
    if (!newWindows.has(w)) windowChanges.push({ type: 'closed', windowId: w })
  }

  const totalCharsChanged = added.join('').length + removed.join('').length
  const isSignificant = totalCharsChanged > SIGNIFICANCE_THRESHOLD || windowChanges.length > 0

  const parts: string[] = []
  if (added.length > 0) parts.push(`New text: ${added.slice(0, 3).map((t) => `"${t.slice(0, 60)}"`).join(', ')}`)
  if (removed.length > 0) parts.push(`Removed: ${removed.slice(0, 3).map((t) => `"${t.slice(0, 60)}"`).join(', ')}`)
  for (const wc of windowChanges) parts.push(`Window ${wc.type}: ${wc.windowId}`)

  return {
    newTexts: added,
    removedTexts: removed,
    windowChanges,
    isSignificant,
    summary: parts.join('. ') || 'No changes',
    timestamp: Date.now(),
  }
}
