import { useState, useEffect, useRef } from 'react'
import { GATEWAY_URL } from '../config.js'

const ROUTING_COLORS = {
  spicedb: '#6366f1',
  legacy:  '#ef4444',
  shadow:  '#f59e0b',
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0
  const idx = Math.ceil((p / 100) * sorted.length) - 1
  return sorted[Math.max(0, idx)].toFixed(1)
}

function computeStats(entries) {
  const byRouting = {}
  for (const e of entries) {
    if (e.latency_ms == null) continue
    const r = e.routing || 'spicedb'
    if (!byRouting[r]) byRouting[r] = []
    byRouting[r].push(e.latency_ms)
  }
  const result = {}
  for (const [routing, vals] of Object.entries(byRouting)) {
    const sorted = [...vals].sort((a, b) => a - b)
    result[routing] = {
      count: sorted.length,
      p50:   percentile(sorted, 50),
      p95:   percentile(sorted, 95),
      p99:   percentile(sorted, 99),
      mean:  (sorted.reduce((a, b) => a + b, 0) / sorted.length).toFixed(1),
    }
  }
  return result
}

export default function LatencyPanel() {
  const [entries, setEntries] = useState([])
  const intervalRef = useRef(null)

  useEffect(() => {
    const fetch_ = async () => {
      try {
        const res = await fetch(`${GATEWAY_URL}/api/audit?limit=200`)
        const data = await res.json()
        setEntries(data.entries || [])
      } catch {}
    }
    fetch_()
    intervalRef.current = setInterval(fetch_, 3000)
    return () => clearInterval(intervalRef.current)
  }, [])

  const recent = [...entries].reverse().slice(0, 50)
  const maxMs = Math.max(...recent.map(e => e.latency_ms || 0), 1)
  const stats = computeStats(entries)
  const routings = Object.keys(stats)

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex-shrink-0 px-4 py-2 border-b border-border flex items-center gap-3">
        <span className="section-label">Latency Insights</span>
        <span className="text-xs text-text-muted">{entries.length} entries</span>
        <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
      </div>

      {entries.length === 0 ? (
        <div className="flex items-center justify-center h-full text-text-muted text-sm">
          No data yet — execute a scenario step
        </div>
      ) : (
        <>
          {/* Sparkline bar chart */}
          <div className="flex-shrink-0 px-4 py-3 border-b border-border">
            <div className="text-xs text-text-muted mb-2">Last {recent.length} decisions (height = ms)</div>
            <div className="flex items-end gap-px" style={{ height: 60 }}>
              {recent.map((e, i) => {
                const h = Math.max(2, ((e.latency_ms || 0) / maxMs) * 58)
                const color = ROUTING_COLORS[e.routing] || ROUTING_COLORS.spicedb
                return (
                  <div
                    key={e.id || i}
                    title={`${e.routing}: ${e.latency_ms?.toFixed(1)}ms`}
                    style={{ height: h, backgroundColor: color, opacity: 0.75, flex: 1, minWidth: 2, borderRadius: 1 }}
                  />
                )
              })}
            </div>
            <div className="flex items-center gap-4 mt-2">
              {Object.entries(ROUTING_COLORS).map(([r, c]) => (
                <span key={r} className="flex items-center gap-1 text-xs text-text-muted">
                  <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, backgroundColor: c }} />
                  {r}
                </span>
              ))}
            </div>
          </div>

          {/* Stats table */}
          <div className="flex-1 overflow-auto px-4 py-3">
            <div className="text-xs font-bold uppercase tracking-widest text-text-muted mb-2">By routing</div>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th className="text-left py-1.5 font-medium">Routing</th>
                  <th className="text-right py-1.5 font-medium">Count</th>
                  <th className="text-right py-1.5 font-medium">p50 ms</th>
                  <th className="text-right py-1.5 font-medium">p95 ms</th>
                  <th className="text-right py-1.5 font-medium">p99 ms</th>
                  <th className="text-right py-1.5 font-medium">Mean ms</th>
                </tr>
              </thead>
              <tbody>
                {routings.map(r => (
                  <tr key={r} className="border-b border-border/30">
                    <td className="py-2 flex items-center gap-1.5">
                      <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 2, backgroundColor: ROUTING_COLORS[r] || '#94a3b8' }} />
                      <span className="font-mono text-text-primary">{r}</span>
                    </td>
                    <td className="py-2 text-right text-text-secondary">{stats[r].count}</td>
                    <td className="py-2 text-right text-text-secondary font-mono">{stats[r].p50}</td>
                    <td className="py-2 text-right text-text-secondary font-mono">{stats[r].p95}</td>
                    <td className="py-2 text-right text-text-secondary font-mono">{stats[r].p99}</td>
                    <td className="py-2 text-right text-text-secondary font-mono">{stats[r].mean}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
