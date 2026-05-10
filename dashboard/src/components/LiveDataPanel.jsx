import { useState, useEffect, useCallback } from 'react'
import { GATEWAY_URL } from '../config.js'

const REL_COLORS = {
  owner:         '#6366f1',
  holder:        '#6366f1',
  delegate_view: '#10b981',
  attorney:      '#f59e0b',
  ops_agent:     '#3b82f6',
  blocked:       '#ef4444',
}

function toTupleString(rel) {
  const resource = `${rel.resource_type}:${rel.resource_id}`
  const subject  = `${rel.subject_type}:${rel.subject_id}`
  const caveat   = rel.caveat_name ? `[${rel.caveat_name}]` : ''
  return `${resource}#${rel.relation}@${subject}${caveat}`
}

export default function LiveDataPanel() {
  const [relationships, setRelationships] = useState([])
  const [filter, setFilter]   = useState('')
  const [loading, setLoading] = useState(false)
  const [view, setView]       = useState('table') // 'table' | 'tuples' | 'json'
  const [copied, setCopied]   = useState(false)

  const fetch_ = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`${GATEWAY_URL}/api/relationships`)
      const data = await res.json()
      setRelationships(data.relationships || [])
    } catch (e) {}
    setLoading(false)
  }, [])

  useEffect(() => {
    fetch_()
    const interval = setInterval(fetch_, 3000)
    return () => clearInterval(interval)
  }, [fetch_])

  const filtered = filter
    ? relationships.filter(r =>
        r.resource_id?.includes(filter) ||
        r.subject_id?.includes(filter) ||
        r.relation?.includes(filter)
      )
    : relationships

  const copyRaw = () => {
    const text = view === 'json'
      ? JSON.stringify(filtered, null, 2)
      : filtered.map(toTupleString).join('\n')
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 flex items-center gap-2 px-4 py-2 border-b border-border">
        <span className="section-label">Live Data</span>
        <input
          type="text"
          placeholder="Filter…"
          value={filter}
          onChange={e => setFilter(e.target.value)}
          className="flex-1 max-w-[180px] text-xs bg-surface-2 border border-border rounded px-2 py-1 text-text-secondary placeholder-text-muted"
        />
        <span className="text-xs text-text-muted">{filtered.length} tuples</span>
        {loading && <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />}

        {/* View switcher */}
        <div className="flex items-center gap-0.5 ml-auto bg-surface-3 rounded p-0.5">
          {[['table', 'Table'], ['tuples', 'Tuples'], ['json', 'JSON']].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setView(id)}
              className={`px-2 py-0.5 rounded text-xs transition-colors ${
                view === id ? 'bg-surface-2 text-text-primary shadow-sm' : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {(view === 'tuples' || view === 'json') && (
          <button onClick={copyRaw} className="text-xs text-text-muted hover:text-text-primary transition-colors">
            {copied ? '✓ Copied' : 'Copy'}
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex items-center justify-center h-full text-text-muted text-sm">
            {relationships.length === 0 ? 'No relationships yet — run a scenario step' : 'No matches'}
          </div>
        ) : view === 'table' ? (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-2/50 sticky top-0">
                <th className="text-left px-4 py-2 text-text-muted font-medium">Resource</th>
                <th className="text-left px-2 py-2 text-text-muted font-medium">Relation</th>
                <th className="text-left px-2 py-2 text-text-muted font-medium">Subject</th>
                <th className="text-left px-2 py-2 text-text-muted font-medium">Caveat</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((rel, i) => {
                const color = REL_COLORS[rel.relation] || '#94a3b8'
                return (
                  <tr key={i} className={`border-b border-border/30 ${i % 2 === 0 ? '' : 'bg-surface-2/20'}`}>
                    <td className="px-4 py-2 font-mono text-text-secondary">
                      <span className="text-text-muted">{rel.resource_type}:</span>
                      <span className="text-text-primary ml-0.5">{rel.resource_id}</span>
                    </td>
                    <td className="px-2 py-2">
                      <span className="px-2 py-0.5 rounded font-medium text-[10px]" style={{ background: color + '20', color }}>
                        {rel.relation}
                      </span>
                    </td>
                    <td className="px-2 py-2 font-mono text-text-secondary">
                      <span className="text-text-muted">{rel.subject_type}:</span>
                      <span className="text-text-primary ml-0.5">{rel.subject_id}</span>
                    </td>
                    <td className="px-2 py-2 text-text-muted font-mono text-[10px]">
                      {rel.caveat_name || '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : view === 'tuples' ? (
          <div className="p-4">
            <div className="text-[10px] text-text-muted mb-2 font-mono">
              SpiceDB Zanzibar tuple format: resource_type:id#relation@subject_type:id
            </div>
            <div className="space-y-1">
              {filtered.map((rel, i) => {
                const color = REL_COLORS[rel.relation] || '#94a3b8'
                const tuple = toTupleString(rel)
                const [resource, rest] = tuple.split('#')
                const [relation, subject] = rest.split('@')
                return (
                  <div key={i} className="font-mono text-xs bg-surface-2 rounded px-3 py-1.5 flex items-center gap-0">
                    <span className="text-text-secondary">{resource}</span>
                    <span className="text-text-muted">#</span>
                    <span className="font-bold" style={{ color }}>{relation.replace(/\[.*$/, '')}</span>
                    {rel.caveat_name && <span className="text-warning text-[10px]">[{rel.caveat_name}]</span>}
                    <span className="text-text-muted">@</span>
                    <span className="text-text-secondary">{subject}</span>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="p-4">
            <pre className="font-mono text-xs text-text-secondary bg-surface-2 rounded p-3 overflow-x-auto leading-relaxed">
              {JSON.stringify(filtered, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  )
}
