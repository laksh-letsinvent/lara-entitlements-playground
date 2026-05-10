import { useState, useEffect, useCallback } from 'react'
import { GATEWAY_URL } from '../config.js'

const MODE_COLORS = {
  spicedb: 'text-success',
  shadow: 'text-warning',
  legacy: 'text-danger',
}

const MODE_BG = {
  spicedb: 'bg-success/10 border-success/20',
  shadow: 'bg-warning/10 border-warning/20',
  legacy: 'bg-danger/10 border-danger/20',
}

export default function GatewayPanel({ visible, onToggle }) {
  const [routing, setRouting] = useState({})
  const [permissions, setPermissions] = useState([])
  const [loading, setLoading] = useState({})

  const fetchRouting = useCallback(async () => {
    try {
      const res = await fetch(`${GATEWAY_URL}/api/routing`)
      const data = await res.json()
      setRouting(data.routing || {})
      setPermissions(data.permissions || [])
    } catch (e) { /* ignore */ }
  }, [])

  useEffect(() => {
    fetchRouting()
    const interval = setInterval(fetchRouting, 2000)
    return () => clearInterval(interval)
  }, [fetchRouting])

  const setMode = useCallback(async (permission, mode) => {
    setLoading(p => ({ ...p, [permission]: true }))
    try {
      await fetch(`${GATEWAY_URL}/api/routing`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permission, mode }),
      })
      await fetchRouting()
    } catch (e) {
      console.error(e)
    }
    setLoading(p => ({ ...p, [permission]: false }))
  }, [fetchRouting])

  const resetAll = useCallback(async () => {
    for (const perm of permissions) {
      await fetch(`${GATEWAY_URL}/api/routing`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permission: perm, mode: 'spicedb' }),
      })
    }
    await fetchRouting()
  }, [permissions, fetchRouting])

  if (!visible) return null

  const nonDefault = permissions.filter(p => routing[p] && routing[p] !== 'spicedb')

  return (
    <div className="border-t border-border bg-sidebar">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border">
        <div className="flex items-center gap-3">
          <span className="section-label">Gateway Control Panel</span>
          {nonDefault.length > 0 && (
            <span className="badge-amber text-xs">{nonDefault.length} non-default</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {nonDefault.length > 0 && (
            <button onClick={resetAll} className="btn btn-ghost text-xs">Reset all to SpiceDB</button>
          )}
          <button onClick={onToggle} className="text-text-muted hover:text-text-primary text-sm">✕</button>
        </div>
      </div>

      <div className="p-4 overflow-y-auto" style={{ maxHeight: '280px' }}>
        <div className="text-xs text-text-muted mb-3">
          Toggle routing for each permission: <span className="text-success">SpiceDB</span> (authoritative) ·{' '}
          <span className="text-warning">Shadow</span> (both, legacy wins) ·{' '}
          <span className="text-danger">Legacy</span> (legacy only)
        </div>

        <div className="grid grid-cols-2 gap-2">
          {permissions.map(perm => {
            const mode = routing[perm] || 'spicedb'
            const isLoading = loading[perm]

            return (
              <div key={perm} className={`flex items-center gap-2 p-2 rounded-md border ${MODE_BG[mode]}`}>
                <div className="flex-1 min-w-0">
                  <div className="font-mono text-xs text-text-secondary truncate">{perm}</div>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  {['spicedb', 'shadow', 'legacy'].map(m => (
                    <button
                      key={m}
                      disabled={isLoading}
                      onClick={() => setMode(perm, m)}
                      className={`px-1.5 py-0.5 rounded text-xs font-medium transition-colors border ${
                        mode === m
                          ? m === 'spicedb' ? 'bg-success/20 border-success/40 text-success'
                          : m === 'shadow' ? 'bg-warning/20 border-warning/40 text-warning'
                          : 'bg-danger/20 border-danger/40 text-danger'
                          : 'bg-transparent border-border/40 text-text-muted hover:text-text-secondary'
                      }`}
                    >
                      {m === 'spicedb' ? 'S' : m === 'shadow' ? '~' : 'L'}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-3 text-xs text-text-muted">
          S = SpiceDB · ~ = Shadow · L = Legacy
        </div>
      </div>
    </div>
  )
}
