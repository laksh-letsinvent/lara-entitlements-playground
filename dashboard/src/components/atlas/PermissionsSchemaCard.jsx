import { useState, useEffect } from 'react'

import { GATEWAY_URL } from '../../config.js'

const SUBJECTS = [
  { id: 'owner',        label: 'Owner',        sub: 'Full control' },
  { id: 'joint_holder', label: 'Joint Holder',  sub: 'Co-owner' },
  { id: 'view',         label: 'View',          sub: 'Delegate' },
  { id: 'poa',          label: 'PoA',           sub: 'Attorney' },
  { id: 'ops',          label: 'Ops',           sub: 'Internal' },
]

const DOMAINS = [
  {
    id: 'ACCOUNTS', label: 'Accounts', color: '#4F46E5', bg: '#EEF2FF',
    actions: [
      { name: 'View balance & transaction history',    owner: 'allow', joint_holder: 'allow', view: 'allow', poa: 'allow', ops: 'conditional', notes: 'Ops: on customer consent' },
      { name: 'View account details (sort/acc no.)',   owner: 'allow', joint_holder: 'allow', view: 'allow', poa: 'allow', ops: 'conditional', notes: '' },
      { name: 'Open a new account',                    owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'deny',  ops: 'deny',        notes: 'PoA: via contact centre' },
      { name: 'Close account',                         owner: 'allow', joint_holder: 'conditional', view: 'deny', poa: 'deny', ops: 'deny',   notes: 'Joint: may need both holders' },
      { name: 'Freeze / unfreeze account',             owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'conditional', ops: 'conditional', notes: 'PoA: scope-dependent' },
      { name: 'Add / remove joint holder',             owner: 'allow', joint_holder: 'conditional', view: 'deny', poa: 'deny', ops: 'deny',   notes: 'Requires consent of all holders' },
      { name: 'Grant delegated access (View)',         owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'deny',  ops: 'deny',        notes: 'First Party grants in-app' },
      { name: 'Revoke delegated access',               owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'deny',  ops: 'conditional', notes: 'Ops: on First Party request' },
      { name: 'Switch between own/delegated profiles', owner: 'deny',  joint_holder: 'deny',  view: 'allow', poa: 'allow', ops: 'deny',        notes: 'Delegate-only action' },
    ],
  },
  {
    id: 'PAYMENTS', label: 'Payments', color: '#059669', bg: '#ECFDF5',
    actions: [
      { name: 'View upcoming payments',                owner: 'allow', joint_holder: 'allow', view: 'allow', poa: 'allow', ops: 'conditional', notes: '' },
      { name: 'Initiate Faster Payment (FPS)',         owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'allow', ops: 'conditional', notes: '' },

      { name: 'Set up new payee',                      owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'allow', ops: 'conditional', notes: 'Only PoA among delegates' },
      { name: 'Set up new Direct Debit',               owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'allow', ops: 'conditional', notes: '' },
      { name: 'Cancel Standing Order',                 owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'allow', ops: 'conditional', notes: '' },
      { name: 'Cancel Direct Debit',                   owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'allow', ops: 'conditional', notes: '' },
      { name: 'Modify payment limits',                 owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'conditional', ops: 'deny',  notes: 'PoA: scope-dependent' },
      { name: 'Approve high-value payment',            owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'conditional', ops: 'deny',  notes: 'Future: both-to-sign for joint' },
      { name: 'Approve Online Card Transaction',        owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'allow', ops: 'deny',        notes: '' },
    ],
  },
  {
    id: 'CARDS', label: 'Cards', color: '#7C3AED', bg: '#F5F3FF',
    actions: [
      { name: 'View own card details',                 owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'allow', ops: 'deny',        notes: 'Joint: each sees own card' },
      { name: 'View First Party card details',         owner: 'deny',  joint_holder: 'deny',  view: 'deny',  poa: 'allow', ops: 'deny',        notes: 'Only PoA can see FP card' },
      { name: 'Freeze / unfreeze own card',            owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'deny',  ops: 'deny',        notes: '' },
      { name: 'Change own card PIN',                   owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'deny',  ops: 'deny',        notes: 'Delegate cannot change PIN' },
      { name: 'Change card controls',                  owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'allow', ops: 'deny',        notes: 'Only PoA among delegates' },
      { name: 'Report card lost / stolen',             owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'conditional', ops: 'conditional', notes: '' },
      { name: 'Request replacement card',              owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'conditional', ops: 'conditional', notes: 'PoA via contact centre' },
      { name: 'Set card spending limits',              owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'allow', ops: 'deny',        notes: 'Only PoA among delegates' },
    ],
  },
  {
    id: 'COMMUNICATIONS', label: 'Communications', color: '#0ea5e9', bg: '#F0F9FF',
    actions: [
      { name: 'View account documents & statements',   owner: 'allow', joint_holder: 'allow', view: 'allow', poa: 'allow', ops: 'conditional', notes: '' },
      { name: 'View personal security alerts',         owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'deny',  ops: 'deny',        notes: 'Personal to individual' },
      { name: 'Send secure message to bank',           owner: 'allow', joint_holder: 'allow', view: 'allow', poa: 'allow', ops: 'conditional', notes: '' },
      { name: 'Initiate a case / complaint',           owner: 'allow', joint_holder: 'allow', view: 'allow', poa: 'allow', ops: 'conditional', notes: '' },
      { name: 'Configure notification preferences',    owner: 'allow', joint_holder: 'allow', view: 'allow', poa: 'allow', ops: 'deny',        notes: '' },
      { name: 'Configure spend notification scope',    owner: 'deny',  joint_holder: 'deny',  view: 'allow', poa: 'allow', ops: 'deny',        notes: 'All spend / own spend / none' },
      { name: 'Receive servicing notifications',       owner: 'allow', joint_holder: 'allow', view: 'allow', poa: 'allow', ops: 'deny',        notes: '' },
      { name: 'Receive payment notifications',         owner: 'allow', joint_holder: 'allow', view: 'allow', poa: 'allow', ops: 'deny',        notes: 'Both parties notified' },
      { name: 'Receive statement-ready notification',  owner: 'allow', joint_holder: 'allow', view: 'allow', poa: 'allow', ops: 'deny',        notes: '' },
    ],
  },
  {
    id: 'CUSTOMER', label: 'Customer', color: '#b45309', bg: '#FEF3C7',
    actions: [
      { name: 'View own profile details',              owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'deny',  ops: 'deny',        notes: 'Each person manages own profile' },
      { name: 'Update own contact details',            owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'deny',  ops: 'deny',        notes: '' },
      { name: 'View First Party profile',              owner: 'deny',  joint_holder: 'deny',  view: 'deny',  poa: 'conditional', ops: 'conditional', notes: 'PoA: scope-dependent' },
      { name: 'Update First Party contact details',    owner: 'deny',  joint_holder: 'deny',  view: 'deny',  poa: 'conditional', ops: 'deny',  notes: 'PoA only, depends on LPA scope' },
      { name: 'Complete KYC on behalf of FP',         owner: 'deny',  joint_holder: 'deny',  view: 'deny',  poa: 'allow', ops: 'conditional', notes: '' },
      { name: 'View KYC / identity status',           owner: 'allow', joint_holder: 'allow', view: 'deny',  poa: 'conditional', ops: 'conditional', notes: 'Sensitive — audit logged' },
      { name: 'Manage beneficiary / nominee',          owner: 'allow', joint_holder: 'conditional', view: 'deny', poa: 'conditional', ops: 'deny', notes: 'Joint: may need both; PoA: scope' },
      { name: 'View vulnerability flags',              owner: 'deny',  joint_holder: 'deny',  view: 'deny',  poa: 'deny',  ops: 'conditional', notes: 'Ops/internal only' },
    ],
  },
]

const STATE_OVERRIDES = [
  { state: 'Active',            impact: 'Full access as per permission matrix', color: '#059669', bg: '#ECFDF5' },
  { state: 'Suspended',         impact: 'All parties restricted — all writes denied', color: '#ef4444', bg: '#FEF2F2' },
  { state: 'LEFT (Closed)',     impact: 'All access revoked for all parties', color: '#64748b', bg: '#F8FAFC' },
  { state: 'Suspected Deceased',impact: 'Delegates read-only; survivorship rules for joint', color: '#9333ea', bg: '#F5F3FF' },
  { state: 'Frozen (Fraud)',    impact: 'No transactions for anyone — all writes denied', color: '#2563eb', bg: '#EFF6FF' },
  { state: 'Dormant',           impact: 'Restricted — reactivation needed', color: '#d97706', bg: '#FFFBEB' },
]

// Schema visual constants
const W = 740, H = 440
const ACCTS = [
  { id: 'james_current', label: "James's Current", x: 130, y: 50 },
  { id: 'joint_js',      label: 'Joint Account',  x: 370, y: 50 },
  { id: 'anita_savings', label: "Anita's Savings", x: 610, y: 50 },
]
const USERS = [
  { id: 'james',  label: 'James',  role: 'Owner+Holder',  x: 70,  y: 195 },
  { id: 'sarah',  label: 'Sarah',  role: 'Holder',        x: 210, y: 195 },
  { id: 'raj',    label: 'Raj',    role: 'View delegate', x: 350, y: 195 },
  { id: 'priya',  label: 'Priya',  role: 'Attorney',      x: 490, y: 195 },
  { id: 'anita',  label: 'Anita',  role: 'Owner+Holder',  x: 630, y: 195 },
]
const EDGES = [
  { from: 'james',  to: 'james_current', label: 'Owner+Holder', color: '#4F46E5', dash: false },
  { from: 'james',  to: 'joint_js',      label: 'Holder',       color: '#4F46E5', dash: false },
  { from: 'sarah',  to: 'joint_js',      label: 'Holder',       color: '#4F46E5', dash: false },
  { from: 'raj',    to: 'james_current', label: 'View',         color: '#059669', dash: true  },
  { from: 'priya',  to: 'anita_savings', label: 'PoA',          color: '#b45309', dash: true  },
  { from: 'anita',  to: 'anita_savings', label: 'Owner+Holder', color: '#4F46E5', dash: false },
]
// Domain entities governed by account
const DOMAINS_VIZ = [
  { id: 'card',          label: 'Card',        type: 'card',          x: 100, y: 340, color: '#7C3AED', bg: '#F5F3FF' },
  { id: 'payment',       label: 'Payment',     type: 'payment',       x: 255, y: 340, color: '#059669', bg: '#ECFDF5' },
  { id: 'communication', label: 'Comms',       type: 'communication', x: 410, y: 340, color: '#0ea5e9', bg: '#F0F9FF' },
  { id: 'customer',      label: 'Customer',    type: 'customer',      x: 565, y: 340, color: '#b45309', bg: '#FEF3C7' },
]
// Account → Domain edges (downward)
const DOMAIN_EDGES = [
  { account: 'james_current', domain: 'card',          color: '#7C3AED' },
  { account: 'joint_js',      domain: 'payment',       color: '#059669' },
  { account: 'joint_js',      domain: 'communication', color: '#0ea5e9' },
  { account: 'anita_savings', domain: 'customer',      color: '#b45309' },
]
const LEGEND = [
  { label: 'Owner/Holder', color: '#4F46E5', dash: false },
  { label: 'View',         color: '#059669', dash: true  },
  { label: 'PoA',          color: '#b45309', dash: true  },
  { label: 'Blocked',      color: '#ef4444', dash: false },
]

const DOMAIN_COLORS = {
  Accounts:      { color: '#4F46E5', bg: '#EEF2FF' },
  Cards:         { color: '#7C3AED', bg: '#F5F3FF' },
  Payments:      { color: '#059669', bg: '#ECFDF5' },
  Communications:{ color: '#0ea5e9', bg: '#F0F9FF' },
  Customer:      { color: '#b45309', bg: '#FEF3C7' },
}

const TIERS = [
  { label: 'HOLDER / OWNER', color: '#1e40af', bg: '#dbeafe',
    groups: [
      { domain: 'Accounts',       perms: ['can_view', 'can_view_payments', 'can_transact', 'can_manage_payees', 'can_cancel_scheduled', 'can_freeze', 'can_delegate', 'can_manage_holders', 'can_close'] },
      { domain: 'Cards',          perms: ['can_view_card', 'can_freeze_card', 'can_change_pin', 'can_change_card_controls', 'can_report_card', 'can_set_spending_limits'] },
      { domain: 'Payments',       perms: ['can_view_payments', 'can_transact', 'can_manage_payees', 'can_cancel_scheduled'] },
      { domain: 'Communications', perms: ['can_view_documents', 'can_view_security_alerts', 'can_send_message', 'can_contact_bank', 'can_configure_notifications'] },
      { domain: 'Customer',       perms: ['can_view_own_profile', 'can_update_profile', 'can_view_kyc_status', 'can_manage_beneficiary'] },
    ]},
  { label: 'ATTORNEY (Power of Attorney)', color: '#b45309', bg: '#fef3c7',
    groups: [
      { domain: 'Accounts',       perms: ['can_view', 'can_view_payments', 'can_transact', 'can_manage_payees', 'can_cancel_scheduled', 'can_freeze'] },
      { domain: 'Cards',          perms: ['can_view_fp_card (scope-dependent)', 'can_change_card_controls', 'can_report_card', 'can_set_spending_limits'] },
      { domain: 'Payments',       perms: ['can_transact', 'can_manage_payees', 'can_cancel_scheduled'] },
      { domain: 'Communications', perms: ['can_view_documents', 'can_send_message', 'can_contact_bank', 'can_configure_notifications'] },
      { domain: 'Customer',       perms: ['can_view_fp_profile', 'can_update_fp_contacts', 'can_complete_kyc (scope-dependent)'] },
    ]},
  { label: 'DELEGATE — View', color: '#0369a1', bg: '#e0f2fe',
    groups: [
      { domain: 'Accounts',       perms: ['can_view', 'can_view_payments'] },
      { domain: 'Cards',          perms: ['can_view_card (read-only)'] },
      { domain: 'Communications', perms: ['can_view_documents', 'can_send_message', 'can_contact_bank', 'can_configure_notifications'] },
    ]},
]

function Cell({ value }) {
  const cfg = {
    allow:       { bg: '#d1fae5', text: '#065f46', label: '✓' },
    deny:        { bg: '#fee2e2', text: '#991b1b', label: '✗' },
    conditional: { bg: '#fef3c7', text: '#92400e', label: '◐' },
  }
  const c = cfg[value] || cfg.deny
  return (
    <td className="px-2 py-2 text-center">
      <span
        className="inline-flex items-center justify-center w-6 h-6 rounded text-xs font-bold"
        style={{ background: c.bg, color: c.text }}
      >
        {c.label}
      </span>
    </td>
  )
}

function PermissionMatrix() {
  return (
    <div>
      <div className="bg-white rounded-xl border border-slate-200 overflow-auto shadow-sm">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 w-64">Action</th>
              {SUBJECTS.map(s => (
                <th key={s.id} className="px-2 py-3 text-center min-w-[80px]">
                  <div className="text-xs font-semibold text-slate-700">{s.label}</div>
                  <div className="text-[10px] text-slate-400">{s.sub}</div>
                </th>
              ))}
              <th className="px-3 py-3 text-left text-xs font-semibold text-slate-400 w-40">Notes</th>
            </tr>
          </thead>
          <tbody>
            {DOMAINS.map(domain => (
              <>
                <tr key={domain.id}>
                  <td
                    colSpan={SUBJECTS.length + 2}
                    className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest"
                    style={{ background: domain.bg, color: domain.color, borderLeft: `3px solid ${domain.color}`, borderTop: '1px solid #e2e8f0' }}
                  >
                    {domain.label}
                  </td>
                </tr>
                {domain.actions.map((action, ai) => (
                  <tr key={action.name} className={ai % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                    <td
                      className="px-4 py-2 text-xs text-slate-600 pl-6"
                      style={{ borderLeft: `3px solid ${domain.color}40` }}
                    >
                      {action.name}
                    </td>
                    <Cell value={action.owner} />
                    <Cell value={action.joint_holder} />
                    <Cell value={action.view} />
                    <Cell value={action.poa} />
                    <Cell value={action.ops} />
                    <td className="px-3 py-2 text-[10px] text-slate-400 italic">{action.notes}</td>
                  </tr>
                ))}
              </>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex gap-5 mt-3 text-xs text-slate-500">
        <span className="flex items-center gap-1.5"><span className="w-5 h-5 rounded bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[10px]">✓</span> ALLOW</span>
        <span className="flex items-center gap-1.5"><span className="w-5 h-5 rounded bg-red-100 text-red-700 flex items-center justify-center font-bold text-[10px]">✗</span> DENY</span>
        <span className="flex items-center gap-1.5"><span className="w-5 h-5 rounded bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-[10px]">◐</span> CONDITIONAL (scope/consent/context)</span>
      </div>

      {/* State overrides */}
      <div className="mt-6">
        <div className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-3">State Overrides — Take precedence over all permissions</div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {STATE_OVERRIDES.map(s => (
            <div key={s.state} className="rounded-lg p-3" style={{ background: s.bg, border: `1px solid ${s.color}30` }}>
              <div className="text-xs font-bold mb-1" style={{ color: s.color }}>{s.state}</div>
              <div className="text-xs text-slate-600">{s.impact}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function SchemaVisual() {
  const userMap  = Object.fromEntries(USERS.map(u => [u.id, u]))
  const acctMap  = Object.fromEntries(ACCTS.map(a => [a.id, a]))
  const domainMap = Object.fromEntries(DOMAINS_VIZ.map(d => [d.id, d]))

  return (
    <div className="space-y-5">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-xl border border-slate-200 bg-white shadow-sm" style={{ maxHeight: 440 }}>
        <defs>
          <marker id="psarr" markerWidth="7" markerHeight="5" refX="7" refY="2.5" orient="auto">
            <polygon points="0 0, 7 2.5, 0 5" fill="#94a3b8" opacity="0.7" />
          </marker>
          <marker id="psarr2" markerWidth="6" markerHeight="4" refX="6" refY="2" orient="auto">
            <polygon points="0 0, 6 2, 0 4" fill="#94a3b8" opacity="0.5" />
          </marker>
        </defs>

        {/* Row labels */}
        <text x={12} y={22} fontSize="9" fontWeight="700" fill="#94a3b8" letterSpacing="1">ACCOUNTS</text>
        <text x={12} y={185} fontSize="9" fontWeight="700" fill="#94a3b8" letterSpacing="1">PEOPLE</text>
        <text x={12} y={315} fontSize="9" fontWeight="700" fill="#94a3b8" letterSpacing="1">GOVERNED RESOURCES</text>

        {/* Dividers */}
        <line x1="10" y1="120" x2={W - 10} y2="120" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4,4" />
        <line x1="10" y1="275" x2={W - 10} y2="275" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4,4" />

        {/* User → Account edges */}
        {EDGES.map((e, i) => {
          const u = userMap[e.from], a = acctMap[e.to]
          if (!u || !a) return null
          const cx = (u.x + a.x) / 2, cy = (u.y + a.y) / 2 - 15
          return (
            <g key={i}>
              <path d={`M${u.x},${u.y - 20} Q${cx},${cy} ${a.x},${a.y + 22}`}
                fill="none" stroke={e.color} strokeWidth="1.5"
                strokeDasharray={e.dash ? '5,3' : 'none'} strokeOpacity="0.75"
                markerEnd="url(#psarr)" />
              <text x={(u.x + a.x) / 2} y={(u.y - 20 + a.y + 22) / 2 - 5}
                textAnchor="middle" fontSize="8" fill={e.color} fontWeight="500"
                paintOrder="stroke" stroke="white" strokeWidth="3px">
                {e.label}
              </text>
            </g>
          )
        })}

        {/* Account → Domain edges */}
        {DOMAIN_EDGES.map((e, i) => {
          const a = acctMap[e.account], d = domainMap[e.domain]
          if (!a || !d) return null
          return (
            <line key={i}
              x1={a.x} y1={a.y + 42}
              x2={d.x} y2={d.y - 16}
              stroke={e.color} strokeWidth="1" strokeOpacity="0.45"
              strokeDasharray="4,3"
              markerEnd="url(#psarr2)" />
          )
        })}

        {/* Account nodes */}
        {ACCTS.map(a => (
          <g key={a.id}>
            <rect x={a.x - 62} y={a.y} width="124" height="42" rx="9" fill="#ECFDF5" stroke="#059669" strokeWidth="1.5" />
            <text x={a.x} y={a.y + 16} textAnchor="middle" fontSize="10" fontWeight="700" fill="#065f46">{a.label}</text>
            <text x={a.x} y={a.y + 30} textAnchor="middle" fontSize="8" fill="#059669">account</text>
          </g>
        ))}

        {/* User nodes */}
        {USERS.map(u => (
          <g key={u.id}>
            <circle cx={u.x} cy={u.y} r="20" fill="#EEF2FF" stroke="#6366f1" strokeWidth="1.5" />
            <text x={u.x} y={u.y - 2} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#3730a3">{u.label}</text>
            <text x={u.x} y={u.y + 10} textAnchor="middle" fontSize="7" fill="#6366f1">{u.role}</text>
          </g>
        ))}

        {/* Domain entity nodes */}
        {DOMAINS_VIZ.map(d => (
          <g key={d.id}>
            <rect x={d.x - 52} y={d.y - 16} width="104" height="36" rx="7"
              fill={d.bg} stroke={d.color} strokeWidth="1.5" />
            <text x={d.x} y={d.y + 1} textAnchor="middle" fontSize="10" fontWeight="700" fill={d.color}>{d.label}</text>
            <text x={d.x} y={d.y + 13} textAnchor="middle" fontSize="7.5" fill={d.color} opacity="0.7">{d.type}</text>
          </g>
        ))}

        {/* Legend */}
        <g transform={`translate(10, ${H - 16})`}>
          {LEGEND.map((l, i) => (
            <g key={l.label} transform={`translate(${i * 130}, 0)`}>
              <line x1="0" y1="5" x2="20" y2="5" stroke={l.color} strokeWidth="2" strokeDasharray={l.dash ? '4,2' : 'none'} />
              <text x="24" y="9" fontSize="8" fill="#64748b">{l.label}</text>
            </g>
          ))}
        </g>
      </svg>

      <div>
        <div className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-3">Permissions Pyramid</div>
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          {TIERS.map((tier, i) => (
            <div key={tier.label} className="px-5 py-4 border-b border-slate-100 last:border-b-0"
              style={{ borderLeft: `4px solid ${tier.color}`, background: i === 0 ? tier.bg + '55' : undefined }}>
              <div className="text-xs font-bold mb-3" style={{ color: tier.color }}>{tier.label}</div>
              <div className="space-y-2">
                {tier.groups.map(g => {
                  const dc = DOMAIN_COLORS[g.domain] || { color: '#64748b', bg: '#f8fafc' }
                  return (
                    <div key={g.domain} className="flex items-start gap-2">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded flex-shrink-0 mt-0.5"
                        style={{ background: dc.bg, color: dc.color, border: `1px solid ${dc.color}30` }}>
                        {g.domain}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {g.perms.map(p => (
                          <span key={p} className="text-[10px] px-1.5 py-0.5 rounded font-mono"
                            style={{ background: tier.bg, color: tier.color }}>{p}</span>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
          <div className="px-5 py-3 bg-red-50 border-t border-red-100">
            <span className="text-xs font-bold text-red-700">❌ STATE BLOCKS </span>
            <span className="text-xs text-red-600">override all write permissions — frozen, suspended, bereavement flags set via account#blocked@flag:&lt;name&gt;</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function SchemaCode() {
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    fetch(`${GATEWAY_URL}/api/schema`)
      .then(r => r.json())
      .then(d => setText(d.schema_text || ''))
      .catch(() => {})
  }, [])

  return (
    <div className="relative">
      <div className="absolute top-3 right-3 z-10">
        <button
          onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000) }}
          className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 shadow-sm"
        >
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <pre className="bg-slate-900 text-slate-100 rounded-xl p-5 overflow-auto text-xs font-mono leading-relaxed shadow-inner" style={{ maxHeight: 560 }}>
        <code>{text || 'Loading schema…'}</code>
      </pre>
    </div>
  )
}

const TABS = ['Permission Matrix', 'Schema Visual', 'Schema Code']

export default function PermissionsSchemaCard() {
  const [tab, setTab] = useState('Permission Matrix')

  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-xl font-bold text-indigo-700 mb-1">Permissions & Schema</h2>
      <p className="text-slate-500 text-sm mb-5">Full permission matrix across 5 domains and 5 subject types, plus the ZED schema.</p>

      <div className="flex gap-1 bg-slate-100 rounded-lg p-1 mb-6 w-fit">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              tab === t ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Permission Matrix' && <PermissionMatrix />}
      {tab === 'Schema Visual'    && <SchemaVisual />}
      {tab === 'Schema Code'      && <SchemaCode />}
    </div>
  )
}
