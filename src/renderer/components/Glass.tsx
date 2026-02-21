// The glass drawing surface: tldraw with transparent background, stripped UI

import { useCallback, useEffect, useRef, useState } from 'react'
import { Tldraw, Editor, TLComponents, DefaultColorStyle, DefaultSizeStyle } from 'tldraw'
import 'tldraw/tldraw.css'
import { useGestureCapture } from '../hooks/useGestureCapture'
import ColorPicker from './ColorPicker'
import type { GlassMode, DrawTool } from '../../shared/types'

const TOOL_MAP: Record<DrawTool, string> = {
  draw: 'draw',
  arrow: 'arrow',
  note: 'note',
}

const BRIGHT_COLORS = ['yellow', 'orange', 'red', 'white', 'light-blue', 'light-green'] as const
export type BrightColor = (typeof BRIGHT_COLORS)[number]

const components: TLComponents = {
  Background: () => null,
}

interface GlassProps {
  mode: GlassMode
  currentTool: DrawTool
}

export default function Glass({ mode, currentTool }: GlassProps) {
  const [editor, setEditor] = useState<Editor | null>(null)
  const [colorIndex, setColorIndex] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  useGestureCapture(editor, mode)

  const applyColor = useCallback(
    (index: number) => {
      if (!editor) return
      const color = BRIGHT_COLORS[index]
      editor.setStyleForNextShapes(DefaultColorStyle, color)
      editor.setStyleForSelectedShapes(DefaultColorStyle, color)
      setColorIndex(index)
    },
    [editor]
  )

  const handleMount = useCallback((ed: Editor) => {
    setEditor(ed)
    ed.updateInstanceState({ isDebugMode: false })
    ed.setStyleForNextShapes(DefaultColorStyle, 'yellow')
    ed.setStyleForNextShapes(DefaultSizeStyle, 'xl')
    // Disable pan/zoom but keep shapes interactive
    ed.setCameraOptions({
      isLocked: false,
      panSpeed: 0,
      zoomSpeed: 0,
      wheelBehavior: 'none',
      zoomSteps: [1],
    })
    ed.setCurrentTool('draw')
  }, [])

  useEffect(() => {
    if (!editor) return
    const targetTool = TOOL_MAP[currentTool]
    if (editor.getCurrentToolId() !== targetTool) {
      editor.setCurrentTool(targetTool)
    }
  }, [editor, currentTool])

  // Force focus into tldraw when entering draw mode
  useEffect(() => {
    if (mode === 'draw' && editor) {
      setTimeout(() => {
        const canvas = containerRef.current?.querySelector('.tl-canvas') as HTMLElement
        canvas?.focus()
        editor.focus()
      }, 100)
    }
  }, [mode, editor])

  // C key cycles color, Shift+1..6 picks directly — no conflict with tldraw shortcuts
  useEffect(() => {
    if (mode !== 'draw' || !editor) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'c' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        const next = (colorIndex + 1) % BRIGHT_COLORS.length
        applyColor(next)
        return
      }

      if (e.shiftKey) {
        const num = parseInt(e.key)
        if (num >= 1 && num <= BRIGHT_COLORS.length) {
          e.preventDefault()
          applyColor(num - 1)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mode, editor, colorIndex, applyColor])

  const isDrawMode = mode === 'draw'

  return (
    <div
      ref={containerRef}
      className={isDrawMode ? 'glass-tldraw-active' : 'glass-tldraw-inactive'}
      style={{
        width: '100vw',
        height: '100vh',
        position: 'absolute',
        top: 0,
        left: 0,
        pointerEvents: isDrawMode ? 'auto' : 'none',
      }}
    >
      <Tldraw
        onMount={handleMount}
        components={components}
        autoFocus={isDrawMode}
        inferDarkMode={false}
      />

      {isDrawMode && (
        <ColorPicker
          colors={BRIGHT_COLORS}
          activeIndex={colorIndex}
          onSelect={applyColor}
        />
      )}
    </div>
  )
}
