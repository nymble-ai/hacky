// DashboardTab: real-time system state for debugging and monitoring

import { COLORS } from '../../shared/constants'
import { useDashboard } from '../hooks/useDashboard'
import type { ClaudeAnnotation } from '../../shared/types'

interface DashboardTabProps {
  active: boolean
  annotations: ClaudeAnnotation[]
}

export default function DashboardTab({ active, annotations }: DashboardTabProps) {
  const { watcherLog, status } = useDashboard(active)

  return (
    <div style={{ padding: '12px 16px', overflowY: 'auto', height: '100%' }}>
      {/* System Status */}
      <Section title="System Status">
        {status ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 16px' }}>
            <StatusItem label="Screenpipe" value={status.screenpipeConnected ? 'Connected' : 'Offline'} ok={status.screenpipeConnected} />
            <StatusItem label="Memory Server" value={status.memoryConnected ? 'Connected' : 'Offline'} ok={status.memoryConnected} />
            <StatusItem label="Windows" value={String(status.windowCount)} />
            <StatusItem label="OCR entries" value={String(status.textMapSize)} />
            <StatusItem label="Annotations" value={String(status.annotationCount)} />
            <StatusItem label="Intent" value={status.sessionIntent ?? 'None'} />
          </div>
        ) : (
          <div style={dimText}>Loading...</div>
        )}
      </Section>

      {/* Cascade Metrics */}
      <Section title="Cascade Calls">
        {status && (
          <div style={{ display: 'flex', gap: 16 }}>
            <Metric label="Watcher" value={status.watcherCalls} />
            <Metric label="Analyst" value={status.analystCalls} />
          </div>
        )}
      </Section>

      {/* Active Annotations */}
      <Section title={`Active Annotations (${annotations.filter((a) => a.status === 'active').length})`}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 200, overflowY: 'auto' }}>
          {annotations.filter((a) => a.status === 'active').map((a) => {
            const age = Math.round((Date.now() - a.createdAt) / 1000)
            return (
              <div key={a.id} style={{
                padding: '4px 8px',
                borderRadius: 6,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.06)',
                fontSize: 10,
                color: 'rgba(255,255,255,0.7)',
                fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
              }}>
                <span style={{ color: COLORS.claudeAnnotation, marginRight: 6 }}>{a.category}</span>
                <span style={{ opacity: 0.5 }}>conf:{Math.round(a.confidence * 100)}% {age}s ago</span>
                <div style={{ marginTop: 2, opacity: 0.8 }}>{a.content.slice(0, 80)}{a.content.length > 80 ? '...' : ''}</div>
              </div>
            )
          })}
          {annotations.filter((a) => a.status === 'active').length === 0 && (
            <div style={dimText}>No active annotations</div>
          )}
        </div>
      </Section>

      {/* Watcher Activity Log */}
      <Section title={`Watcher Log (${watcherLog.length})`}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 250, overflowY: 'auto' }}>
          {watcherLog.slice().reverse().slice(0, 30).map((entry, i) => {
            const time = new Date(entry.timestamp).toLocaleTimeString()
            return (
              <div key={i} style={{
                padding: '3px 6px',
                borderRadius: 4,
                background: entry.escalated ? `${COLORS.claudeAnnotation}10` : 'transparent',
                borderLeft: entry.escalated ? `2px solid ${COLORS.claudeAnnotation}` : '2px solid transparent',
                fontSize: 10,
                color: 'rgba(255,255,255,0.6)',
                fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
              }}>
                <span style={{ opacity: 0.4, marginRight: 6 }}>{time}</span>
                {entry.escalated && <span style={{ color: COLORS.claudeAnnotation, marginRight: 4 }}>ESCALATED</span>}
                <span>{entry.noticed}</span>
              </div>
            )
          })}
          {watcherLog.length === 0 && (
            <div style={dimText}>No watcher activity yet</div>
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

function StatusItem({ label, value, ok }: { label: string; value: string; ok?: boolean }) {
  return (
    <div style={{ fontSize: 11, fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif' }}>
      <span style={{ color: 'rgba(255,255,255,0.5)' }}>{label}: </span>
      <span style={{ color: ok === undefined ? 'rgba(255,255,255,0.8)' : ok ? '#4ADE80' : '#EF4444' }}>{value}</span>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ textAlign: 'center' as const }}>
      <div style={{ fontSize: 20, fontWeight: 600, color: 'rgba(255,255,255,0.9)', fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif' }}>{value}</div>
      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif' }}>{label}</div>
    </div>
  )
}

const dimText: React.CSSProperties = {
  fontSize: 11,
  color: 'rgba(255,255,255,0.3)',
  fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
}
