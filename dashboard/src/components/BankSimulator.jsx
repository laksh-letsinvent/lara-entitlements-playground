import { useState, useCallback, useEffect } from 'react'
import AccountDetail from './AccountDetail.jsx'
import CallInspector from './CallInspector.jsx'
import { tracedFetch } from '../tracedFetch.js'
import { ACCOUNTS_URL } from '../config.js'

const CORAL = '#FF5B67'

const PERSONAS = [
  { id: 'james',   name: 'James Carter',   role: 'Account Holder', tag: 'Owner',    desc: 'Sole current account + joint account holder', avatar: 'JC', color: '#6366f1', poaContext: null },
  { id: 'sarah',   name: 'Sarah Mitchell', role: 'Joint Holder',   tag: 'Holder',   desc: 'Joint account holder with James',              avatar: 'SM', color: '#10b981', poaContext: null },
  { id: 'raj',     name: 'Raj Patel',      role: 'Delegate',       tag: 'View',     desc: "James's delegate — tier depends on scenario",  avatar: 'RP', color: '#f59e0b', poaContext: null },
  { id: 'priya',   name: 'Priya Sharma',   role: 'PoA Attorney',   tag: 'Attorney', desc: "Anita's Power of Attorney",                    avatar: 'PS', color: '#a855f7', poaContext: 'view' },
  { id: 'anita',   name: 'Anita Sharma',   role: 'Account Holder', tag: 'Owner',    desc: 'ISA savings account holder',                   avatar: 'AS', color: '#3b82f6', poaContext: null },
  { id: 'edwards', name: 'Mr. Edwards',    role: 'Executor',       tag: 'Executor', desc: "Appointed executor of James's estate",          avatar: 'ME', color: '#94a3b8', poaContext: 'view' },
]

const ACCOUNT_TYPE_META = {
  'Current Account':     { abbrev: 'CA', color: '#3b82f6' },
  'Joint Account':       { abbrev: 'JA', color: '#8b5cf6' },
  'ISA Savings Account': { abbrev: 'SA', color: '#10b981' },
  'Savings Account':     { abbrev: 'SA', color: '#10b981' },
}

function formatGBP(n) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

// ─── Login screen (unchanged) ─────────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [logging, setLogging] = useState(null)
  const handleSelect = (p) => {
    setLogging(p.id)
    setTimeout(() => { setLogging(null); onLogin(p) }, 800)
  }
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 bg-bank-bg">
      <div className="mb-10 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl font-black text-white" style={{ background: CORAL }}>L</div>
        <h1 className="text-2xl font-bold text-bank-text">Lara Bank</h1>
        <p className="text-sm mt-1 text-bank-muted">Who would you like to log in as?</p>
      </div>
      <div className="grid grid-cols-3 gap-4 w-full max-w-xl">
        {PERSONAS.map(p => {
          const isLogging = logging === p.id
          return (
            <button key={p.id} onClick={() => handleSelect(p)} disabled={!!logging}
              className="group rounded-2xl p-5 text-center transition-all duration-150 hover:-translate-y-0.5 disabled:opacity-60 bg-bank-surface border border-bank-border"
              style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.25)' }}>
              {isLogging ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: `${CORAL} transparent transparent transparent` }} />
                  <span className="text-xs text-bank-text opacity-60">Logging in…</span>
                </div>
              ) : (
                <>
                  <div className="w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold text-white mx-auto mb-3 transition-transform group-hover:scale-105" style={{ background: p.color }}>{p.avatar}</div>
                  <div className="text-sm font-semibold text-bank-text leading-tight">{p.name}</div>
                  <div className="mt-1.5 inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold" style={{ background: `${CORAL}25`, color: CORAL }}>{p.tag}</div>
                  <div className="text-[10px] text-bank-muted mt-1 leading-tight">{p.desc}</div>
                </>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── Horizontal account tab bar ───────────────────────────────────────────────
function AccountTabBar({ accounts, selectedId, onSelect, loading }) {
  if (loading) {
    return (
      <div className="flex-shrink-0 h-14 flex items-center px-5 border-b border-bank-border">
        <div className="text-xs text-bank-muted flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-bank-muted/60 animate-pulse" />
          Loading accounts…
        </div>
      </div>
    )
  }

  if (!accounts.length) {
    return (
      <div className="flex-shrink-0 border-b border-bank-border px-5 py-2">
        <div className="text-xs text-bank-muted py-2">No accounts visible — run a scenario step first to create relationships in SpiceDB.</div>
      </div>
    )
  }

  return (
    <div className="flex-shrink-0 border-b border-bank-border bg-bank-bg overflow-x-auto">
      <div className="flex gap-0 px-4 pt-3 pb-0 min-w-max">
        {accounts.map(account => {
          const selected  = account.id === selectedId
          const meta      = ACCOUNT_TYPE_META[account.type] || { abbrev: '??', color: '#6366f1' }
          const restricted = account.status !== 'Active'
          return (
            <button
              key={account.id}
              onClick={() => onSelect(account)}
              className={`relative flex items-center gap-3 px-4 py-2.5 rounded-t-xl border-t border-l border-r transition-all text-left mr-1 ${
                selected
                  ? 'bg-bank-surface border-bank-border/80 text-bank-text shadow-sm -mb-px pb-3.5'
                  : 'bg-transparent border-transparent text-bank-muted hover:text-bank-text hover:bg-bank-surface/50'
              }`}
            >
              {/* Type chip */}
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0" style={{ background: meta.color }}>
                {meta.abbrev}
              </div>
              {/* Account info */}
              <div className="min-w-0">
                <div className={`text-xs leading-tight ${selected ? 'font-bold' : 'font-medium'}`}>{account.name}</div>
                <div className="text-[10px] font-mono opacity-60 mt-0.5">{account.sort_code} · {account.account_number}</div>
              </div>
              {/* Balance + state */}
              <div className="text-right pl-2">
                <div className={`text-sm font-bold tabular-nums ${selected ? 'text-bank-text' : 'text-bank-muted'}`}>{formatGBP(account.balance)}</div>
                {restricted
                  ? <div className="text-[9px] font-semibold text-warning mt-0.5">{account.status === 'Frozen' ? '❄ Frozen' : account.status === 'Bereavement' ? '🕊 Bereavement' : account.status}</div>
                  : <div className="text-[9px] text-success mt-0.5">● Active</div>
                }
              </div>
              {/* Selected underline accent */}
              {selected && <span className="absolute bottom-0 left-4 right-4 h-0.5 rounded-t" style={{ background: CORAL }} />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── Main BankSimulator ───────────────────────────────────────────────────────
export default function BankSimulator({ dark }) {
  const [persona, setPersona]             = useState(null)
  const [accounts, setAccounts]           = useState([])
  const [selectedAccount, setSelectedAccount] = useState(null)
  const [loadingAccounts, setLoadingAccounts] = useState(false)
  const [inspectorOpen, setInspectorOpen] = useState(true)

  // Fetch accounts whenever persona changes
  useEffect(() => {
    if (!persona) { setAccounts([]); setSelectedAccount(null); return }
    setLoadingAccounts(true)
    tracedFetch(`${ACCOUNTS_URL}/accounts?user=${persona.id}`)
      .then(r => r.json())
      .then(data => {
        const list = data.accounts || []
        setAccounts(list)
        setSelectedAccount(prev => {
          // Keep selection if still valid, else pick first
          const stillValid = list.find(a => a.id === prev?.id)
          return stillValid || list[0] || null
        })
      })
      .catch(() => { setAccounts([]); setSelectedAccount(null) })
      .finally(() => setLoadingAccounts(false))
  }, [persona?.id])

  const handleLogin  = useCallback((p) => { setPersona(p); setAccounts([]); setSelectedAccount(null) }, [])
  const handleLogout = useCallback(() => { setPersona(null); setAccounts([]); setSelectedAccount(null) }, [])

  if (!persona) {
    return (
      <div className="h-full flex flex-col bg-bank-bg">
        <LoginScreen onLogin={handleLogin} />
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col overflow-hidden bg-bank-bg">

      {/* ── Top bar (unchanged) ──────────────────────────────────────────── */}
      <div className="flex-shrink-0 flex items-center justify-between px-5 py-3 border-b border-bank-border">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black text-white" style={{ background: CORAL }}>L</div>
          <span className="text-sm font-semibold text-bank-text">Lara Bank</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: persona.color }}>{persona.avatar}</div>
            <div className="text-right">
              <div className="text-xs font-semibold text-bank-text">{persona.name}</div>
              <div className="text-[10px] text-bank-muted">{persona.role}</div>
            </div>
          </div>
          <button onClick={() => setInspectorOpen(o => !o)} className="px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors border"
            style={{ background: inspectorOpen ? `${CORAL}20` : undefined, color: inspectorOpen ? CORAL : undefined, borderColor: inspectorOpen ? `${CORAL}50` : 'var(--color-bank-border)' }}>
            {'</>'}
          </button>
          <button onClick={handleLogout} className="px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors border border-bank-border text-bank-muted hover:text-bank-text">
            Switch user
          </button>
        </div>
      </div>

      {/* ── Horizontal account tab bar ────────────────────────────────────── */}
      <AccountTabBar
        accounts={accounts}
        selectedId={selectedAccount?.id}
        onSelect={setSelectedAccount}
        loading={loadingAccounts}
      />

      {/* ── Main content area (no sidebar) ───────────────────────────────── */}
      <div className="flex-1 overflow-hidden min-h-0">
        <AccountDetail
          account={selectedAccount}
          persona={persona}
          onAction={() => {}}
        />
      </div>

      {/* ── Call inspector (unchanged) ────────────────────────────────────── */}
      <CallInspector visible={inspectorOpen} onToggle={() => setInspectorOpen(false)} />
    </div>
  )
}
