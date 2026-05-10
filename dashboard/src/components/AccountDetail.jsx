import { useState, useEffect, useCallback, useRef } from 'react'
import { tracedFetch } from '../tracedFetch.js'
import { subscribeToApiCalls } from '../tracedFetch.js'
import { GATEWAY_URL, ACCOUNTS_URL, PAYMENTS_URL, CARDS_URL } from '../config.js'

function formatGBP(n) {
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
}

// ─── Domain Icons (24px default) ──────────────────────────────────────────────
function IconAccount({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12H4V4zm2 1v10h8V5H6zm2 2h4v1H8V7zm0 3h4v1H8v-1z" clipRule="evenodd"/>
    </svg>
  )
}
function IconCards({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor">
      <path d="M2 5a2 2 0 012-2h12a2 2 0 012 2v2H2V5zM2 9h16v6a2 2 0 01-2 2H4a2 2 0 01-2-2V9zm3 3a1 1 0 000 2h3a1 1 0 000-2H5z"/>
    </svg>
  )
}
function IconPayments({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M3 10a1 1 0 011-1h10.586l-2.293-2.293a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L14.586 11H4a1 1 0 01-1-1z" clipRule="evenodd"/>
    </svg>
  )
}
function IconComms({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd"/>
    </svg>
  )
}
function IconCustomer({ size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd"/>
    </svg>
  )
}

const DOMAINS = [
  { id: 'account',  label: 'Account',  Icon: IconAccount,  color: '#6366f1', desc: 'Balance & account controls' },
  { id: 'cards',    label: 'Cards',    Icon: IconCards,    color: '#ef4444', desc: 'Card controls & access' },
  { id: 'payments', label: 'Payments', Icon: IconPayments, color: '#f59e0b', desc: 'Transfers & payees' },
  { id: 'comms',    label: 'Comms',    Icon: IconComms,    color: '#10b981', desc: 'Messages & statements' },
  { id: 'customer', label: 'Customer', Icon: IconCustomer, color: '#8b5cf6', desc: 'Profile & KYC' },
]

// ─── Permission action definitions ────────────────────────────────────────────
const ACCOUNT_ACTIONS = [
  { label: 'Make Payment',      permission: 'can_transact',               note: 'Holder + PoA + Ops' },
  { label: 'Manage Payees',     permission: 'can_manage_payees',          note: 'Holder + PoA + Ops' },
  { label: 'Freeze Account',    permission: 'can_freeze',                 note: 'Holder + PoA + Ops' },
  { label: 'Manage Delegates',  permission: 'can_delegate',               note: 'Holder only' },
  { label: 'Manage Holders',    permission: 'can_manage_holders',         note: 'Holder only' },
  { label: 'Close Account',     permission: 'can_close',                  note: 'Holder only' },
  { label: 'Contact Bank',      permission: 'can_contact_bank',           note: 'All viewers' },
  { label: 'Complete KYC',      permission: 'can_complete_kyc',           note: 'PoA + Ops' },
  { label: 'Update Profile',    permission: 'can_update_profile',         note: 'PoA only' },
  { label: 'Notifications',     permission: 'can_configure_notifications', note: 'All viewers' },
  { label: 'Cancel Scheduled',  permission: 'can_cancel_scheduled',       note: 'Holder + PoA + Ops' },
  { label: 'View Account',      permission: 'can_view',                   note: 'All viewers' },
]

const CARD_PERMS = ['can_view_card', 'can_view_fp_card', 'can_freeze_card', 'can_change_pin', 'can_change_controls', 'can_report_lost', 'can_request_replacement', 'can_set_limits']
const CARD_ACTIONS = [
  { label: 'View Card',              permission: 'can_view_card',           note: 'All account viewers' },
  { label: 'View First-Party Card',  permission: 'can_view_fp_card',        note: 'PoA attorney only' },
  { label: 'Freeze / Unfreeze',      permission: 'can_freeze_card',         note: 'Cardholder + Ops — attorney excluded' },
  { label: 'Change PIN',             permission: 'can_change_pin',          note: 'Holder ONLY — no PoA' },
  { label: 'Change Controls',        permission: 'can_change_controls',     note: 'Cardholder + PoA' },
  { label: 'Report Lost / Stolen',   permission: 'can_report_lost',         note: 'Cardholder + PoA + Ops' },
  { label: 'Request Replacement',    permission: 'can_request_replacement', note: 'Cardholder + PoA + Ops' },
  { label: 'Set Spending Limits',    permission: 'can_set_limits',          note: 'Cardholder + PoA' },
]

const PAYMENT_ACTIONS = [
  { label: 'View Upcoming',          permission: 'can_view_upcoming',       src: 'can_view',             note: 'All viewers' },
  { label: 'Initiate FPS',           permission: 'can_initiate_fps',        src: 'can_transact',         note: 'Holder + PoA + Ops' },
  { label: 'Set Up Payee',           permission: 'can_setup_payee',         src: 'can_manage_payees',    note: 'Holder + PoA + Ops' },
  { label: 'Set Up Direct Debit',    permission: 'can_setup_dd',            src: 'can_manage_payees',    note: 'Holder + PoA + Ops' },
  { label: 'Cancel Standing Order',  permission: 'can_cancel_so',           src: 'can_cancel_scheduled', note: 'Holder + PoA + Ops' },
  { label: 'Cancel Direct Debit',    permission: 'can_cancel_dd',           src: 'can_manage_payees',    note: 'Holder + PoA + Ops' },
  { label: 'Modify Limits',          permission: 'can_modify_limits',       src: 'can_freeze',           note: 'Holder + PoA + Ops' },
  { label: 'Approve Card Txn',       permission: 'can_approve_online_card', src: 'can_transact',         note: 'Holder + PoA + Ops' },
]

const COMMS_ACTIONS = [
  { label: 'View Statements',        permission: 'can_view_documents',          src: 'can_view',                    note: 'All viewers' },
  { label: 'View Security Alerts',   permission: 'can_view_security_alerts',    src: 'holder only',                 note: 'Holder ONLY — not PoA, not delegates' },
  { label: 'Send Secure Message',    permission: 'can_send_message',            src: 'can_view',                    note: 'All viewers' },
  { label: 'Initiate Case',          permission: 'can_initiate_case',           src: 'can_view',                    note: 'All viewers' },
  { label: 'Configure Alerts',       permission: 'can_configure_notifications', src: 'can_configure_notifications', note: 'All viewers' },
  { label: 'Receive Notifications',  permission: 'can_receive_notifications',   src: 'can_view',                    note: 'All viewers' },
]

const CUSTOMER_ACTIONS = [
  { label: 'View Own Profile',           permission: 'can_view_own_profile',         src: 'holder only',       note: 'Holder only — your own record' },
  { label: 'Update Own Contact',         permission: 'can_update_own_contact',        src: 'holder only',       note: 'Holder only — self-service' },
  { label: 'View First-Party Profile',   permission: 'can_view_fp_profile',           src: 'attorney + ops',    note: 'PoA + Ops only' },
  { label: 'Update First-Party Contact', permission: 'can_update_fp_contact',         src: 'attorney only',     note: 'PoA attorney only — not ops' },
  { label: 'Complete KYC on Behalf',     permission: 'can_complete_kyc',              src: 'attorney + ops',    note: 'PoA + Ops' },
  { label: 'View KYC / ID Status',       permission: 'can_view_kyc_status',           src: 'holder + atty + ops', note: 'Holder + PoA + Ops' },
  { label: 'Manage Beneficiary',         permission: 'can_manage_nominee',            src: 'holder only',       note: 'Holder only' },
  { label: 'View Vulnerability Flags',   permission: 'can_view_vulnerability_flags',  src: 'ops only',          note: 'Ops ONLY — no external access' },
]

// ─── Demo card data ───────────────────────────────────────────────────────────
const DEMO_CARDS_BY_ACCOUNT = {
  'james_current': [
    { id: 'card_james_001', nickname: 'Personal Visa', last4: '4521', cardholder_id: 'james', cardholder_name: 'James Carter', status: 'Active', network: 'Visa' },
  ],
  'joint_js': [
    { id: 'card_james_002', nickname: 'Joint Visa (James)', last4: '8834', cardholder_id: 'james', cardholder_name: 'James Carter', status: 'Active', network: 'Visa' },
    { id: 'card_sarah_001', nickname: 'Joint Visa (Sarah)', last4: '2219', cardholder_id: 'sarah', cardholder_name: 'Sarah Mitchell', status: 'Active', network: 'Visa' },
  ],
  'anita_savings': [
    { id: 'card_anita_001', nickname: 'ISA Card', last4: '6677', cardholder_id: 'anita', cardholder_name: 'Anita Sharma', status: 'Active', network: 'Mastercard' },
  ],
}

const seededCards = new Set()
async function seedCardRelationships() {
  const toSeed = Object.entries(DEMO_CARDS_BY_ACCOUNT).flatMap(([accountId, cards]) =>
    cards.filter(c => !seededCards.has(c.id)).map(c => ({ card: c, accountId }))
  )
  if (!toSeed.length) return
  await Promise.all(toSeed.flatMap(({ card, accountId }) => [
    fetch(`${GATEWAY_URL}/api/relationships`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resource_type: 'card', resource_id: card.id, relation: 'card_holder', subject_type: 'user', subject_id: card.cardholder_id }) }).catch(() => {}),
    fetch(`${GATEWAY_URL}/api/relationships`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resource_type: 'card', resource_id: card.id, relation: 'account', subject_type: 'account', subject_id: accountId }) }).catch(() => {}),
  ]))
  toSeed.forEach(({ card }) => seededCards.add(card.id))
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function countAllowed(actions, perms) {
  if (!perms) return null
  const allowed = actions.filter(a => perms[a.permission]?.allowed).length
  return { allowed, total: actions.length }
}

// ─── PermissionButton ─────────────────────────────────────────────────────────
function PermissionButton({ label, permission, permissions, onClick, note, isAtty }) {
  const perm    = permissions?.[permission]
  const allowed = perm?.allowed
  const loading = !perm

  // Amber = allowed but via caveated (attorney) relation
  const conditional = isAtty && allowed

  if (loading) {
    return (
      <button disabled className="relative px-3 py-2 rounded-lg text-xs font-medium border border-border/30 text-text-muted opacity-40 cursor-not-allowed">
        {label}
      </button>
    )
  }

  const dot = conditional
    ? <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2 border-surface-2 bg-amber-400" />
    : <span className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2 border-surface-2 ${allowed ? 'bg-success' : 'bg-danger/60'}`} />

  return (
    <div className="relative group inline-block">
      <button
        disabled={!allowed}
        onClick={() => allowed && onClick?.(permission)}
        className={`relative px-3 py-2 rounded-lg text-xs font-medium border transition-all duration-150 ${
          allowed
            ? 'border-border hover:border-accent/40 text-text-secondary hover:text-text-primary hover:bg-surface-3 hover:shadow-sm'
            : 'border-border/30 text-text-muted cursor-not-allowed opacity-40'
        }`}
      >
        {label}
        {dot}
      </button>
      <div className="absolute bottom-full left-0 mb-2 z-50 w-64 p-3 rounded-xl bg-gray-900 border border-border/60 text-xs shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity">
        {conditional && <p className="text-amber-400 font-semibold mb-1">⚠ Conditional — via PoA caveat</p>}
        {allowed && !conditional && <p className="text-success font-medium">{perm?.reason || 'Allowed by SpiceDB'}</p>}
        {!allowed && <><p className="text-danger font-semibold mb-1">Access denied</p><p className="text-text-muted leading-relaxed">{perm?.reason || 'No matching relationship in SpiceDB'}</p></>}
        {note && <p className="text-text-muted mt-2 pt-2 border-t border-border/40 leading-relaxed">{note}</p>}
      </div>
    </div>
  )
}

// ─── ActionGrid ───────────────────────────────────────────────────────────────
function ActionGrid({ actions, permissions, onAction, loading, note, isAtty }) {
  return (
    <div className="px-4 py-3">
      {loading && (
        <div className="flex items-center gap-1.5 text-xs text-text-muted mb-2">
          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
          Checking permissions via SpiceDB…
        </div>
      )}
      {note && (
        <div className="mb-2 text-xs px-2 py-1.5 rounded-lg bg-warning/10 border border-warning/30 text-warning">
          {note}
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {actions.map(({ label, permission, note: n }) => (
          <PermissionButton key={permission} label={label} permission={permission}
            permissions={permissions} onClick={onAction} note={n} isAtty={isAtty} />
        ))}
      </div>
      {isAtty && (
        <div className="mt-2 flex items-center gap-1.5 text-[10px] text-text-muted">
          <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
          Amber = allowed via PoA caveat (poa_scope)
        </div>
      )}
    </div>
  )
}

// ─── PermTable ────────────────────────────────────────────────────────────────
function PermTable({ permissions, actions, title, isAtty }) {
  return (
    <div className="px-4 py-3">
      {title && <div className="text-xs font-medium text-text-muted mb-3 leading-relaxed">{title}</div>}
      <div className="space-y-0.5">
        {actions.map(({ label, permission, src, note }) => {
          const data = permissions?.[permission]
          const conditional = isAtty && data?.allowed
          return (
            <div key={permission} className="flex items-start justify-between py-1.5 border-b border-border/20">
              <div className="flex-1 min-w-0 mr-3">
                <div className="text-xs text-text-secondary">{label}</div>
                <div className="font-mono text-[9px] text-text-muted mt-0.5">
                  {permission}{src ? ` ← ${src}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {data?.routing && data.routing !== 'spicedb' && (
                  <span className="text-[9px] text-warning">[{data.routing}]</span>
                )}
                {data?.disagreement && <span className="text-warning text-xs" title="Shadow mode disagreement">⚠</span>}
                {conditional && <span className="w-2 h-2 rounded-full bg-amber-400" title="Conditional — PoA caveat" />}
                <span className={`font-mono text-xs font-semibold ${
                  conditional ? 'text-amber-500' : data?.allowed ? 'text-success' : data ? 'text-danger' : 'text-text-muted'
                }`}>
                  {data ? (data.allowed ? (conditional ? '~ COND' : '✓ ALLOW') : '✗ DENY') : '…'}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── TuplesBlock ──────────────────────────────────────────────────────────────
function TuplesBlock({ tuples, derivations, note }) {
  return (
    <div className="px-4 py-3 space-y-2">
      {tuples?.map(t => (
        <div key={t} className="font-mono text-[10px] bg-surface-2 rounded px-3 py-1.5 text-text-secondary">{t}</div>
      ))}
      {derivations?.map(([k, v]) => (
        <div key={k} className="font-mono text-[10px] bg-surface-2 rounded px-3 py-1.5 flex gap-2">
          <span className="text-accent">{k}</span>
          <span className="text-text-muted">{v}</span>
        </div>
      ))}
      {note && <p className="text-[10px] text-text-muted leading-relaxed bg-surface-3 rounded px-2 py-1.5">{note}</p>}
    </div>
  )
}

// ─── Domain tabs shared component ─────────────────────────────────────────────
function DomainTabs({ tab, setTab }) {
  return (
    <div className="flex-shrink-0 flex border-b border-border">
      {['overview', 'permissions'].map(t => (
        <button key={t} onClick={() => setTab(t)}
          className={`px-4 py-2 text-xs font-semibold capitalize transition-colors border-b-2 ${
            tab === t ? 'text-accent border-accent' : 'text-text-muted border-transparent hover:text-text-secondary'
          }`}
        >{t === 'overview' ? 'Overview' : 'Permissions'}</button>
      ))}
    </div>
  )
}

// ─── Domain: Account ──────────────────────────────────────────────────────────
function AccountDomain({ account, persona, permissions, loading, onAction, isAtty }) {
  const [tab, setTab] = useState('overview')
  const isBlocked = account.status !== 'Active'

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <DomainTabs tab={tab} setTab={setTab} />
      <div className="flex-1 overflow-y-auto">
        {tab === 'overview' && (
          <div>
            <div className="px-4 py-3 grid grid-cols-2 gap-3 border-b border-border/40">
              {[['Type', account.type], ['Currency', account.currency || 'GBP'], ['Sort Code', account.sort_code], ['Account No.', account.account_number], ['Status', account.status]].map(([k, v]) => (
                <div key={k} className="bg-surface-3 rounded-lg p-3">
                  <div className="text-xs text-text-muted mb-0.5">{k}</div>
                  <div className="text-sm font-mono text-text-primary">{v}</div>
                </div>
              ))}
            </div>
            <ActionGrid
              actions={ACCOUNT_ACTIONS} permissions={permissions} onAction={onAction} loading={loading} isAtty={isAtty}
              note={isBlocked ? `⚠ Account is ${account.status} — write operations are blocked` : null}
            />
          </div>
        )}
        {tab === 'permissions' && (
          <PermTable
            permissions={permissions}
            actions={ACCOUNT_ACTIONS}
            title={`All account permissions for ${persona?.name} — live from SpiceDB on account:${account?.id}`}
            isAtty={isAtty}
          />
        )}
      </div>
    </div>
  )
}

// ─── Domain: Cards ────────────────────────────────────────────────────────────
function CardsDomain({ account, persona, showToast, onCountsChange, isAtty }) {
  const cards = DEMO_CARDS_BY_ACCOUNT[account?.id] || []
  const [selectedId, setSelectedId] = useState(null)
  const [perms, setPerms]           = useState(null)
  const [seeded, setSeeded]         = useState(false)
  const [checking, setChecking]     = useState(false)
  const [tab, setTab]               = useState('overview')

  useEffect(() => { seedCardRelationships().then(() => setSeeded(true)) }, [])
  useEffect(() => { setSelectedId(cards[0]?.id || null); setPerms(null) }, [account?.id])

  useEffect(() => {
    if (!selectedId || !persona || !seeded) return
    setPerms(null); setChecking(true)
    const ctx = persona.poaContext ? { action: persona.poaContext } : {}
    Promise.all(CARD_PERMS.map(perm =>
      tracedFetch(`${GATEWAY_URL}/api/check`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource_type: 'card', resource_id: selectedId, permission: perm, subject_type: 'user', subject_id: persona.id, context: ctx })
      }).then(r => r.json()).then(d => ({ perm, d })).catch(() => ({ perm, d: { allowed: false } }))
    )).then(results => {
      const map = {}
      results.forEach(({ perm, d }) => { map[perm] = d })
      setPerms(map); setChecking(false)
      onCountsChange?.(countAllowed(CARD_ACTIONS, map))
    })
  }, [selectedId, persona?.id, seeded])

  const selected = cards.find(c => c.id === selectedId)

  if (!cards.length) {
    return (
      <div className="p-8 text-center text-text-muted text-sm">
        No cards linked to this account. Run a scenario step to create relationships in SpiceDB.
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Card selector dropdown */}
      <div className="flex-shrink-0 px-4 py-2.5 border-b border-border bg-surface-3/10 flex items-center gap-3">
        <label className="text-xs text-text-muted font-medium">Card:</label>
        <select
          value={selectedId || ''}
          onChange={e => { setSelectedId(e.target.value); setPerms(null) }}
          className="flex-1 text-xs rounded-lg border border-border bg-surface-2 px-2 py-1.5 text-text-primary focus:outline-none focus:border-accent"
        >
          {cards.map(c => (
            <option key={c.id} value={c.id}>
              •••• {c.last4} — {c.nickname} ({c.network}) · {c.cardholder_name}
            </option>
          ))}
        </select>
        {selected && (
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold flex-shrink-0 ${selected.status === 'Active' ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning'}`}>
            {selected.status}
          </span>
        )}
      </div>

      <DomainTabs tab={tab} setTab={setTab} />

      <div className="flex-1 overflow-y-auto">
        {tab === 'overview' && (
          <div>
            {selected && (
              <div className="px-4 py-3 border-b border-border/40 grid grid-cols-2 gap-3">
                {[['Nickname', selected.nickname], ['Network', selected.network], ['Last 4', '•••• ' + selected.last4], ['Cardholder', selected.cardholder_name]].map(([k, v]) => (
                  <div key={k} className="bg-surface-3 rounded-lg p-3">
                    <div className="text-xs text-text-muted mb-0.5">{k}</div>
                    <div className="text-sm text-text-primary">{v}</div>
                  </div>
                ))}
              </div>
            )}
            <ActionGrid
              actions={CARD_ACTIONS} permissions={perms} loading={!seeded || checking} isAtty={isAtty}
              onAction={() => showToast?.('Card action — simulated', 'success')}
            />
          </div>
        )}
        {tab === 'permissions' && (
          <>
            <PermTable
              permissions={perms}
              actions={CARD_ACTIONS}
              title={`Card permissions for ${persona?.name} on card ${selected?.nickname || ''} — checked live via SpiceDB card resource`}
              isAtty={isAtty}
            />
            <TuplesBlock
              tuples={selected ? [
                `card:${selected.id}#card_holder@user:${selected.cardholder_id}`,
                `card:${selected.id}#account@account:${account.id}`,
              ] : []}
              derivations={[
                ['can_view_card', `→ account:${account.id}→viewer (all relations)`],
                ['can_change_pin', `→ account:${account.id}→holder ONLY — no PoA`],
                ['can_freeze_card', `→ (account:${account.id}→holder + ops_agent) - blocked`],
                ['can_view_fp_card', `→ account:${account.id}→attorney ONLY`],
              ]}
              note="SpiceDB traverses card→account→relations at check time. No separate card ACL — permissions are derived."
            />
          </>
        )}
      </div>
    </div>
  )
}

// ─── Domain: Payments ─────────────────────────────────────────────────────────
function PaymentsDomain({ account, persona, accountPermissions, showToast, isAtty }) {
  const [tab, setTab] = useState('overview')

  const permissions = {
    can_view_upcoming:       accountPermissions?.can_view,
    can_initiate_fps:        accountPermissions?.can_transact,
    can_setup_payee:         accountPermissions?.can_manage_payees,
    can_setup_dd:            accountPermissions?.can_manage_payees,
    can_cancel_so:           accountPermissions?.can_cancel_scheduled,
    can_cancel_dd:           accountPermissions?.can_manage_payees,
    can_modify_limits:       accountPermissions?.can_freeze,
    can_approve_online_card: accountPermissions?.can_transact,
  }

  const canTransact = accountPermissions?.can_transact?.allowed
  const canPayees   = accountPermissions?.can_manage_payees?.allowed
  const canView     = accountPermissions?.can_view?.allowed

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <DomainTabs tab={tab} setTab={setTab} />
      <div className="flex-1 overflow-y-auto">
        {tab === 'overview' && (
          <div>
            <div className="px-4 py-3 bg-amber-50 dark:bg-amber-950/20 border-b border-amber-200/60 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
              Payments permissions are derived from account relations — no separate payment resource is checked.
              The{' '}<span className="font-mono">payment#source_account@account:{account?.id}</span>{' '}traversal means any payment resource on this account evaluates identically.
            </div>
            <ActionGrid
              actions={PAYMENT_ACTIONS} permissions={permissions} isAtty={isAtty}
              onAction={() => showToast?.('Payment action — simulated', 'success')}
              note={canView && !canTransact ? `${persona?.name} has view-only access — cannot initiate payments` : null}
            />
          </div>
        )}
        {tab === 'permissions' && (
          <>
            <PermTable
              permissions={permissions} actions={PAYMENT_ACTIONS} isAtty={isAtty}
              title={`Payment permissions for ${persona?.name} — derived from account:${account?.id}`}
            />
            <TuplesBlock
              derivations={PAYMENT_ACTIONS.map(a => [a.permission, `→ account:${account?.id}#${a.src}`])}
              note={`payment#source_account@account:${account?.id} — SpiceDB traverses this edge at check time.`}
            />
          </>
        )}
      </div>
    </div>
  )
}

// ─── Domain: Communications ───────────────────────────────────────────────────
function CommsDomain({ account, persona, accountPermissions, isAtty }) {
  const [tab, setTab] = useState('overview')

  const permissions = {
    can_view_documents:           accountPermissions?.can_view,
    can_view_security_alerts:     accountPermissions?.can_manage_holders,
    can_send_message:             accountPermissions?.can_view,
    can_initiate_case:            accountPermissions?.can_view,
    can_configure_notifications:  accountPermissions?.can_configure_notifications,
    can_receive_notifications:    accountPermissions?.can_view,
  }

  const canView   = accountPermissions?.can_view?.allowed
  const canAlerts = accountPermissions?.can_manage_holders?.allowed

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <DomainTabs tab={tab} setTab={setTab} />
      <div className="flex-1 overflow-y-auto">
        {tab === 'overview' && (
          <div>
            {canView && !canAlerts && (
              <div className="px-4 py-3 bg-indigo-50 dark:bg-indigo-950/20 border-b border-indigo-200/60 text-xs text-indigo-800 dark:text-indigo-200 leading-relaxed">
                <span className="font-bold">Privacy shield active:</span> {persona?.name} can view statements & send messages, but personal security alerts are restricted to the account holder only.
              </div>
            )}
            <ActionGrid actions={COMMS_ACTIONS} permissions={permissions} isAtty={isAtty} />
          </div>
        )}
        {tab === 'permissions' && (
          <>
            <PermTable
              permissions={permissions} actions={COMMS_ACTIONS} isAtty={isAtty}
              title={`Communications permissions for ${persona?.name}`}
            />
            <TuplesBlock
              derivations={[
                ['can_view_documents', `→ account:${account?.id}→viewer (all relations)`],
                ['can_view_security_alerts', `→ account:${account?.id}→holder ONLY — not attorney, not delegate`],
                ['can_send_message', `→ account:${account?.id}→viewer`],
                ['can_configure_notifications', `→ account:${account?.id}→viewer`],
              ]}
              note="Security alerts deliberately use account→holder, not viewer. Personal security comms must never be delegated — even to a PoA attorney."
            />
          </>
        )}
      </div>
    </div>
  )
}

// ─── Domain: Customer ─────────────────────────────────────────────────────────
function CustomerDomain({ account, persona, accountPermissions, isAtty }) {
  const [tab, setTab] = useState('overview')
  const isHolder = accountPermissions?.can_delegate?.allowed
  const isOps    = accountPermissions?.can_complete_kyc?.allowed && !isAtty

  const permissions = {
    can_view_own_profile:         { allowed: !!isHolder,  reason: isHolder ? 'You are the account holder.' : 'Only the account holder can view their own profile.' },
    can_update_own_contact:       { allowed: !!isHolder,  reason: isHolder ? 'You are the account holder.' : 'Only the account holder can update their own contact details.' },
    can_view_fp_profile:          accountPermissions?.can_complete_kyc,
    can_update_fp_contact:        accountPermissions?.can_update_profile,
    can_complete_kyc:             accountPermissions?.can_complete_kyc,
    can_view_kyc_status:          accountPermissions?.can_manage_payees,
    can_manage_nominee:           accountPermissions?.can_delegate,
    can_view_vulnerability_flags: { allowed: !!isOps, reason: isOps ? 'Ops agents can view vulnerability flags.' : 'Vulnerability flags are restricted to ops agents only.' },
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <DomainTabs tab={tab} setTab={setTab} />
      <div className="flex-1 overflow-y-auto">
        {tab === 'overview' && (
          <div>
            {isOps && (
              <div className="px-4 py-3 bg-purple-50 dark:bg-purple-950/20 border-b border-purple-200/60 text-xs text-purple-800 dark:text-purple-200">
                Ops agent active — vulnerability flags and first-party profile access are visible.
              </div>
            )}
            <ActionGrid actions={CUSTOMER_ACTIONS} permissions={permissions} isAtty={isAtty} />
          </div>
        )}
        {tab === 'permissions' && (
          <>
            <PermTable
              permissions={permissions} actions={CUSTOMER_ACTIONS} isAtty={isAtty}
              title={`Customer permissions for ${persona?.name}`}
            />
            <TuplesBlock
              derivations={[
                ['can_view_own_profile',         `→ account:${account?.id}→holder (self only)`],
                ['can_view_fp_profile',          `→ (account:${account?.id}→attorney + ops_agent) - blocked`],
                ['can_update_fp_contact',        `→ account:${account?.id}→attorney - blocked (not ops)`],
                ['can_view_kyc_status',          `→ (account:${account?.id}→holder + attorney + ops_agent) - blocked`],
                ['can_view_vulnerability_flags', `→ account:${account?.id}→ops_agent ONLY`],
              ]}
            />
          </>
        )}
      </div>
    </div>
  )
}

// ─── Domain Nav (left rail, 176px) ────────────────────────────────────────────
function DomainNav({ activeDomain, setActiveDomain, domainCounts, layoutMode, setLayoutMode }) {
  return (
    <div className="w-44 flex-shrink-0 flex flex-col border-r border-border bg-surface-3/20 overflow-y-auto">
      {DOMAINS.map(d => {
        const active  = activeDomain === d.id
        const counts  = domainCounts[d.id]
        const allOk   = counts && counts.allowed === counts.total
        const none    = counts && counts.allowed === 0
        const partial = counts && !allOk && !none
        return (
          <button
            key={d.id}
            onClick={() => setActiveDomain(d.id)}
            className={`w-full flex items-center gap-3 px-3 text-left transition-all duration-150 ${active ? 'bg-surface-3/70' : 'hover:bg-surface-3/40'}`}
            style={{ minHeight: 60, borderLeft: `4px solid ${active ? d.color : 'transparent'}` }}
          >
            <span style={{ color: active ? d.color : 'var(--color-text-muted)', opacity: active ? 1 : 0.65 }}>
              <d.Icon size={22} />
            </span>
            <div className="flex-1 min-w-0">
              <div className={`text-sm leading-tight ${active ? 'font-bold text-text-primary' : 'font-medium text-text-secondary'}`}>
                {d.label}
              </div>
              {counts ? (
                <div className={`text-[11px] mt-0.5 font-semibold ${allOk ? 'text-success' : none ? 'text-danger' : 'text-amber-500'}`}>
                  {counts.allowed}/{counts.total} allowed
                </div>
              ) : (
                <div className="text-[11px] mt-0.5 text-text-muted">checking…</div>
              )}
            </div>
          </button>
        )
      })}

      {/* Layout mode toggle */}
      <div className="mt-auto p-3 border-t border-border/40">
        <div className="text-[9px] text-text-muted uppercase tracking-widest mb-2">Layout</div>
        <div className="flex gap-1">
          {[
            ['split',      '◫', 'Split (2/3 | 1/3)'],
            ['left-full',  '▯', 'Domain only'],
            ['right-full', '▮', 'Backend only'],
          ].map(([mode, icon, title]) => (
            <button key={mode} onClick={() => setLayoutMode(mode)} title={title}
              className={`flex-1 text-center py-1.5 rounded text-sm transition-colors ${layoutMode === mode ? 'bg-accent/20 text-accent font-bold' : 'text-text-muted hover:text-text-secondary'}`}
            >{icon}</button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Backend Flow Panel (right 1/3) ──────────────────────────────────────────
function BackendFlowPanel({ account, persona }) {
  const [httpCalls, setHttpCalls]       = useState([])
  const [auditEntries, setAuditEntries] = useState([])
  const [relationships, setRelationships] = useState([])
  const seenIds = useRef(new Set())

  // Layer 1: Browser → Service (tracedFetch subscription)
  useEffect(() => {
    return subscribeToApiCalls(entry => {
      setHttpCalls(prev => [entry, ...prev].slice(0, 10))
    })
  }, [])

  // Layers 2+3: audit log poll
  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch(`${GATEWAY_URL}/api/audit?limit=30`)
        const data = await res.json()
        const fresh = (data.entries || []).filter(e => !seenIds.current.has(e.id))
        if (fresh.length) {
          fresh.forEach(e => seenIds.current.add(e.id))
          setAuditEntries(prev => [...fresh, ...prev].slice(0, 30))
        }
      } catch {}
    }
    poll()
    const t = setInterval(poll, 1500)
    return () => clearInterval(t)
  }, [])

  // Fetch relation tuples for this account
  useEffect(() => {
    if (!account) return
    const load = async () => {
      try {
        const res = await fetch(`${GATEWAY_URL}/api/relationships`)
        const data = await res.json()
        setRelationships(data.relationships || [])
      } catch {}
    }
    load()
    const t = setInterval(load, 3000)
    return () => clearInterval(t)
  }, [account?.id])

  const recentHttp    = httpCalls.slice(0, 4)
  const recentChecks  = auditEntries.filter(e => e.operation === 'check').slice(0, 4)
  const recentSpiceDB = recentChecks.filter(e => e.routing === 'spicedb' || e.spicedb_result).slice(0, 4)

  // Filter tuples relevant to this account and its linked cards
  const accountCards = DEMO_CARDS_BY_ACCOUNT[account?.id] || []
  const cardIds = accountCards.map(c => c.id)
  const relevantTuples = relationships.filter(r =>
    r.resource_id === account?.id ||
    cardIds.includes(r.resource_id) ||
    r.subject_id === account?.id
  )

  const pathOf = url => {
    try { return new URL(url).pathname + (new URL(url).search || '').slice(0, 25) }
    catch { return url.replace(/^https?:\/\/[^/]+/, '').slice(0, 35) }
  }

  return (
    <div className="h-full flex flex-col overflow-hidden bg-surface-2/30">

      {/* Panel title */}
      <div className="flex-shrink-0 px-3 py-2.5 border-b border-border">
        <div className="font-bold uppercase tracking-widest text-text-muted" style={{ fontSize: 9 }}>Backend Flow</div>
        <div className="text-text-muted mt-0.5">Live calls + SpiceDB state</div>
      </div>

      <div className="flex-1 overflow-y-auto">

        {/* ── SECTION A: Request Flow ─────────────────────────────────────── */}
        <div className="px-3 py-2 bg-surface-3/30 border-b border-border">
          <div className="font-bold uppercase tracking-widest text-text-muted" style={{ fontSize: 9 }}>A — Request Flow</div>
        </div>

        {/* Layer 1 */}
        <div className="border-b border-border/60">
          <div className="px-3 py-1.5 flex items-center gap-1.5 bg-indigo-50 dark:bg-indigo-950/30 sticky top-0">
            <div className="w-4 h-4 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold flex-shrink-0" style={{ fontSize: 8 }}>1</div>
            <div className="font-bold text-indigo-700 dark:text-indigo-300" style={{ fontSize: 9 }}>🌐 BROWSER → SERVICE</div>
          </div>
          <div className="divide-y divide-border/40">
            {recentHttp.length === 0 && <div className="px-3 py-2 text-text-muted italic">Interact with the UI…</div>}
            {recentHttp.map(call => {
              const ok = call.status && call.status < 300
              return (
                <div key={call._httpId} className="px-3 py-1.5 space-y-0.5">
                  <div className="flex items-center gap-1">
                    <span className="px-1 py-0.5 rounded font-bold text-white flex-shrink-0" style={{ fontSize: 7, background: call.method === 'GET' ? '#6366f1' : '#10b981' }}>{call.method}</span>
                    <span className="font-mono text-text-secondary truncate" title={pathOf(call.url)}>{pathOf(call.url)}</span>
                  </div>
                  <div className="flex gap-2 font-mono">
                    <span className={ok ? 'text-success' : 'text-danger'}>{call.status || '—'}</span>
                    <span className="text-text-muted">{call.latencyMs}ms</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Layer 2 */}
        <div className="border-b border-border/60">
          <div className="px-3 py-1.5 flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/30 sticky top-0">
            <div className="w-4 h-4 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold flex-shrink-0" style={{ fontSize: 8 }}>2</div>
            <div className="font-bold text-emerald-700 dark:text-emerald-300" style={{ fontSize: 9 }}>🔒 SERVICE → GATEWAY</div>
          </div>
          <div className="divide-y divide-border/40">
            {recentChecks.length === 0 && <div className="px-3 py-2 text-text-muted italic">No permission checks yet…</div>}
            {recentChecks.map(e => (
              <div key={e.id} className="px-3 py-1.5 space-y-0.5">
                <div className="font-mono text-text-muted">POST /api/check</div>
                <div className="font-mono text-text-secondary truncate">{e.permission}</div>
                <div className="font-mono text-text-muted text-[9px]">{e.subject_id} → {e.resource_id}</div>
                <div className="flex items-center gap-2">
                  <span className={`font-bold ${e.result === 'ALLOW' ? 'text-success' : 'text-danger'}`}>{e.result}</span>
                  <span className="text-text-muted">{e.latency_ms?.toFixed(0)}ms</span>
                  {e.routing !== 'spicedb' && <span className="text-warning">[{e.routing}]</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Layer 3 */}
        <div className="border-b border-border">
          <div className="px-3 py-1.5 flex items-center gap-1.5 bg-purple-50 dark:bg-purple-950/30 sticky top-0">
            <div className="w-4 h-4 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold flex-shrink-0" style={{ fontSize: 8 }}>3</div>
            <div className="font-bold text-purple-700 dark:text-purple-300" style={{ fontSize: 9 }}>⚡ GATEWAY → SPICEDB</div>
          </div>
          <div className="divide-y divide-border/40">
            {recentSpiceDB.length === 0 && <div className="px-3 py-2 text-text-muted italic">Waiting for SpiceDB call…</div>}
            {recentSpiceDB.map(e => (
              <div key={e.id} className="px-3 py-1.5 space-y-0.5">
                <div className="font-mono text-text-muted">CheckPermission</div>
                <div className="font-mono text-text-secondary text-[9px] break-all">{e.resource_type}:{e.resource_id}</div>
                <div className="font-mono text-text-muted text-[9px]">#{e.permission}@{e.subject_type}:{e.subject_id}</div>
                <span className={`font-bold ${e.spicedb_result === 'ALLOW' ? 'text-success' : 'text-danger'}`}>
                  SpiceDB: {e.spicedb_result || e.result}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ── SECTION B: Relation Tuples ───────────────────────────────────── */}
        <div className="px-3 py-2 bg-surface-3/30 border-b border-border">
          <div className="font-bold uppercase tracking-widest text-text-muted" style={{ fontSize: 9 }}>B — Relation Tuples</div>
          <div className="text-text-muted mt-0.5">Stored in SpiceDB for account:{account?.id}</div>
        </div>
        <div className="divide-y divide-border/40">
          {relevantTuples.length === 0 && (
            <div className="px-3 py-3 text-text-muted italic">No tuples yet — run a scenario step to write relationships.</div>
          )}
          {relevantTuples.map((r, i) => (
            <div key={i} className="px-3 py-1.5">
              <div className="font-mono text-[9px] text-text-secondary leading-relaxed break-all">
                <span className="text-accent">{r.resource_type}:{r.resource_id}</span>
                <span className="text-text-muted">#{r.relation}</span>
                <span className="text-text-muted">@{r.subject_type}:{r.subject_id}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── AccountDetail (main export) ──────────────────────────────────────────────
export default function AccountDetail({ account, persona, onAction }) {
  const [permissions, setPermissions] = useState(null)
  const [loading, setLoading]         = useState(false)
  const [toast, setToast]             = useState(null)
  const [activeDomain, setActiveDomain] = useState('account')
  const [layoutMode, setLayoutMode]   = useState('split')
  const [domainCounts, setDomainCounts] = useState({})

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type }); setTimeout(() => setToast(null), 4000)
  }, [])

  const fetchPermissions = useCallback(async () => {
    if (!account || !persona) return
    setLoading(true)
    try {
      const poa = persona.poaContext ? `&poa_action=${persona.poaContext}` : ''
      const res = await tracedFetch(`${ACCOUNTS_URL}/accounts/${account.id}?user=${persona.id}${poa}`)
      const data = await res.json()
      setPermissions(data.permissions || {})
    } catch (e) { console.error(e) }
    setLoading(false)
  }, [account?.id, persona?.id])

  useEffect(() => { setPermissions(null); fetchPermissions() }, [fetchPermissions])
  useEffect(() => { setActiveDomain('account') }, [account?.id])

  // Compute domain counts from account permissions
  useEffect(() => {
    if (!permissions) { setDomainCounts({}); return }
    const paymentPerms = {
      can_view_upcoming: permissions?.can_view, can_initiate_fps: permissions?.can_transact,
      can_setup_payee: permissions?.can_manage_payees, can_setup_dd: permissions?.can_manage_payees,
      can_cancel_so: permissions?.can_cancel_scheduled, can_cancel_dd: permissions?.can_manage_payees,
      can_modify_limits: permissions?.can_freeze, can_approve_online_card: permissions?.can_transact,
    }
    const commsPerms = {
      can_view_documents: permissions?.can_view, can_view_security_alerts: permissions?.can_manage_holders,
      can_send_message: permissions?.can_view, can_initiate_case: permissions?.can_view,
      can_configure_notifications: permissions?.can_configure_notifications, can_receive_notifications: permissions?.can_view,
    }
    const isHolder = permissions?.can_delegate?.allowed
    const isAtty   = !!persona?.poaContext
    const isOps    = permissions?.can_complete_kyc?.allowed && !isAtty
    const customerPerms = {
      can_view_own_profile: { allowed: !!isHolder }, can_update_own_contact: { allowed: !!isHolder },
      can_view_fp_profile: permissions?.can_complete_kyc, can_update_fp_contact: permissions?.can_update_profile,
      can_complete_kyc: permissions?.can_complete_kyc, can_view_kyc_status: permissions?.can_manage_payees,
      can_manage_nominee: permissions?.can_delegate,
      can_view_vulnerability_flags: { allowed: !!isOps },
    }
    setDomainCounts(prev => ({
      ...prev,
      account:  countAllowed(ACCOUNT_ACTIONS, permissions),
      payments: countAllowed(PAYMENT_ACTIONS, paymentPerms),
      comms:    countAllowed(COMMS_ACTIONS, commsPerms),
      customer: countAllowed(CUSTOMER_ACTIONS, customerPerms),
    }))
  }, [permissions, persona?.id])

  const handleCardCounts = useCallback((counts) => {
    setDomainCounts(prev => ({ ...prev, cards: counts }))
  }, [])

  const handleAction = useCallback(async (permission) => {
    if (!account || !persona) return
    try {
      let result
      if (permission === 'can_transact') {
        const res = await tracedFetch(`${PAYMENTS_URL}/payments/initiate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: persona.id, account_id: account.id, payee: 'Sample Payee', amount: 50, reference: 'Demo payment', context: persona.poaContext ? { action: 'transact' } : null }) })
        result = await res.json()
      } else if (permission === 'can_manage_payees') {
        const res = await tracedFetch(`${PAYMENTS_URL}/payments/payee`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: persona.id, account_id: account.id, payee_name: 'New Payee Ltd', sort_code: '20-00-00', account_number: '12345678' }) })
        result = await res.json()
      } else if (permission === 'can_freeze') {
        const res = await tracedFetch(`${CARDS_URL}/cards/freeze`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: persona.id, account_id: account.id, card_id: 'CARD-DEMO-001' }) })
        result = await res.json()
      } else {
        result = { success: true, message: `${permission} — acknowledged (simulated)` }
      }
      onAction?.({ permission, result })
      showToast(result.message || 'Action completed', result.success ? 'success' : 'error')
    } catch (e) { showToast(`Error: ${e.message}`, 'error') }
  }, [account, persona, showToast, onAction])

  if (!account) {
    return (
      <div className="h-full flex items-center justify-center text-text-muted text-sm">
        Select an account above
      </div>
    )
  }

  const isAtty = !!persona?.poaContext
  const isBlocked = account.status !== 'Active'

  return (
    <div className="h-full flex flex-col overflow-hidden relative">
      {/* Toast */}
      {toast && (
        <div className={`absolute top-3 right-3 z-50 px-4 py-3 rounded-xl text-sm max-w-xs shadow-xl ${toast.type === 'success' ? 'bg-success/20 border border-success/40 text-success' : 'bg-danger/20 border border-danger/40 text-danger'}`}>
          {toast.type === 'success' ? '✓' : '✗'} {toast.msg}
        </div>
      )}

      {/* Full-width frozen / bereavement banner */}
      {isBlocked && (
        <div className={`flex-shrink-0 flex items-center gap-3 px-5 py-2.5 border-b text-sm font-medium ${
          account.status === 'Frozen'
            ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200'
            : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
        }`}>
          <span className="text-lg">{account.status === 'Frozen' ? '❄' : '🕊'}</span>
          <span>
            <span className="font-bold">{account.status === 'Frozen' ? 'Account Frozen' : 'Bereavement Mode'}</span>
            {' — '}
            {account.status === 'Frozen'
              ? 'All write operations are blocked. Viewing is still permitted for authorised parties.'
              : 'Account is in bereavement state. Executor access may be granted via Power of Attorney.'}
          </span>
        </div>
      )}

      {/* Main area: domain nav + content + backend panel */}
      <div className="flex-1 flex overflow-hidden min-h-0">

        {/* ── Domain nav ──────────────────────────────────────────────────── */}
        <DomainNav
          activeDomain={activeDomain}
          setActiveDomain={setActiveDomain}
          domainCounts={domainCounts}
          layoutMode={layoutMode}
          setLayoutMode={setLayoutMode}
        />

        {/* ── Domain content (2/3 in split, full in left-full, hidden in right-full) */}
        {layoutMode !== 'right-full' && (
          <div className={`flex flex-col overflow-hidden min-w-0 ${layoutMode === 'split' ? 'flex-[3]' : 'flex-1'}`}>
            {activeDomain === 'account'  && <AccountDomain  account={account} persona={persona} permissions={permissions} loading={loading} onAction={handleAction} isAtty={isAtty} />}
            {activeDomain === 'cards'    && <CardsDomain    account={account} persona={persona} showToast={showToast} onCountsChange={handleCardCounts} isAtty={isAtty} />}
            {activeDomain === 'payments' && <PaymentsDomain account={account} persona={persona} accountPermissions={permissions} showToast={showToast} isAtty={isAtty} />}
            {activeDomain === 'comms'    && <CommsDomain    account={account} persona={persona} accountPermissions={permissions} isAtty={isAtty} />}
            {activeDomain === 'customer' && <CustomerDomain account={account} persona={persona} accountPermissions={permissions} isAtty={isAtty} />}
          </div>
        )}

        {/* ── Backend Flow panel (1/3 in split, full in right-full, hidden in left-full) */}
        {layoutMode !== 'left-full' && (
          <div className={`flex-shrink-0 border-l border-border overflow-hidden ${layoutMode === 'split' ? 'flex-[2]' : 'flex-1'}`}
            style={layoutMode === 'split' ? { minWidth: 260 } : {}}>
            <BackendFlowPanel account={account} persona={persona} />
          </div>
        )}

      </div>
    </div>
  )
}
