import { useState, useEffect, useRef } from 'react'
import { MaximiseOverlay } from './RelationshipGraph.jsx'
import { subscribeToApiCalls } from '../tracedFetch.js'
import { GATEWAY_URL } from '../config.js'

const METHOD_COLORS = { GET: '#6366f1', POST: '#10b981', DELETE: '#ef4444', PUT: '#f59e0b' }

// ── Browser HTTP entry (from tracedFetch) ─────────────────────────────────────

function HttpRow({ entry, selected, onClick }) {
  const color = METHOD_COLORS[entry.method] || '#94a3b8'
  const path = entry.url.replace(/^https?:\/\/[^/]+/, '')
  const statusColor = !entry.status ? 'text-text-muted' : entry.status < 300 ? 'text-success' : 'text-danger'
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-1.5 border-b border-border/30 hover:bg-surface-3/40 transition-colors ${selected ? 'bg-accent/10' : ''}`}
    >
      <div className="flex items-center gap-2 mono text-xs">
        <span className="text-[10px] px-1 rounded font-bold flex-shrink-0" style={{ background: color + '22', color }}>
          {entry.method}
        </span>
        <span className="flex-1 text-text-secondary truncate">{path}</span>
        <span className={`flex-shrink-0 font-mono font-medium text-xs ${statusColor}`}>{entry.status || '—'}</span>
        <span className="text-text-muted flex-shrink-0 text-xs">{entry.latencyMs}ms</span>
      </div>
    </button>
  )
}

function HttpDetail({ entry, onClose }) {
  return (
    <div className="w-3/5 border-l border-border overflow-y-auto bg-surface-2 flex flex-col text-xs">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border flex-shrink-0">
        <span className="font-medium text-text-primary">HTTP Call</span>
        <button onClick={onClose} className="text-text-muted hover:text-text-primary">✕</button>
      </div>
      <div className="p-4 space-y-3">
        <div className="font-mono text-text-muted break-all bg-surface-3 rounded px-2 py-1">{entry.method} {entry.url}</div>
        <div className="flex gap-4">
          <span><span className="text-text-muted">Status: </span><span className={entry.status < 300 ? 'text-success font-mono' : 'text-danger font-mono'}>{entry.status}</span></span>
          <span><span className="text-text-muted">Latency: </span><span className="font-mono text-text-primary">{entry.latencyMs}ms</span></span>
        </div>
        {entry.requestBody && (
          <div>
            <div className="text-text-muted mb-1">Request Body</div>
            <pre className="bg-surface-3 rounded p-2 overflow-x-auto text-text-secondary font-mono leading-relaxed">{JSON.stringify(entry.requestBody, null, 2)}</pre>
          </div>
        )}
        {entry.responseBody && (
          <div>
            <div className="text-text-muted mb-1">Response Body</div>
            <pre className="bg-surface-3 rounded p-2 overflow-x-auto text-text-secondary font-mono leading-relaxed">{JSON.stringify(entry.responseBody, null, 2)}</pre>
          </div>
        )}
        {entry.error && <div className="text-danger font-mono bg-danger/5 rounded px-2 py-1">{entry.error}</div>}
      </div>
    </div>
  )
}

// ── Gateway permission entry (from audit log) ─────────────────────────────────

function AuditRow({ entry, selected, onClick }) {
  const isAllow = entry.result === 'ALLOW'
  const isDeny  = entry.result === 'DENY'
  const resultColor = isAllow ? 'text-success' : isDeny ? 'text-danger' : 'text-warning'
  const opColor = { check: '#6366f1', lookup_resources: '#0ea5e9', lookup_subjects: '#0ea5e9', write: '#10b981', delete: '#ef4444' }[entry.operation] || '#94a3b8'

  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-1.5 border-b border-border/30 hover:bg-surface-3/40 transition-colors ${selected ? 'bg-accent/10' : ''} ${entry.disagreement ? 'bg-warning/5' : ''}`}
    >
      <div className="flex items-center gap-2 mono text-xs">
        <span className="text-[10px] px-1 rounded font-bold flex-shrink-0" style={{ background: opColor + '22', color: opColor }}>
          {entry.operation?.toUpperCase()}
        </span>
        <span className="flex-1 text-text-secondary truncate">
          {entry.permission || entry.relation || '—'}
          {entry.subject_id && <span className="text-text-muted"> · {entry.subject_id}</span>}
          {entry.resource_id && <span className="text-text-muted"> on {entry.resource_id}</span>}
        </span>
        <span className={`flex-shrink-0 font-mono font-medium text-xs ${resultColor}`}>
          {Array.isArray(entry.result) ? `[${entry.result.length}]` : entry.result || '—'}
        </span>
        <span className="text-text-muted flex-shrink-0 text-xs">{entry.latency_ms?.toFixed(1)}ms</span>
      </div>
    </button>
  )
}

function AuditDetail({ entry, onClose }) {
  return (
    <div className="w-3/5 border-l border-border overflow-y-auto bg-surface-2 flex flex-col text-xs">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border flex-shrink-0">
        <span className="font-medium text-text-primary">Permission Decision</span>
        <button onClick={onClose} className="text-text-muted hover:text-text-primary">✕</button>
      </div>
      <div className="p-4 space-y-2">
        {Object.entries(entry)
          .filter(([, v]) => v !== null && v !== undefined)
          .map(([k, v]) => (
            <div key={k} className="flex gap-2">
              <span className="text-text-muted font-mono w-32 flex-shrink-0">{k}:</span>
              <span className="text-text-secondary font-mono break-all">{typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>
            </div>
          ))}
      </div>
    </div>
  )
}

// ── Unified entry wrapper ─────────────────────────────────────────────────────

function EntryRow({ item, selected, onClick }) {
  if (item._kind === 'http') return <HttpRow entry={item} selected={selected} onClick={onClick} />
  return <AuditRow entry={item} selected={selected} onClick={onClick} />
}

function DetailPanel({ item, onClose }) {
  if (!item) return null
  if (item._kind === 'http') return <HttpDetail entry={item} onClose={onClose} />
  return <AuditDetail entry={item} onClose={onClose} />
}

// ── Main inspector ────────────────────────────────────────────────────────────

function InspectorContent({ httpEntries, auditEntries, selected, setSelected, paused, setPaused }) {
  const [tab, setTab] = useState('all') // 'all' | 'http' | 'permission'

  const allItems = [...httpEntries, ...auditEntries]
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
    .reverse()

  const displayed = tab === 'http' ? [...httpEntries].reverse()
    : tab === 'permission' ? [...auditEntries].reverse()
    : allItems

  return (
    <>
      <div className="flex items-center justify-between px-3 py-2 border-b border-border flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="section-label">Call Inspector</span>
          {!paused && <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />}
        </div>
        <div className="flex items-center gap-1">
          {[['all', 'All'], ['http', 'HTTP'], ['permission', 'Permissions']].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-2 py-0.5 rounded text-xs transition-colors ${tab === id ? 'bg-accent/15 text-accent' : 'text-text-muted hover:text-text-secondary'}`}
            >
              {label}
            </button>
          ))}
          <button onClick={() => setPaused(p => !p)} className="btn btn-ghost text-xs ml-1">
            {paused ? '▶' : '⏸'}
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-hidden flex">
        <div className={`overflow-y-auto ${selected ? 'w-2/5' : 'w-full'}`}>
          {displayed.length === 0 ? (
            <div className="px-4 py-6 text-center text-text-muted text-sm mono">
              No calls yet — interact with the banking UI
            </div>
          ) : (
            displayed.map((item, i) => (
              <EntryRow
                key={item.id || item._httpId || i}
                item={item}
                selected={selected?.id === item.id || selected?._httpId === item._httpId}
                onClick={() => setSelected(sel => (sel?.id === item.id || sel?._httpId === item._httpId) ? null : item)}
              />
            ))
          )}
        </div>
        {selected && <DetailPanel item={selected} onClose={() => setSelected(null)} />}
      </div>
    </>
  )
}

export default function CallInspector({ visible, onToggle }) {
  const [httpEntries, setHttpEntries]   = useState([])
  const [auditEntries, setAuditEntries] = useState([])
  const [paused, setPaused]             = useState(false)
  const [maximised, setMaximised]       = useState(false)
  const [selected, setSelected]         = useState(null)
  const pausedRef = useRef(paused)
  const seenAuditIds = useRef(new Set())
  pausedRef.current = paused

  // Subscribe to browser-side HTTP calls
  useEffect(() => {
    return subscribeToApiCalls(entry => {
      if (!pausedRef.current) {
        const item = { ...entry, _kind: 'http', _httpId: entry.id }
        setHttpEntries(prev => [...prev.slice(-49), item])
      }
    })
  }, [])

  // Poll gateway audit log for permission calls
  useEffect(() => {
    const poll = async () => {
      if (pausedRef.current) return
      try {
        const res = await fetch(`${GATEWAY_URL}/api/audit?limit=100`)
        const data = await res.json()
        const newEntries = (data.entries || [])
          .filter(e => !seenAuditIds.current.has(e.id))
          .map(e => ({ ...e, _kind: 'audit', timestamp: new Date(e.timestamp * 1000 || Date.now()) }))
        if (newEntries.length > 0) {
          newEntries.forEach(e => seenAuditIds.current.add(e.id))
          setAuditEntries(prev => [...prev, ...newEntries].slice(-100))
        }
      } catch {}
    }
    poll()
    const interval = setInterval(poll, 1500)
    return () => clearInterval(interval)
  }, [])

  const content = (
    <InspectorContent
      httpEntries={httpEntries}
      auditEntries={auditEntries}
      selected={selected}
      setSelected={setSelected}
      paused={paused}
      setPaused={setPaused}
    />
  )

  if (maximised) {
    return (
      <MaximiseOverlay title="Backend Call Inspector" onClose={() => setMaximised(false)}>
        <div className="h-full flex flex-col bg-sidebar">{content}</div>
      </MaximiseOverlay>
    )
  }

  return (
    <div className={`border-t border-border bg-sidebar transition-all duration-200 ${visible ? '' : 'hidden'}`}>
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border">
        <span className="text-text-muted text-xs">
          {httpEntries.length} HTTP · {auditEntries.length} permission checks
        </span>
        <div className="flex items-center gap-1">
          <button onClick={() => setMaximised(true)} className="text-text-muted hover:text-text-primary transition-colors" title="Maximise">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
          </button>
          <button onClick={onToggle} className="text-text-muted hover:text-text-primary text-sm leading-none ml-1">✕</button>
        </div>
      </div>
      <div style={{ height: 280, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {content}
      </div>
    </div>
  )
}
