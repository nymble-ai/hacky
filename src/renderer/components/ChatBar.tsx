// ChatBar: collapsible chat with focus mode and Dashboard/Memory tabs

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { COLORS } from '../../shared/constants'
import { useChat } from '../hooks/useChat'
import DashboardTab from './DashboardTab'
import MemoryTab from './MemoryTab'
import type { ClaudeAnnotation } from '../../shared/types'

type ChatState = 'pill' | 'bar' | 'panel' | 'focus'
type TabId = 'chat' | 'dashboard' | 'memory'

interface ChatBarProps {
  onFocusChange?: (isFocused: boolean) => void
  annotations?: ClaudeAnnotation[]
  sessionSummary?: string
}

export default function ChatBar({ onFocusChange, annotations = [], sessionSummary = '' }: ChatBarProps) {
  const [state, setState] = useState<ChatState>('pill')
  const [activeTab, setActiveTab] = useState<TabId>('chat')
  const [input, setInput] = useState('')
  const { messages, sendMessage, isTyping } = useChat()
  const inputRef = useRef<HTMLInputElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (state !== 'pill' && activeTab === 'chat' && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [state, activeTab])

  const handleMouseEnter = useCallback(() => {
    window.api.setOverlayInteractive(true)
  }, [])

  const handleMouseLeave = useCallback(() => {
    window.api.setOverlayInteractive(false)
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (messages.length > 0 && state === 'pill') {
      setState('bar')
    }
  }, [messages, state])

  useEffect(() => {
    window.api.onToggleChat(() => {
      setState((s) => {
        const next = s === 'pill' ? 'bar' : s === 'bar' ? 'panel' : 'bar'
        if (next !== 'pill') {
          setActiveTab('chat')
          setTimeout(() => inputRef.current?.focus(), 150)
        }
        return next
      })
    })
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        setState((s) => (s === 'focus' ? 'panel' : 'focus'))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    onFocusChange?.(state === 'focus')
  }, [state, onFocusChange])

  const handleSubmit = useCallback(() => {
    if (!input.trim()) return
    sendMessage(input)
    setInput('')
  }, [input, sendMessage])

  const visibleMessages = state === 'bar' ? messages.slice(-3) : messages
  const showTabs = state === 'panel' || state === 'focus'
  const isFocus = state === 'focus'

  if (state === 'pill') {
    return (
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{ position: 'fixed', bottom: 16, left: 16, zIndex: 10002, pointerEvents: 'auto' }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          onClick={() => { setState('bar'); setActiveTab('chat'); setTimeout(() => inputRef.current?.focus(), 150) }}
          style={{
            padding: '8px 16px',
            borderRadius: 20,
            background: COLORS.chatBg,
            backdropFilter: 'blur(12px)',
            border: `1px solid ${COLORS.chatBorder}`,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            userSelect: 'none',
          }}
        >
          <span style={{ color: COLORS.claudeAnnotation, fontSize: 14 }}>✦</span>
          <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, fontFamily: FONT }}>
            {isTyping ? 'Thinking...' : 'Claude'}
          </span>
          <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: 10 }}>⌘⇧C</span>
        </motion.div>
      </div>
    )
  }

  const containerStyle: React.CSSProperties = isFocus
    ? {
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 10003,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'auto',
      }
    : {
        position: 'fixed',
        bottom: 16,
        left: 16,
        zIndex: 10002,
        pointerEvents: 'auto',
      }

  const panelWidth = isFocus ? 800 : 400
  const panelHeight = isFocus ? 'calc(100vh - 80px)' : state === 'panel' ? '60vh' : 150

  return (
    <div onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} style={containerStyle}>
      {isFocus && (
        <div
          onClick={() => { setState('panel'); window.api.setOverlayInteractive(false) }}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
          }}
        />
      )}

      <motion.div
        layout
        transition={{ duration: 0.2 }}
        style={{
          width: panelWidth,
          height: panelHeight,
          borderRadius: 12,
          background: COLORS.chatBg,
          backdropFilter: 'blur(16px)',
          border: `1px solid ${COLORS.chatBorder}`,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          borderBottom: `1px solid ${COLORS.chatBorder}`,
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: COLORS.claudeAnnotation, fontSize: 13 }}>✦</span>
            <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12, fontFamily: FONT, fontWeight: 500 }}>
              Claude
            </span>
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            {state === 'bar' && (
              <HeaderBtn icon="⤢" title="Panel" onClick={() => setState('panel')} />
            )}
            {state === 'panel' && (
              <>
                <HeaderBtn icon="⤢" title="Focus (⌘⇧F)" onClick={() => setState('focus')} />
                <HeaderBtn icon="⤡" title="Collapse" onClick={() => setState('bar')} />
              </>
            )}
            {isFocus && (
              <HeaderBtn icon="⤡" title="Exit focus" onClick={() => setState('panel')} />
            )}
            <HeaderBtn icon="✕" title="Close" onClick={() => { setState('pill'); window.api.setOverlayInteractive(false) }} />
          </div>
        </div>

        {/* Tab bar (panel + focus only) */}
        {showTabs && (
          <div style={{
            display: 'flex',
            borderBottom: `1px solid ${COLORS.chatBorder}`,
            flexShrink: 0,
          }}>
            {(['chat', 'dashboard', 'memory'] as TabId[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  flex: 1,
                  padding: '6px 0',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: activeTab === tab ? `2px solid ${COLORS.claudeAnnotation}` : '2px solid transparent',
                  color: activeTab === tab ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.4)',
                  fontSize: 11,
                  fontFamily: FONT,
                  fontWeight: 500,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                  transition: 'color 0.15s, border-color 0.15s',
                }}
              >
                {tab === 'chat' ? '💬 Chat' : tab === 'dashboard' ? '📊 Dashboard' : '🧠 Memory'}
              </button>
            ))}
          </div>
        )}

        {/* Tab content */}
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {(!showTabs || activeTab === 'chat') && (
            <>
              {/* Messages */}
              <div style={{
                flex: 1,
                overflowY: 'auto',
                padding: '8px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}>
                {visibleMessages.map((msg) => (
                  <div
                    key={msg.id}
                    style={{
                      alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                      maxWidth: '85%',
                      padding: '6px 10px',
                      borderRadius: 8,
                      fontSize: 12,
                      lineHeight: 1.4,
                      fontFamily: FONT,
                      background: msg.role === 'user'
                        ? 'rgba(255,255,255,0.1)'
                        : `${COLORS.claudeAnnotation}20`,
                      color: 'rgba(255,255,255,0.85)',
                      border: msg.role === 'claude'
                        ? `1px solid ${COLORS.claudeAnnotation}30`
                        : '1px solid rgba(255,255,255,0.08)',
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {msg.content}
                  </div>
                ))}
                {isTyping && (
                  <div style={{
                    alignSelf: 'flex-start',
                    padding: '6px 10px',
                    borderRadius: 8,
                    fontSize: 12,
                    color: 'rgba(255,255,255,0.4)',
                    fontFamily: FONT,
                  }}>
                    Thinking...
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div style={{ padding: '8px 12px', borderTop: `1px solid ${COLORS.chatBorder}`, flexShrink: 0 }}>
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleSubmit()
                    }
                  }}
                  placeholder="Talk to Claude..."
                  style={{
                    width: '100%',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 8,
                    padding: '8px 10px',
                    color: 'rgba(255,255,255,0.9)',
                    fontSize: 12,
                    fontFamily: FONT,
                    outline: 'none',
                  }}
                />
              </div>
            </>
          )}

          {showTabs && activeTab === 'dashboard' && (
            <DashboardTab active={activeTab === 'dashboard'} annotations={annotations} />
          )}

          {showTabs && activeTab === 'memory' && (
            <MemoryTab active={activeTab === 'memory'} sessionSummary={sessionSummary} />
          )}
        </div>
      </motion.div>
    </div>
  )
}

const FONT = '-apple-system, BlinkMacSystemFont, sans-serif'

function HeaderBtn({ icon, title, onClick }: { icon: string; title: string; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      title={title}
      style={{
        width: 20,
        height: 20,
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        fontSize: 11,
        color: 'rgba(255,255,255,0.4)',
        transition: 'color 0.15s',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.color = 'rgba(255,255,255,0.9)' }}
      onMouseLeave={(e) => { e.currentTarget.style.color = 'rgba(255,255,255,0.4)' }}
    >
      {icon}
    </div>
  )
}
