// MemoryTab: browse, search, and delete Claude's long-term memories

import { useState } from 'react'
import { COLORS } from '../../shared/constants'
import { useMemoryBrowser } from '../hooks/useMemoryBrowser'

interface MemoryTabProps {
  active: boolean
  sessionSummary: string
}

export default function MemoryTab({ active, sessionSummary }: MemoryTabProps) {
  const { results, loading, search, deleteMemory } = useMemoryBrowser(active)
  const [searchInput, setSearchInput] = useState('')

  return (
    <div style={{ padding: '12px 16px', overflowY: 'auto', height: '100%' }}>
      {/* This Session */}
      <Section title="This Session">
        <div style={{
          padding: '8px 10px',
          borderRadius: 8,
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.06)',
          fontSize: 11,
          lineHeight: 1.5,
          color: 'rgba(255,255,255,0.6)',
          fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
          maxHeight: 120,
          overflowY: 'auto',
        }}>
          {sessionSummary || 'No session context yet. Start interacting with Claude to build context.'}
        </div>
      </Section>

      {/* Long-term Memories */}
      <Section title="What Claude Remembers">
        <div style={{ marginBottom: 8 }}>
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') search(searchInput)
            }}
            placeholder="Search memories..."
            style={{
              width: '100%',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 6,
              padding: '6px 8px',
              color: 'rgba(255,255,255,0.9)',
              fontSize: 11,
              fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
              outline: 'none',
            }}
          />
        </div>

        {loading && <div style={dimText}>Searching...</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {results.map((mem) => (
            <div key={mem.id} style={{
              padding: '8px 10px',
              borderRadius: 8,
              background: `${COLORS.claudeAnnotation}08`,
              border: `1px solid ${COLORS.claudeAnnotation}15`,
              position: 'relative',
            }}>
              <div
                onClick={() => deleteMemory(mem.id)}
                title="Delete this memory"
                style={{
                  position: 'absolute',
                  top: 4,
                  right: 6,
                  width: 16,
                  height: 16,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: 9,
                  color: 'rgba(255,255,255,0.3)',
                  transition: 'color 0.15s',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = '#EF4444' }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'rgba(255,255,255,0.3)' }}
              >
                ✕
              </div>

              <div style={{
                fontSize: 11,
                lineHeight: 1.4,
                color: 'rgba(255,255,255,0.8)',
                fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
                paddingRight: 20,
              }}>
                {mem.text}
              </div>

              {mem.topics.length > 0 && (
                <div style={{ display: 'flex', gap: 4, marginTop: 4, flexWrap: 'wrap' }}>
                  {mem.topics.map((t) => (
                    <span key={t} style={{
                      padding: '1px 6px',
                      borderRadius: 4,
                      background: `${COLORS.claudeAnnotation}20`,
                      fontSize: 9,
                      color: COLORS.claudeAnnotation,
                      fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
                    }}>
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}

          {!loading && results.length === 0 && (
            <div style={dimText}>
              {active ? 'No memories found. Claude will build memories as you interact.' : ''}
            </div>
          )}
        </div>
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{
        fontSize: 10,
        fontWeight: 600,
        textTransform: 'uppercase' as const,
        letterSpacing: '0.08em',
        color: 'rgba(255,255,255,0.4)',
        marginBottom: 6,
        fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
      }}>{title}</div>
      {children}
    </div>
  )
}

const dimText: React.CSSProperties = {
  fontSize: 11,
  color: 'rgba(255,255,255,0.3)',
  fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
}
