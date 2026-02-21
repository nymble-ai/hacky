// ChatBar: collapsible chat interface for direct communication with Claude

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { COLORS } from '../../shared/constants'
import { useChat } from '../hooks/useChat'

type ChatState = 'pill' | 'bar' | 'panel'

export default function ChatBar() {
  const [state, setState] = useState<ChatState>('pill')
  const [input, setInput] = useState('')
  const { messages, sendMessage, isTyping } = useChat()
  const inputRef = useRef<HTMLInputElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (state !== 'pill' && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [state])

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
      setState((s) => (s === 'pill' ? 'bar' : s === 'bar' ? 'panel' : 'bar'))
    })
  }, [])

  const handleSubmit = useCallback(() => {
    if (!input.trim()) return
    sendMessage(input)
    setInput('')
  }, [input, sendMessage])

  const visibleMessages = state === 'bar' ? messages.slice(-3) : messages

  const height = state === 'panel' ? '60vh' : state === 'bar' ? 150 : 36

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        position: 'fixed',
        bottom: 16,
        left: 16,
        zIndex: 10002,
        pointerEvents: 'auto',
      }}
    >
      <AnimatePresence mode="wait">
        {state === 'pill' ? (
          <motion.div
            key="pill"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            onClick={() => setState('bar')}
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
            <span style={{
              color: 'rgba(255,255,255,0.6)',
              fontSize: 12,
              fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
            }}>
              {isTyping ? 'Thinking...' : 'Claude'}
            </span>
            <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: 10 }}>⌘⇧C</span>
          </motion.div>
        ) : (
          <motion.div
            key="expanded"
            initial={{ opacity: 0, y: 20, height: 36 }}
            animate={{ opacity: 1, y: 0, height }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2 }}
            style={{
              width: 400,
              borderRadius: 12,
              background: COLORS.chatBg,
              backdropFilter: 'blur(16px)',
              border: `1px solid ${COLORS.chatBorder}`,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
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
                <span style={{
                  color: 'rgba(255,255,255,0.8)',
                  fontSize: 12,
                  fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
                  fontWeight: 500,
                }}>
                  Claude
                </span>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <ChatAction
                  icon={state === 'bar' ? '⤢' : '⤡'}
                  title={state === 'bar' ? 'Expand' : 'Collapse'}
                  onClick={() => setState(state === 'bar' ? 'panel' : 'bar')}
                />
                <ChatAction icon="✕" title="Close" onClick={() => setState('pill')} />
              </div>
            </div>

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
                    fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
                    background: msg.role === 'user'
                      ? 'rgba(255,255,255,0.1)'
                      : `${COLORS.claudeAnnotation}20`,
                    color: 'rgba(255,255,255,0.85)',
                    border: msg.role === 'claude'
                      ? `1px solid ${COLORS.claudeAnnotation}30`
                      : '1px solid rgba(255,255,255,0.08)',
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
                  fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
                }}>
                  Thinking...
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div style={{
              padding: '8px 12px',
              borderTop: `1px solid ${COLORS.chatBorder}`,
              flexShrink: 0,
            }}>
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
                  fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
                  outline: 'none',
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function ChatAction({ icon, title, onClick }: { icon: string; title: string; onClick: () => void }) {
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
