import { useState, useEffect, useCallback } from 'react'

import { GATEWAY_URL } from '../../config.js'

const ACCOUNT_LABELS = {
  james_current: { label: "James's Current Account", icon: '💰' },
  joint_js:      { label: 'Joint Account (James & Sarah)', icon: '💰' },
  anita_savings: { label: "Anita's Savings", icon: '💰' },
}

const PERSONA_LABELS = {
  james:   'James Carter',
  sarah:   'Sarah Mitchell',
  raj:     'Raj Patel',
  priya:   'Priya Sharma',
  anita:   'Anita Sharma',
  edwards: 'Edwards',
}

const TIER_LABELS = {
  delegate_view: 'View',
}

function PersonaName({ id }) {
  return <span className="font-medium text-slate-800">{PERSONA_LABELS[id] || id}</span>
}

function StatusBadge({ blocked }) {
  if (!blocked || blocked.length === 0) {
    return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700">● Active</span>
  }
  const flags = blocked.map(b => b.flag).join(', ')
  if (flags.includes('frozen')) {
    return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-700">🧊 Frozen — {flags}</span>
  }
  return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-700">⚠️ Blocked — {flags}</span>
}

function AccountCard({ accountId, data, defaultExpanded }) {
  const [showRaw, setShowRaw]   = useState(false)
  const [expanded, setExpanded] = useState(defaultExpanded)
  const meta = ACCOUNT_LABELS[accountId] || { label: accountId, icon: '💰' }

  // Build raw tuples
  const rawTuples = [
    ...data.owners.map(u => `account:${accountId}#owner@user:${u.user}`),
    ...data.holders.map(u => `account:${accountId}#holder@user:${u.user}`),
    ...data.delegates.map(u => `account:${accountId}#${u.tier}@user:${u.user}`),
    ...data.attorneys.map(u => `account:${accountId}#attorney@user:${u.user}`),
    ...data.blocked.map(f => `account:${accountId}#blocked@flag:${f.flag}`),
  ]

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <button
        className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-slate-50 transition-colors"
        onClick={() => setExpanded(e => !e)}
      >
        <span className="text-xl">{meta.icon}</span>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-slate-800 text-sm">{meta.label}</div>
          <div className="text-[11px] text-slate-400 font-mono mt-0.5">{accountId}</div>
        </div>
        <StatusBadge blocked={data.blocked} />
        <svg
          className={`w-4 h-4 text-slate-400 flex-shrink-0 transition-transform ${expanded ? 'rotate-90' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {expanded && (
        <div className="border-t border-slate-100 px-5 py-4 space-y-4 text-sm">
          {/* Ownership */}
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">Ownership</div>
            {data.owners.length === 0 && data.holders.length === 0 ? (
              <div className="text-slate-400 text-xs">(none)</div>
            ) : (
              <div className="space-y-1">
                {[...new Set([...data.owners.map(u => u.user), ...data.holders.map(u => u.user)])].map(uid => {
                  const isOwner  = data.owners.some(u => u.user === uid)
                  const isHolder = data.holders.some(u => u.user === uid)
                  return (
                    <div key={uid} className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400">├──</span>
                      <span className="text-slate-500">👤</span>
                      <PersonaName id={uid} />
                      <span className="text-slate-400">—</span>
                      <span className="text-indigo-600 font-medium">
                        {[isOwner && 'Owner', isHolder && 'Holder'].filter(Boolean).join(', ')}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Delegates */}
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">Delegates</div>
            {data.delegates.length === 0 ? (
              <div className="text-slate-400 text-xs pl-4">(none)</div>
            ) : (
              <div className="space-y-1.5">
                {data.delegates.map((d, i) => (
                  <div key={i} className="text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">├──</span>
                      <span className="text-slate-500">👤</span>
                      <PersonaName id={d.user} />
                      <span className="text-slate-400">—</span>
                      <span className="text-purple-600 font-medium">{TIER_LABELS[d.tier] || d.tier}</span>
                    </div>
                    {d.caveat && (
                      <div className="ml-8 text-slate-400 text-[10px]">└── with caveat: {d.caveat}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Attorneys */}
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">Attorneys (Power of Attorney)</div>
            {data.attorneys.length === 0 ? (
              <div className="text-slate-400 text-xs pl-4">(none)</div>
            ) : (
              <div className="space-y-1.5">
                {data.attorneys.map((a, i) => (
                  <div key={i} className="text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">├──</span>
                      <span className="text-slate-500">👤</span>
                      <PersonaName id={a.user} />
                      <span className="text-slate-400">—</span>
                      <span className="text-amber-700 font-medium">Power of Attorney</span>
                    </div>
                    {a.caveat_context && Object.keys(a.caveat_context).length > 0 && (
                      <div className="ml-8 text-slate-400 text-[10px]">
                        └── Scope: {JSON.stringify(a.caveat_context)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* State blocks */}
          {data.blocked.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-red-400 mb-2">State Blocks</div>
              <div className="space-y-1">
                {data.blocked.map((b, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400">├──</span>
                    <span className="text-red-500">🚫</span>
                    <span className="font-medium text-red-600">flag:{b.flag}</span>
                    <span className="text-slate-400">— all write permissions blocked</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent changes */}
          {data.recent_changes && data.recent_changes.length > 0 && (
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">Recent Activity</div>
              <div className="space-y-1">
                {data.recent_changes.slice(0, 4).map((e, i) => (
                  <div key={i} className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="text-slate-300">├──</span>
                    <span>{e.operation === 'write' ? '✏️' : e.operation === 'delete' ? '🗑' : '🔍'}</span>
                    <span>{e.operation} {e.relation || e.permission} {e.subject_id ? `by ${e.subject_id}` : ''}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Raw tuples toggle */}
          <div>
            <button
              onClick={() => setShowRaw(r => !r)}
              className="text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1"
            >
              <svg className={`w-3 h-3 transition-transform ${showRaw ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
              {showRaw ? 'Hide' : 'Show'} raw relationships
            </button>
            {showRaw && (
              <div className="mt-2 bg-slate-900 rounded-lg p-3 space-y-0.5">
                {rawTuples.length === 0
                  ? <span className="text-slate-500 text-[11px] font-mono">(no relationships)</span>
                  : rawTuples.map((t, i) => (
                    <div key={i} className="text-[11px] font-mono text-slate-300">{t}</div>
                  ))
                }
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// Person-centric view
function PersonView({ personaId, personaData }) {
  if (!personaData || personaData.length === 0) {
    return <div className="text-sm text-slate-400 pl-4">No access to any accounts.</div>
  }
  return (
    <div className="space-y-2">
      {personaData.map((entry, i) => (
        <div key={i} className="bg-white rounded-lg border border-slate-200 px-4 py-3 text-sm">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-slate-400">├──</span>
            <span className="font-medium text-slate-700">{ACCOUNT_LABELS[entry.account]?.label || entry.account}</span>
            <span className="text-slate-400">—</span>
            <span className="font-medium text-indigo-600 text-xs">{entry.role}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

const PERSONAS = ['james', 'sarah', 'raj', 'priya', 'anita', 'edwards']

const RELATION_COLORS = {
  owner:         '#4F46E5',
  holder:        '#4F46E5',
  delegate_view: '#059669',
  attorney:      '#b45309',
  blocked:       '#ef4444',
}

function RawDataView({ rawRels, loading, error, onRefresh }) {
  const [search, setSearch]           = useState('')
  const [filterRelation, setFilter]   = useState('all')
  const [expandedCaveat, setExpanded] = useState(null)

  const relations = ['all', ...Array.from(new Set((rawRels || []).map(r => r.relation))).sort()]

  const filtered = (rawRels || []).filter(r => {
    const matchesFilter = filterRelation === 'all' || r.relation === filterRelation
    const matchesSearch = !search || (
      `${r.resource_type}:${r.resource_id} ${r.relation} ${r.subject_type}:${r.subject_id}`
        .toLowerCase().includes(search.toLowerCase())
    )
    return matchesFilter && matchesSearch
  })

  if (loading) return <div className="h-16 bg-slate-100 rounded-xl animate-pulse" />
  if (error) return <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-600">{error}</div>

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <select
          value={filterRelation}
          onChange={e => setFilter(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-300"
        >
          {relations.map(r => (
            <option key={r} value={r}>{r === 'all' ? 'All relations' : r}</option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Search tuples…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="flex-1 min-w-[160px] border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-300"
        />

        <button
          onClick={onRefresh}
          className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-600 hover:border-slate-400 transition-colors ml-auto"
        >
          🔄 Refresh
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              <th className="px-3 py-2 text-left font-semibold text-slate-500 w-8">#</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-500">Object</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-500">Relation</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-500">Subject</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-500">Caveat</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                  No relationships found
                </td>
              </tr>
            ) : filtered.map((r, i) => {
              const relColor = RELATION_COLORS[r.relation] || '#64748b'
              const caveat   = r.caveat?.name
              return (
                <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                  <td className="px-3 py-2 text-slate-400">{i + 1}</td>
                  <td className="px-3 py-2 font-mono" style={{ color: '#059669' }}>
                    {r.resource_type}:{r.resource_id}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                      style={{ background: relColor + '18', color: relColor }}
                    >
                      {r.relation}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono" style={{ color: '#4F46E5' }}>
                    {r.subject_type}:{r.subject_id}
                  </td>
                  <td className="px-3 py-2">
                    {caveat ? (
                      <button
                        onClick={() => setExpanded(expandedCaveat === i ? null : i)}
                        className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
                      >
                        [{caveat}]
                      </button>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                    {expandedCaveat === i && caveat && (
                      <div className="mt-1 bg-amber-50 border border-amber-200 rounded-lg p-2 text-[10px] font-mono text-amber-800">
                        {JSON.stringify(r.caveat?.context || {}, null, 2)}
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <div className="px-3 py-2 border-t border-slate-100 text-[10px] text-slate-400">
          Total: {filtered.length} relationship{filtered.length !== 1 ? 's' : ''}
          {rawRels && filtered.length !== rawRels.length && ` (filtered from ${rawRels.length})`}
        </div>
      </div>
    </div>
  )
}

export default function LiveDataCard() {
  const [tab, setTab]               = useState('friendly')  // 'friendly' | 'raw'
  const [viewMode, setViewMode]     = useState('account')   // 'account' | 'person'
  const [data, setData]             = useState(null)
  const [rawRels, setRawRels]       = useState(null)
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState(null)
  const [selectedPersona, setSelectedPersona] = useState('raj')

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [byAcct, raw] = await Promise.all([
        fetch(`${GATEWAY_URL}/api/relationships/by-account`).then(r => r.json()),
        fetch(`${GATEWAY_URL}/api/relationships`).then(r => r.json()),
      ])
      setData(byAcct.accounts || {})
      setRawRels(raw.relationships || [])
    } catch (e) {
      setError('Could not connect to gateway.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [])

  const personaData = (personaId) => {
    if (!data) return []
    const entries = []
    for (const [accountId, acct] of Object.entries(data)) {
      if (acct.owners.some(u => u.user === personaId)) entries.push({ account: accountId, role: 'Owner' })
      else if (acct.holders.some(u => u.user === personaId)) entries.push({ account: accountId, role: 'Holder' })
      else if (acct.delegates.some(u => u.user === personaId)) {
        const d = acct.delegates.find(u => u.user === personaId)
        entries.push({ account: accountId, role: TIER_LABELS[d.tier] || d.tier })
      } else if (acct.attorneys.some(u => u.user === personaId)) entries.push({ account: accountId, role: 'Power of Attorney' })
    }
    return entries
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-indigo-700 mb-1">Live Data Explorer</h2>
          <p className="text-slate-500 text-sm">Current state of all SpiceDB relationships.</p>
        </div>

        {/* Top-level tab switcher */}
        <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
          {[['friendly', 'Friendly View'], ['raw', 'Raw Data']].map(([v, label]) => (
            <button
              key={v}
              onClick={() => setTab(v)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                tab === v ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* RAW DATA TAB */}
      {tab === 'raw' && (
        <RawDataView rawRels={rawRels} loading={loading} error={error} onRefresh={fetchData} />
      )}

      {/* FRIENDLY TAB */}
      {tab === 'friendly' && (
        <>
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            {/* Sub-view toggle */}
            <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
              {[['account', 'By Account'], ['person', 'By Person']].map(([v, label]) => (
                <button
                  key={v}
                  onClick={() => setViewMode(v)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    viewMode === v ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              onClick={fetchData}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-600 hover:border-slate-400 transition-colors"
            >
              🔄 Refresh
            </button>
          </div>

          {loading && (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}
            </div>
          )}
          {error && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-600">{error}</div>}

          {!loading && !error && data && viewMode === 'account' && (
            <div className="space-y-3">
              {Object.keys(ACCOUNT_LABELS).map((accountId, i) => (
                <AccountCard
                  key={accountId}
                  accountId={accountId}
                  data={data[accountId] || { owners: [], holders: [], delegates: [], attorneys: [], blocked: [], recent_changes: [] }}
                  defaultExpanded={i === 0}
                />
              ))}
            </div>
          )}

          {!loading && !error && data && viewMode === 'person' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {PERSONAS.map(p => (
                  <button
                    key={p}
                    onClick={() => setSelectedPersona(p)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      selectedPersona === p
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300'
                    }`}
                  >
                    👤 {PERSONA_LABELS[p] || p}
                  </button>
                ))}
              </div>
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="text-sm font-bold text-slate-800 mb-3">
                  👤 {PERSONA_LABELS[selectedPersona]}
                </div>
                <PersonView personaId={selectedPersona} personaData={personaData(selectedPersona)} />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
