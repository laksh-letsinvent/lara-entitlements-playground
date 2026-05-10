import { useState, useEffect, useCallback } from 'react'
import { GATEWAY_URL, ACCOUNTS_URL } from '../config.js'

const PERSONAS = ['james', 'sarah', 'raj', 'priya', 'anita', 'edwards']
const PERMISSIONS = [
  'can_view', 'can_transact', 'can_delegate', 'can_manage_payees',
  'can_close', 'can_contact_bank', 'can_complete_kyc', 'can_update_profile',
]

function Cell({ allowed, conditional }) {
  if (allowed === undefined) return <span className="text-text-muted text-xs">—</span>
  if (conditional) return <span className="text-warning text-xs font-mono">◐</span>
  if (allowed) return <span className="text-success text-xs font-mono">✓</span>
  return <span className="text-danger text-xs font-mono">✗</span>
}

export default function LivePermissionsPanel() {
  const [accounts, setAccounts] = useState([])
  const [selectedAccount, setSelectedAccount] = useState(null)
  const [matrix, setMatrix] = useState({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch(`${GATEWAY_URL}/api/relationships/by-account`)
      .then(r => r.json())
      .then(data => {
        const accts = Object.keys(data.accounts || {})
        setAccounts(accts)
        if (accts.length > 0 && !selectedAccount) setSelectedAccount(accts[0])
      })
      .catch(() => {})
  }, [])

  const fetchMatrix = useCallback(async (accountId) => {
    if (!accountId) return
    setLoading(true)
    try {
      const res = await fetch(`${GATEWAY_URL}/api/check/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resource_type: 'account',
          resource_id: accountId,
          subjects: PERSONAS,
          permissions: PERMISSIONS,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        // data.results: { persona: { permission: { allowed, result, reason } } }
        const results = {}
        for (const persona of PERSONAS) {
          results[persona] = {}
          for (const perm of PERMISSIONS) {
            const cell = data.results?.[persona]?.[perm]
            if (cell) {
              results[persona][perm] = {
                allowed: cell.allowed,
                conditional: cell.result === 'CONDITIONAL',
              }
            }
          }
        }
        setMatrix(results)
        setLoading(false)
        return
      }
    } catch {}
    // Fallback to individual checks
    const results = {}
    for (const persona of PERSONAS) {
      results[persona] = {}
      for (const perm of PERMISSIONS) {
        try {
          const res = await fetch(`${GATEWAY_URL}/api/check`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              resource_type: 'account',
              resource_id: accountId,
              permission: perm,
              subject_type: 'user',
              subject_id: persona,
            }),
          })
          if (res.ok) {
            const data = await res.json()
            results[persona][perm] = { allowed: data.allowed, conditional: data.conditional }
          }
        } catch {}
      }
    }
    setMatrix(results)
    setLoading(false)
  }, [])

  useEffect(() => {
    if (selectedAccount) fetchMatrix(selectedAccount)
  }, [selectedAccount, fetchMatrix])

  const shortPerm = (p) => p.replace('can_', '')

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex-shrink-0 flex items-center gap-3 px-4 py-2 border-b border-border">
        <span className="section-label">Live Permissions</span>
        <select
          value={selectedAccount || ''}
          onChange={e => setSelectedAccount(e.target.value)}
          className="text-xs bg-surface-2 border border-border rounded px-2 py-1 text-text-secondary"
        >
          {accounts.length === 0 && <option value="">No accounts yet</option>}
          {accounts.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <button
          onClick={() => selectedAccount && fetchMatrix(selectedAccount)}
          className="text-xs text-accent hover:text-accent/80 transition-colors"
        >
          Refresh
        </button>
        {loading && <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />}
      </div>

      <div className="flex-1 overflow-auto">
        {accounts.length === 0 ? (
          <div className="flex items-center justify-center h-full text-text-muted text-sm">
            No accounts yet — run Scenario 1 first
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-2/50">
                <th className="text-left px-4 py-2 text-text-muted font-medium sticky left-0 bg-surface-2/80">Subject</th>
                {PERMISSIONS.map(p => (
                  <th key={p} className="px-2 py-2 text-text-muted font-medium text-center whitespace-nowrap">
                    {shortPerm(p)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERSONAS.map((persona, i) => (
                <tr key={persona} className={`border-b border-border/30 ${i % 2 === 0 ? '' : 'bg-surface-2/20'}`}>
                  <td className="px-4 py-2 font-medium text-text-secondary sticky left-0 bg-surface-2/80 capitalize">
                    {persona}
                  </td>
                  {PERMISSIONS.map(perm => {
                    const data = matrix[persona]?.[perm]
                    return (
                      <td key={perm} className="px-2 py-2 text-center">
                        <Cell allowed={data?.allowed} conditional={data?.conditional} />
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex-shrink-0 px-4 py-1.5 border-t border-border flex items-center gap-4 text-xs text-text-muted">
        <span><span className="text-success font-mono">✓</span> Allow</span>
        <span><span className="text-danger font-mono">✗</span> Deny</span>
        <span><span className="text-warning font-mono">◐</span> Conditional (caveat)</span>
        <span><span className="text-text-muted font-mono">—</span> Not checked</span>
      </div>
    </div>
  )
}
