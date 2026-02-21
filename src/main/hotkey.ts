// Global hotkey registration for toggling draw/interact-through modes

import { globalShortcut } from 'electron'
import { HOTKEY } from '../shared/constants'
import type { GlassMode } from '../shared/types'

let currentMode: GlassMode = 'interact-through'
let onToggle: ((mode: GlassMode) => void) | null = null

export function registerHotkey(callback: (mode: GlassMode) => void): void {
  onToggle = callback

  const registered = globalShortcut.register(HOTKEY, () => {
    currentMode = currentMode === 'interact-through' ? 'draw' : 'interact-through'
    onToggle?.(currentMode)
  })

  if (!registered) {
    console.error(`[hotkey] Failed to register global shortcut: ${HOTKEY}`)
  } else {
    console.log(`[hotkey] Registered global shortcut: ${HOTKEY}`)
  }
}

export function unregisterHotkey(): void {
  globalShortcut.unregisterAll()
  onToggle = null
}

export function getCurrentMode(): GlassMode {
  return currentMode
}
