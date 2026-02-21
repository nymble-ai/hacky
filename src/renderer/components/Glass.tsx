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

const SIZES = ['s', 'm', 'l', 'xl'] as const
const SIZE_LABELS: Record<string, string> = { s: 'S', m: 'M', l: 'L', xl: 'XL' }

export default function Glass({ mode, currentTool }: GlassProps) {
  const [editor, setEditor] = useState<Editor | null>(null)
  const [colorIndex, setColorIndex] = useState(0)
  const [sizeIndex, setSizeIndex] = useState(2) // default 'l'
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
    ed.setStyleForNextShapes(DefaultSizeStyle, 'l')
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

  // C = cycle color, S = cycle size, Shift+1..6 = direct color pick
  useEffect(() => {
    if (mode !== 'draw' || !editor) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      if (e.key.toLowerCase() === 'c' && !e.shiftKey) {
        e.preventDefault()
        const next = (colorIndex + 1) % BRIGHT_COLORS.length
        applyColor(next)
        return
      }

      if (e.key.toLowerCase() === 's' && !e.shiftKey) {
        e.preventDefault()
        const next = (sizeIndex + 1) % SIZES.length
        setSizeIndex(next)
        editor.setStyleForNextShapes(DefaultSizeStyle, SIZES[next])
        editor.setStyleForSelectedShapes(DefaultSizeStyle, SIZES[next])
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
  }, [mode, editor, colorIndex, sizeIndex, applyColor])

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
        <>
          <ColorPicker
            colors={BRIGHT_COLORS}
            activeIndex={colorIndex}
            onSelect={applyColor}
          />
          {/* Size indicator */}
          <div style={{
            position: 'fixed',
            bottom: 14,
            right: 60,
            zIndex: 99999,
            pointerEvents: 'auto',
            padding: '4px 10px',
            borderRadius: 12,
            background: 'rgba(0,0,0,0.5)',
            backdropFilter: 'blur(8px)',
            color: 'rgba(255,255,255,0.7)',
            fontSize: 11,
            fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
            fontWeight: 500,
            cursor: 'pointer',
            userSelect: 'none',
          }}
          onClick={() => {
            const next = (sizeIndex + 1) % SIZES.length
            setSizeIndex(next)
            editor?.setStyleForNextShapes(DefaultSizeStyle, SIZES[next])
            editor?.setStyleForSelectedShapes(DefaultSizeStyle, SIZES[next])
          }}
          title="Click or press S to cycle size"
          >
            Size: {SIZE_LABELS[SIZES[sizeIndex]]}
          </div>
        </>
      )}
    </div>
  )
}
