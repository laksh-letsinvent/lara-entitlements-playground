import { useState, useEffect, useCallback } from 'react'

import { GATEWAY_URL } from '../../config.js'

const ACCOUNTS = [
  { id: 'james_current', label: "James's Current Account" },
  { id: 'joint_js',      label: 'Joint Account (James & Sarah)' },
  { id: 'anita_savings', label: "Anita's Savings" },
]

const PERSONAS = [
  { id: 'james',   label: 'James',   role: 'Owner' },
  { id: 'sarah',   label: 'Sarah',   role: 'Joint Holder' },
  { id: 'raj',     label: 'Raj',     role: 'Delegate' },
  { id: 'priya',   label: 'Priya',   role: 'Attorney' },
  { id: 'edwards', label: 'Edwards', role: 'Executor' },
]

const PERMISSION_GROUPS = [
  {
    group: 'Account Operations',
    color: '#4F46E5',
    bg: '#EEF2FF',
    permissions: [
      { id: 'can_view',          label: 'View Balance' },
      { id: 'can_view_documents',label: 'View Documents' },
      { id: 'can_freeze',        label: 'Freeze Account' },
      { id: 'can_close',         label: 'Close Account' },
      { id: 'can_manage_holders',label: 'Manage Holders' },
    ],
  },
  {
    group: 'Payments',
    color: '#059669',
    bg: '#ECFDF5',
    permissions: [
      { id: 'can_transact',        label: 'Make Payment' },
      { id: 'can_manage_payees',   label: 'Manage Payees' },
      { id: 'can_cancel_scheduled',label: 'Cancel Scheduled' },
      { id: 'can_view_payments',   label: 'View Payments' },
    ],
  },
  {
    group: 'Delegation',
    color: '#7C3AED',
    bg: '#F5F3FF',
    permissions: [
      { id: 'can_delegate', label: 'Manage Delegates' },
    ],
  },
  {
    group: 'Servicing',
    color: '#b45309',
    bg: '#FEF3C7',
    permissions: [
      { id: 'can_contact_bank',           label: 'Contact Bank' },
      { id: 'can_complete_kyc',           label: 'Complete KYC' },
      { id: 'can_update_profile',         label: 'Update Profile' },
      { id: 'can_configure_notifications',label: 'Configure Notifs' },
    ],
  },
]

// Flat list for batch API call
const PERMISSIONS = PERMISSION_GROUPS.flatMap(g => g.permissions)

const DENY_REASONS = {
  can_transact: {
    raj:     "Raj is a View delegate — this tier cannot transact. Only holder, attorney, or ops_agent can transact.",
    sarah:   "Sarah has no relationship to this account, so all permissions are denied.",
    edwards: "Edwards is executor status — executors cannot transact on active accounts.",
    default: "Subject is not in the writer_base group, or the account has a blocked flag.",
  },
  can_manage_payees: {
    raj:     "Managing payees requires holder, attorney, or ops_agent. View delegates cannot manage payees.",
    default: "Only holder, attorney, and ops_agent can manage payees.",
  },
  can_delegate: {
    default: "Only the account holder can grant delegation to others.",
  },
  can_close: {
    default: "Only the account holder can close the account.",
  },
  can_update_profile: {
    default: "Only attorneys with update_profile in their PoA scope can update the profile.",
  },
  can_complete_kyc: {
    default: "View-only delegates cannot complete KYC.",
  },
  default: {
    default: "Subject does not have the required relationship for this permission.",
  },
}

function getDenyReason(permId, personaId) {
  const perm = DENY_REASONS[permId] || DENY_REASONS.default
  return perm[personaId] || perm.default
}

function Cell({ result, onClick }) {
  if (result === undefined) {
    return (
      <td className="px-2 py-2 text-center">
        <div className="w-6 h-6 mx-auto rounded bg-slate-100 animate-pulse" />
      </td>
    )
  }
  if (result === 'NO_REL') {
    return (
      <td className="px-2 py-2 text-center text-slate-300 text-sm cursor-default select-none">—</td>
    )
  }
  const isAllow       = result === 'ALLOW'
  const isConditional = result === 'CONDITIONAL'

  return (
    <td className="px-2 py-2 text-center">
      <button
        onClick={onClick}
        className={`w-7 h-7 mx-auto rounded-md flex items-center justify-center text-xs font-bold
          transition-all hover:scale-110 hover:shadow-md
          ${isAllow ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
          : isConditional ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
          : 'bg-red-100 text-red-700 hover:bg-red-200'}`}
        title={result}
      >
        {isAllow ? '✓' : isConditional ? '?' : '✗'}
      </button>
    </td>
  )
}

export default function PermissionMapCard() {
  const [accountIdx, setAccountIdx]   = useState(0)
  const [results, setResults]         = useState({}) // { accountId: { 'user:james': { can_view: 'ALLOW', ... } } }
  const [loading, setLoading]         = useState(false)
  const [popover, setPopover]         = useState(null)  // { permId, personaId, result }

  const account = ACCOUNTS[accountIdx]

  const fetchPermissions = useCallback(async (accountId) => {
    if (results[accountId]) return  // cached
    setLoading(true)
    try {
      const res = await fetch(`${GATEWAY_URL}/api/check/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resource: `account:${accountId}`,
          subjects: PERSONAS.map(p => `user:${p.id}`),
          permissions: PERMISSIONS.map(p => p.id),
        }),
      })
      const data = await res.json()
      setResults(prev => ({ ...prev, [accountId]: data.results || {} }))
    } catch (e) {
      console.error('Batch check failed', e)
    } finally {
      setLoading(false)
    }
  }, [results])

  useEffect(() => {
    fetchPermissions(account.id)
  }, [account.id])

  const getResult = (personaId, permId) => {
    const acctResults = results[account.id]
    if (!acctResults) return undefined
    const subjectKey = `user:${personaId}`
    const val = acctResults[subjectKey]?.[permId]
    // For joint account, sarah has no access to james_current or anita_savings
    if (account.id === 'james_current' && personaId === 'sarah') return 'NO_REL'
    if (account.id === 'anita_savings' && (personaId === 'james' || personaId === 'sarah' || personaId === 'raj' || personaId === 'edwards')) return 'NO_REL'
    return val
  }

  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-xl font-bold text-indigo-700 mb-1">Permission Map</h2>
      <p className="text-slate-500 text-sm mb-5">
        Live permission checks via SpiceDB. Click any cell to see the reasoning.
      </p>

      {/* Account tabs */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {ACCOUNTS.map((acc, i) => (
          <button
            key={acc.id}
            onClick={() => setAccountIdx(i)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              i === accountIdx
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300'
            }`}
          >
            {acc.label}
          </button>
        ))}
        <button
          onClick={() => {
            setResults({})
            fetchPermissions(account.id)
          }}
          className="ml-auto px-3 py-1.5 rounded-lg text-sm border border-slate-200 text-slate-500 hover:border-slate-400 flex items-center gap-1"
        >
          ↺ Refresh
        </button>
      </div>

      {/* Matrix */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 w-40">Permission</th>
              {PERSONAS.map(p => (
                <th key={p.id} className="px-2 py-3 text-center min-w-[80px]">
                  <div className="text-xs font-semibold text-slate-700">{p.label}</div>
                  <div className="text-[10px] text-slate-400 font-normal">{p.role}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERMISSION_GROUPS.map(group => (
              <>
                {/* Group header row */}
                <tr key={group.group}>
                  <td
                    colSpan={PERSONAS.length + 1}
                    className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest"
                    style={{
                      background: group.bg,
                      color: group.color,
                      borderLeft: `3px solid ${group.color}`,
                      borderTop: '1px solid #e2e8f0',
                    }}
                  >
                    {group.group}
                  </td>
                </tr>
                {/* Permission rows */}
                {group.permissions.map((perm, pi) => (
                  <tr key={perm.id} className={pi % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                    <td
                      className="px-4 py-2 text-xs font-medium text-slate-600 whitespace-nowrap pl-6"
                      style={{ borderLeft: `3px solid ${group.color}40` }}
                    >
                      {perm.label}
                    </td>
                    {PERSONAS.map(persona => {
                      const result = getResult(persona.id, perm.id)
                      return (
                        <Cell
                          key={persona.id}
                          result={result}
                          onClick={() => result && result !== 'NO_REL' && setPopover({ permId: perm.id, personaId: persona.id, result })}
                        />
                      )
                    })}
                  </tr>
                ))}
              </>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex gap-4 mt-3 text-xs text-slate-500">
        <span className="flex items-center gap-1.5"><span className="w-4 h-4 rounded bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[10px]">✓</span> ALLOW</span>
        <span className="flex items-center gap-1.5"><span className="w-4 h-4 rounded bg-red-100 text-red-700 flex items-center justify-center font-bold text-[10px]">✗</span> DENY</span>
        <span className="flex items-center gap-1.5"><span className="w-4 h-4 rounded bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-[10px]">?</span> CONDITIONAL (caveat)</span>
        <span className="flex items-center gap-1.5"><span className="text-slate-300 text-sm">—</span> No relationship</span>
      </div>

      {/* Popover */}
      {popover && (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50" onClick={() => setPopover(null)}>
          <div
            className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6 max-w-md w-full mx-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-widest text-indigo-600 mb-1">
                  Permission Check
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  {PERMISSIONS.find(p => p.id === popover.permId)?.label}
                </h3>
              </div>
              <button onClick={() => setPopover(null)} className="text-slate-400 hover:text-slate-600 text-lg font-light">✕</button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex gap-2">
                <span className="text-slate-400 w-24 flex-shrink-0">Account</span>
                <span className="text-slate-700 font-medium">{account.label}</span>
              </div>
              <div className="flex gap-2">
                <span className="text-slate-400 w-24 flex-shrink-0">Subject</span>
                <span className="text-slate-700 font-medium">
                  {PERSONAS.find(p => p.id === popover.personaId)?.label} ({PERSONAS.find(p => p.id === popover.personaId)?.role})
                </span>
              </div>
              <div className="flex gap-2">
                <span className="text-slate-400 w-24 flex-shrink-0">Result</span>
                <span className={`font-bold ${
                  popover.result === 'ALLOW' ? 'text-emerald-600'
                  : popover.result === 'CONDITIONAL' ? 'text-amber-600'
                  : 'text-red-600'
                }`}>
                  {popover.result === 'ALLOW' ? '✅ ALLOWED' : popover.result === 'CONDITIONAL' ? '🟡 CONDITIONAL' : '🔴 DENIED'}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">Why</div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {popover.result === 'DENY' || popover.result === 'ERROR'
                  ? getDenyReason(popover.permId, popover.personaId)
                  : popover.result === 'ALLOW'
                  ? `${PERSONAS.find(p => p.id === popover.personaId)?.label} has the required relationship (${PERSONAS.find(p => p.id === popover.personaId)?.role}) to this account, which grants ${PERMISSIONS.find(p => p.id === popover.permId)?.label?.toLowerCase()}.`
                  : 'This permission has a caveat that depends on runtime context (e.g. PoA scope).'}
              </p>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">Relationship Query</div>
              <code className="text-xs font-mono text-slate-600 bg-slate-50 rounded-lg px-3 py-2 block">
                account:{account.id}#{popover.permId}@user:{popover.personaId}
              </code>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
