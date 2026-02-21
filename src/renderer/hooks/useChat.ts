// Hook: manages chat state (messages, send/receive via IPC)

import { useState, useEffect, useCallback } from 'react'
import type { ChatMessage } from '../../shared/types'

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isTyping, setIsTyping] = useState(false)

  useEffect(() => {
    window.api.onChatResponse((event) => {
      setMessages((prev) => [...prev, event.message])
      setIsTyping(false)
    })
  }, [])

  const sendMessage = useCallback((text: string) => {
    if (!text.trim()) return

    const userMsg: ChatMessage = {
      id: `chat-user-${Date.now()}`,
      role: 'user',
      content: text.trim(),
      timestamp: Date.now(),
    }
    setMessages((prev) => [...prev, userMsg])
    setIsTyping(true)
    window.api.sendChatMessage(text.trim())
  }, [])

  return { messages, sendMessage, isTyping }
}
