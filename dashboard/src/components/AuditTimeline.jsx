import { useState, useEffect, useRef } from 'react'
import { GATEWAY_URL } from '../config.js'

function ResultBadge({ result, routing }) {
  if (result === 'ALLOW') return <span className="badge-green font-mono text-xs">ALLOW</span>
  if (result === 'DENY') return <span className="badge-red font-mono text-xs">DENY</span>
  if (result === 'CONDITIONAL') return <span className="badge-amber font-mono text-xs">CONDITIONAL</span>
  if (result === 'written') return <span className="badge-blue font-mono text-xs">WRITE</span>
  if (result === 'deleted') return <span className="badge-gray font-mono text-xs">DELETE</span>
  if (Array.isArray(result)) return <span className="badge-blue font-mono text-xs">[{result.length}]</span>
  return <span className="badge-gray font-mono text-xs">{String(result)}</span>
}

function RoutingBadge({ routing }) {
  if (routing === 'shadow') return <span className="badge-amber text-xs">shadow</span>
  if (routing === 'legacy') return <span className="badge-red text-xs">legacy</span>
  return <span className="badge-blue text-xs">spicedb</span>
}

export default function AuditTimeline() {
  const [entries, setEntries] = useState([])
  const [disagreementsOnly, setDisagreementsOnly] = useState(false)
  const [paused, setPaused] = useState(false)
  const [selected, setSelected] = useState(null)
  const bottomRef = useRef(null)
  const intervalRef = useRef(null)

  const scrollRef = useRef(null)

  const fetchAudit = async () => {
    try {
      const res = await fetch(`${GATEWAY_URL}/api/audit?limit=150${disagreementsOnly ? '&disagreements_only=true' : ''}`)
      const data = await res.json()
      setEntries(data.entries || [])
    } catch (e) {
      // ignore
    }
  }

  useEffect(() => {
    fetchAudit()
    if (!paused) {
      intervalRef.current = setInterval(fetchAudit, 1000)
    }
    return () => clearInterval(intervalRef.current)
  }, [paused, disagreementsOnly])

  // Scroll to top (newest entry) when entries update and not paused
  useEffect(() => {
    if (!paused && scrollRef.current) {
      scrollRef.current.scrollTop = 0
    }
  }, [entries.length, paused])

  const clearAudit = async () => {
    await fetch(`${GATEWAY_URL}/api/relationships/all`, { method: 'DELETE' })
    setEntries([])
  }

  const displayEntries = [...entries].reverse()

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 px-4 py-2 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="section-label">Audit Log</span>
          <span className="text-xs text-text-muted">{entries.length} entries</span>
          {!paused && <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />}
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={disagreementsOnly}
              onChange={e => setDisagreementsOnly(e.target.checked)}
              className="w-3 h-3 accent-warning"
            />
            <span className="text-xs text-text-secondary">Disagreements only</span>
          </label>
          <button
            onClick={() => setPaused(p => !p)}
            className="btn btn-ghost text-xs"
          >
            {paused ? '▶ Resume' : '⏸ Pause'}
          </button>
        </div>
      </div>

      {/* Table header */}
      <div className="flex-shrink-0 grid grid-cols-12 gap-2 px-4 py-1.5 border-b border-border bg-surface-2/50 mono text-text-muted text-xs">
        <div className="col-span-1">Time</div>
        <div className="col-span-2">Source</div>
        <div className="col-span-1">Op</div>
        <div className="col-span-2">Subject</div>
        <div className="col-span-1">Permission</div>
        <div className="col-span-2">Resource</div>
        <div className="col-span-1">Route</div>
        <div className="col-span-1">Result</div>
        <div className="col-span-1">ms</div>
      </div>

      {/* Entries + Detail split */}
      <div className="flex-1 overflow-hidden flex">
        {/* Entry list */}
        <div className={`overflow-y-auto ${selected ? 'w-2/5 border-r border-border' : 'w-full'}`} ref={scrollRef}>
          {displayEntries.length === 0 ? (
            <div className="flex items-center justify-center h-full text-text-muted text-sm">
              No audit entries yet — execute a scenario step
            </div>
          ) : (
            displayEntries.map(entry => (
              <div
                key={entry.id}
                onClick={() => setSelected(selected?.id === entry.id ? null : entry)}
                className={`grid grid-cols-12 gap-2 px-4 py-1.5 border-b border-border/50 mono text-xs cursor-pointer transition-colors ${
                  entry.disagreement ? 'bg-warning/5 hover:bg-warning/10' : 'hover:bg-surface-3/50'
                } ${selected?.id === entry.id ? 'bg-accent/10' : ''}`}
              >
                <div className="col-span-1 text-text-muted">{entry.timestamp_human}</div>
                <div className="col-span-2 text-text-secondary truncate">{entry.source}</div>
                <div className="col-span-1 text-text-muted">{entry.operation}</div>
                <div className="col-span-2 text-text-primary truncate">{entry.subject_id || '—'}</div>
                <div className="col-span-1 text-text-secondary truncate">{entry.permission || entry.relation || '—'}</div>
                <div className="col-span-2 text-text-secondary truncate">{entry.resource_id || '—'}</div>
                <div className="col-span-1"><RoutingBadge routing={entry.routing} /></div>
                <div className="col-span-1"><ResultBadge result={entry.result} routing={entry.routing} /></div>
                <div className="col-span-1 text-text-muted">{entry.latency_ms?.toFixed(1)}</div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>
        {/* Detail panel - right side when selected */}
        {selected && (
          <div className="w-3/5 overflow-y-auto bg-surface-2 p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-text-primary">Entry Detail</span>
              <button onClick={() => setSelected(null)} className="text-text-muted hover:text-text-primary text-xs">✕ Close</button>
            </div>
            <div className="space-y-2">
              {Object.entries(selected).filter(([k]) => selected[k] !== null && selected[k] !== undefined).map(([k, v]) => (
                <div key={k} className="flex gap-2 text-xs">
                  <span className="text-text-muted font-mono w-32 flex-shrink-0">{k}:</span>
                  <span className="text-text-secondary font-mono break-all">{typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
