import { useState, useEffect } from 'react'

import { GATEWAY_URL } from '../../config.js'

const TIERS = [
  {
    label: 'HOLDER / OWNER',
    color: '#1e40af',
    bg: '#dbeafe',
    perms: [
      'can_view', 'can_view_documents', 'can_view_payments',
      'can_transact', 'can_manage_payees', 'can_cancel_scheduled',
      'can_freeze', 'can_delegate', 'can_manage_holders', 'can_close',
      'can_contact_bank', 'can_configure_notifications',
    ],
  },
  {
    label: 'ATTORNEY (Power of Attorney)',
    color: '#b45309',
    bg: '#fef3c7',
    perms: [
      'can_view', 'can_view_documents', 'can_view_payments',
      'can_transact', 'can_manage_payees', 'can_cancel_scheduled',
      'can_freeze', 'can_contact_bank', 'can_complete_kyc',
      'can_update_profile', 'can_configure_notifications',
      '(scope-dependent via poa_scope caveat)',
    ],
  },
  {
    label: 'DELEGATE — View',
    color: '#0369a1',
    bg: '#e0f2fe',
    perms: [
      'can_view', 'can_view_documents', 'can_view_payments',
      'can_contact_bank', 'can_configure_notifications',
    ],
  },
]

// Structured layout — accounts top row, people bottom row, curved arcs
const W = 740, H = 300
const ACCTS = [
  { id: 'james_current', label: "James's Current", x: 130, y: 44  },
  { id: 'joint_js',      label: 'Joint Account',  x: 370, y: 44  },
  { id: 'anita_savings', label: "Anita's Savings", x: 610, y: 44  },
]
const USERS = [
  { id: 'james',  label: 'James',  role: 'Owner+Holder', x: 70,  y: 230 },
  { id: 'sarah',  label: 'Sarah',  role: 'Holder',       x: 210, y: 230 },
  { id: 'raj',    label: 'Raj',    role: 'Delegate',     x: 350, y: 230 },
  { id: 'priya',  label: 'Priya',  role: 'Attorney',     x: 490, y: 230 },
  { id: 'anita',  label: 'Anita',  role: 'Owner+Holder', x: 630, y: 230 },
]
const SCHEMA_EDGES = [
  { from: 'james',  to: 'james_current', label: 'Owner+Holder', color: '#4F46E5', dash: false },
  { from: 'james',  to: 'joint_js',      label: 'Holder',       color: '#4F46E5', dash: false },
  { from: 'sarah',  to: 'joint_js',      label: 'Holder',       color: '#4F46E5', dash: false },
  { from: 'raj',    to: 'james_current', label: 'View',         color: '#059669', dash: true  },
  { from: 'priya',  to: 'anita_savings', label: 'PoA',          color: '#b45309', dash: true  },
  { from: 'anita',  to: 'anita_savings', label: 'Owner+Holder', color: '#4F46E5', dash: false },
]
const SCHEMA_LEGEND = [
  { label: 'Owner/Holder', color: '#4F46E5', dash: false },
  { label: 'View',         color: '#059669', dash: true  },
  { label: 'PoA',          color: '#b45309', dash: true  },
  { label: 'Blocked',      color: '#ef4444', dash: false },
]

function SchemaVisual() {
  const userMap  = Object.fromEntries(USERS.map(u => [u.id, u]))
  const acctMap  = Object.fromEntries(ACCTS.map(a => [a.id, a]))

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full rounded-xl border border-slate-200 bg-white shadow-sm"
      style={{ maxHeight: 300 }}
    >
      <defs>
        <marker id="sarr" markerWidth="7" markerHeight="5" refX="7" refY="2.5" orient="auto">
          <polygon points="0 0, 7 2.5, 0 5" fill="#94a3b8" opacity="0.7" />
        </marker>
        <filter id="sdrop" x="-10%" y="-10%" width="120%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.08" />
        </filter>
      </defs>

      {/* Section labels */}
      <text x={12} y={20} fontSize="9" fontWeight="700" fill="#94a3b8" letterSpacing="1">ACCOUNTS</text>
      <text x={12} y={218} fontSize="9" fontWeight="700" fill="#94a3b8" letterSpacing="1">PEOPLE</text>

      {/* Divider */}
      <line x1="10" y1="140" x2={W - 10} y2="140" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4,4" />

      {/* Edges */}
      {SCHEMA_EDGES.map((e, i) => {
        const u  = userMap[e.from]
        const a  = acctMap[e.to]
        if (!u || !a) return null
        const cx = (u.x + a.x) / 2
        const cy = (u.y + a.y) / 2 - 18
        return (
          <g key={i}>
            <path
              d={`M${u.x},${u.y - 20} Q${cx},${cy} ${a.x},${a.y + 22}`}
              fill="none" stroke={e.color} strokeWidth="1.5"
              strokeDasharray={e.dash ? '5,3' : 'none'}
              strokeOpacity="0.75"
              markerEnd="url(#sarr)"
            />
            <text
              x={(u.x + a.x) / 2} y={(u.y - 20 + a.y + 22) / 2 - 6}
              textAnchor="middle" fontSize="8" fill={e.color} fontWeight="500"
              paintOrder="stroke" stroke="white" strokeWidth="3px"
            >
              {e.label}
            </text>
          </g>
        )
      })}

      {/* Account nodes */}
      {ACCTS.map(a => (
        <g key={a.id} filter="url(#sdrop)">
          <rect x={a.x - 66} y={a.y} width="132" height="44" rx="10"
            fill="#ECFDF5" stroke="#059669" strokeWidth="1.5" />
          <text x={a.x} y={a.y + 17} textAnchor="middle" fontSize="10" fontWeight="700" fill="#065f46">{a.label}</text>
          <text x={a.x} y={a.y + 32} textAnchor="middle" fontSize="8" fill="#059669">account</text>
        </g>
      ))}

      {/* User nodes */}
      {USERS.map(u => (
        <g key={u.id} filter="url(#sdrop)">
          <circle cx={u.x} cy={u.y} r={22} fill="#EEF2FF" stroke="#6366f1" strokeWidth="1.5" />
          <text x={u.x} y={u.y - 3} textAnchor="middle" fontSize="10" fontWeight="700" fill="#3730a3">{u.label}</text>
          <text x={u.x} y={u.y + 10} textAnchor="middle" fontSize="7.5" fill="#6366f1">{u.role}</text>
          <text x={u.x} y={u.y + 38} textAnchor="middle" fontSize="8" fill="#94a3b8">{u.label}</text>
        </g>
      ))}

      {/* Legend */}
      <g transform={`translate(10, ${H - 18})`}>
        {SCHEMA_LEGEND.map((l, i) => (
          <g key={l.label} transform={`translate(${i * 120}, 0)`}>
            <line x1="0" y1="5" x2="20" y2="5" stroke={l.color} strokeWidth="2"
              strokeDasharray={l.dash ? '4,2' : 'none'} />
            <text x="24" y="9" fontSize="8" fill="#64748b">{l.label}</text>
          </g>
        ))}
      </g>
    </svg>
  )
}

export default function SchemaExplorerCard() {
  const [view, setView]         = useState('visual')  // 'visual' | 'raw'
  const [schemaText, setSchema] = useState('')
  const [copied, setCopied]     = useState(false)

  useEffect(() => {
    fetch(`${GATEWAY_URL}/api/schema`)
      .then(r => r.json())
      .then(d => setSchema(d.schema_text || ''))
      .catch(() => {})
  }, [])

  const handleCopy = () => {
    navigator.clipboard.writeText(schemaText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-bold text-indigo-700 mb-1">Schema Explorer</h2>
          <p className="text-slate-500 text-sm">How relationships are modelled in SpiceDB.</p>
        </div>

        {/* Toggle */}
        <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
          {['visual', 'raw'].map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                view === v ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {v === 'visual' ? 'Visual' : 'Technical (ZED)'}
            </button>
          ))}
        </div>
      </div>

      {view === 'visual' ? (
        <div className="space-y-6">
          {/* ER diagram */}
          <SchemaVisual />

          {/* Permissions pyramid */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">Permissions Pyramid</div>
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
              {TIERS.map((tier, i) => (
                <div
                  key={tier.label}
                  className="px-5 py-4 border-b border-slate-100 last:border-b-0"
                  style={{ borderLeft: `4px solid ${tier.color}`, background: i === 0 ? tier.bg + '55' : undefined }}
                >
                  <div className="text-xs font-bold mb-2" style={{ color: tier.color }}>{tier.label}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {tier.perms.map(p => (
                      <span
                        key={p}
                        className="text-xs px-2 py-0.5 rounded-full font-mono"
                        style={{ background: tier.bg, color: tier.color }}
                      >
                        {p}
                      </span>
                    ))}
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
      ) : (
        <div className="relative">
          <div className="absolute top-3 right-3 z-10">
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 shadow-sm"
            >
              {copied ? '✓ Copied' : 'Copy'}
            </button>
          </div>
          <pre className="bg-slate-900 text-slate-100 rounded-xl p-5 overflow-auto text-xs font-mono leading-relaxed shadow-inner"
               style={{ maxHeight: 560 }}>
            <code>{schemaText || 'Loading schema…'}</code>
          </pre>
        </div>
      )}
    </div>
  )
}
