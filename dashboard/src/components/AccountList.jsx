import { useState, useEffect } from 'react'
import { ACCOUNTS_URL } from '../config.js'

function formatGBP(amount) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(amount)
}

export default function AccountList({ persona, onSelectAccount, selectedAccountId }) {
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!persona) { setAccounts([]); return }
    setLoading(true)
    setError(null)
    fetch(`${ACCOUNTS_URL}/accounts?user=${persona.id}`)
      .then(r => r.json())
      .then(data => {
        setAccounts(data.accounts || [])
        // Auto-select first account
        if (data.accounts?.length > 0 && !selectedAccountId) {
          onSelectAccount?.(data.accounts[0])
        }
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [persona?.id])

  if (!persona) {
    return (
      <div className="p-6 text-center text-text-muted text-sm">
        Select a persona above to see their accounts
      </div>
    )
  }

  if (loading) {
    return (
      <div className="p-6 text-center">
        <div className="text-text-muted text-sm">Loading accounts…</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4 text-danger text-sm">
        Error: {error}
        <div className="text-text-muted text-xs mt-1">Is the accounts service running?</div>
      </div>
    )
  }

  if (accounts.length === 0) {
    return (
      <div className="p-6 text-center">
        <div className="text-text-muted text-sm">No accounts visible for {persona.name}</div>
        <div className="text-text-muted text-xs mt-1">Run a scenario first to create relationships</div>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {accounts.map(account => (
        <button
          key={account.id}
          onClick={() => onSelectAccount?.(account)}
          className={`w-full text-left p-4 rounded-lg border transition-all ${
            selectedAccountId === account.id
              ? 'border-accent/40 bg-accent/5'
              : 'border-border hover:border-border/60 hover:bg-surface-3/50'
          }`}
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="font-medium text-sm text-text-primary">{account.name}</div>
              <div className="text-xs text-text-muted mt-0.5">{account.sort_code} · {account.account_number}</div>
              <div className="text-xs text-text-muted mt-0.5">{account.type}</div>
            </div>
            <div className="text-right">
              <div className="font-semibold text-text-primary">{formatGBP(account.balance)}</div>
              <div className={`text-xs mt-0.5 ${account.status === 'Active' ? 'text-success' : 'text-warning'}`}>
                {account.status}
              </div>
            </div>
          </div>
        </button>
      ))}
    </div>
  )
}
