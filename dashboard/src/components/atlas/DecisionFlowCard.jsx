import { useState, useEffect, useRef } from 'react'

const SCENARIOS = [
  {
    id: 1,
    title: 'View delegate requests a transaction → DENY',
    outcome: 'DENY',
    columns: ['subject', 'service', 'gateway', 'spicedb', 'audit'],
    columnLabels: { subject: 'Subject', service: 'Service', gateway: 'Gateway', spicedb: 'SpiceDB', audit: 'Audit Log' },
    columnIcons:  { subject: '👤', service: '📱', gateway: '🛡', spicedb: '🗄', audit: '📋' },
    steps: [
      { from: 'subject', to: 'service',  label: 'Request action',               narrative: "A View delegate requests a payment action — an operation that requires writer_base membership." },
      { from: 'service',  to: 'gateway', label: 'CheckPermission: can_transact', narrative: "The service asks the Gateway: 'Can this subject perform can_transact on this account?'" },
      { from: 'gateway', to: 'spicedb',  label: 'Evaluate relationships',        narrative: "SpiceDB checks the subject's relation: delegate_view is in 'viewer' but NOT in 'writer_base'. can_transact = writer_base - is_blocked." },
      { from: 'spicedb', to: 'gateway',  label: 'DENY',                          narrative: "SpiceDB returns DENY. View delegates cannot transact — only holder, attorney, and ops_agent are in writer_base." },
      { from: 'gateway', to: 'audit',    label: 'Log check',                     narrative: "The denial is logged: subject, resource, permission, result, timestamp, routing mode." },
      { from: 'gateway', to: 'service',  label: 'DENY + reason',                 narrative: "The Gateway returns DENY with an explanation to the calling service." },
      { from: 'service',  to: 'subject', label: 'Permission denied',             narrative: "The subject sees: 'You don't have permission for this action. View access covers viewing and contacting the bank only.'" },
    ],
  },
  {
    id: 2,
    title: 'Account holder makes a payment → ALLOW',
    outcome: 'ALLOW',
    columns: ['subject', 'service', 'gateway', 'spicedb', 'audit'],
    columnLabels: { subject: 'Subject', service: 'Service', gateway: 'Gateway', spicedb: 'SpiceDB', audit: 'Audit Log' },
    columnIcons:  { subject: '👤', service: '📱', gateway: '🛡', spicedb: '🗄', audit: '📋' },
    steps: [
      { from: 'subject', to: 'service',  label: 'Request action',               narrative: "An account holder requests a payment." },
      { from: 'service',  to: 'gateway', label: 'CheckPermission: can_transact', narrative: "The service asks: 'Can this subject perform can_transact on this account?'" },
      { from: 'gateway', to: 'spicedb',  label: 'Evaluate relationships',        narrative: "SpiceDB checks: subject is holder → holder is in writer_base → account is not blocked. can_transact is granted." },
      { from: 'spicedb', to: 'gateway',  label: 'ALLOW',                         narrative: "SpiceDB returns ALLOW. The subject has the holder relation and the account has no blocking flags." },
      { from: 'gateway', to: 'audit',    label: 'Log check',                     narrative: "The approval is logged in the audit trail." },
      { from: 'gateway', to: 'service',  label: 'ALLOW',                         narrative: "The Gateway returns ALLOW to the service." },
      { from: 'service',  to: 'subject', label: 'Action successful ✅',          narrative: "The payment goes through. The subject sees a success confirmation." },
    ],
  },
  {
    id: 3,
    title: 'PoA attorney acts within scope → ALLOW (conditional)',
    outcome: 'ALLOW (conditional)',
    columns: ['subject', 'service', 'gateway', 'spicedb', 'audit'],
    columnLabels: { subject: 'Attorney', service: 'Service', gateway: 'Gateway', spicedb: 'SpiceDB', audit: 'Audit Log' },
    columnIcons:  { subject: '⚖️', service: '📱', gateway: '🛡', spicedb: '🗄', audit: '📋' },
    steps: [
      { from: 'subject', to: 'service',  label: 'Request action (with PoA)',          narrative: "An attorney acts on behalf of the account owner. The service includes the action context with the permission check." },
      { from: 'service',  to: 'gateway', label: 'CheckPermission + caveat context',   narrative: "The service asks: 'Can this attorney perform can_transact?' — passing context: {action: 'transact', allowed_actions: ['view', 'transact', ...]}." },
      { from: 'gateway', to: 'spicedb',  label: 'Evaluate + caveat check',            narrative: "SpiceDB checks: subject has attorney relation → evaluates poa_scope caveat: is 'transact' in allowed_actions? Yes — caveat is satisfied." },
      { from: 'spicedb', to: 'gateway',  label: 'ALLOW',                              narrative: "SpiceDB returns ALLOW. The relation exists AND the caveat condition is true at runtime." },
      { from: 'gateway', to: 'audit',    label: 'Log (caveat detail)',                narrative: "Logged with caveat evaluation: poa_scope satisfied. Audit trail shows the PoA scope used." },
      { from: 'gateway', to: 'service',  label: 'ALLOW',                              narrative: "The Gateway returns ALLOW." },
      { from: 'service',  to: 'subject', label: 'Action successful ✅',               narrative: "The attorney's action succeeds within their PoA scope." },
    ],
  },
  {
    id: 4,
    title: 'Action on frozen account → DENY (state block)',
    outcome: 'DENY (state block)',
    columns: ['subject', 'service', 'gateway', 'spicedb', 'audit'],
    columnLabels: { subject: 'Subject', service: 'Service', gateway: 'Gateway', spicedb: 'SpiceDB', audit: 'Audit Log' },
    columnIcons:  { subject: '👤', service: '📱', gateway: '🛡', spicedb: '🗄', audit: '📋' },
    steps: [
      { from: 'subject', to: 'service',  label: 'Request action',               narrative: "The account holder requests a payment. The account has been frozen (blocked@flag:frozen written)." },
      { from: 'service',  to: 'gateway', label: 'CheckPermission: can_transact', narrative: "The service asks: 'Can this subject perform can_transact?'" },
      { from: 'gateway', to: 'spicedb',  label: 'Evaluate relationships',        narrative: "SpiceDB checks: subject is holder → in writer_base → BUT account has blocked@flag:frozen → is_blocked = true. can_transact = writer_base - is_blocked → DENY." },
      { from: 'spicedb', to: 'gateway',  label: 'DENY',                          narrative: "SpiceDB returns DENY. State blocks override ALL individual permissions — even the account owner is denied." },
      { from: 'gateway', to: 'audit',    label: 'Log (state block)',             narrative: "Logged with reason: state block active. One flag write blocked the entire account for everyone." },
      { from: 'gateway', to: 'service',  label: 'DENY + reason',                 narrative: "The Gateway returns DENY." },
      { from: 'service',  to: 'subject', label: 'Account frozen',                narrative: "The subject sees: 'This account is currently frozen. All transactions are suspended.'" },
    ],
  },
  {
    id: 5,
    title: 'Shadow mode: new vs legacy system disagreement',
    outcome: 'DISAGREEMENT',
    columns: ['subject', 'service', 'gateway', 'spicedb', 'legacy', 'audit'],
    columnLabels: { subject: 'Subject', service: 'Service', gateway: 'Gateway', spicedb: 'SpiceDB', legacy: 'Legacy', audit: 'Audit Log' },
    columnIcons:  { subject: '👤', service: '📱', gateway: '🛡', spicedb: '🗄', legacy: '🏚', audit: '📋' },
    steps: [
      { from: 'subject', to: 'service',  label: 'Request action',               narrative: "A subject whose access was revoked in SpiceDB tries to perform an action. Gateway is in SHADOW MODE for this permission." },
      { from: 'service',  to: 'gateway', label: 'CheckPermission',              narrative: "The service asks: 'Can this subject perform this action?' Gateway is running both systems in parallel." },
      { from: 'gateway', to: 'spicedb',  label: 'Check (parallel)',             narrative: "Gateway calls SpiceDB: access was revoked → DENY." },
      { from: 'gateway', to: 'legacy',   label: 'Check (parallel)',             narrative: "Gateway calls Legacy system: stale record still shows access → ALLOW." },
      { from: 'gateway', to: 'audit',    label: '⚠️ DISAGREEMENT',             narrative: "Gateway logs: SpiceDB says DENY, Legacy says ALLOW. DISAGREEMENT detected! Legacy has stale data that wasn't synced with the revocation." },
      { from: 'gateway', to: 'service',  label: 'ALLOW (Legacy wins)',          narrative: "In shadow mode, Legacy is authoritative. Gateway returns ALLOW — but flags the disagreement for the migration team to resolve." },
      { from: 'service',  to: 'subject', label: 'Action permitted',             narrative: "The action succeeds. But the disagreement is recorded — this is a migration blocker that must be resolved before cutover." },
    ],
  },
  {
    id: 6,
    title: 'LookupResources: which accounts can this subject see?',
    outcome: 'ALLOW',
    columns: ['subject', 'service', 'gateway', 'spicedb', 'audit'],
    columnLabels: { subject: 'Subject', service: 'Service', gateway: 'Gateway', spicedb: 'SpiceDB', audit: 'Audit Log' },
    columnIcons:  { subject: '👤', service: '📱', gateway: '🛡', spicedb: '🗄', audit: '📋' },
    steps: [
      { from: 'subject', to: 'service',  label: 'Open app',                     narrative: "A subject opens the app. The service needs to know which accounts to display — but doesn't want to check every account individually." },
      { from: 'service',  to: 'gateway', label: 'LookupResources: can_view',    narrative: "The service asks: 'Which accounts of type account can this subject view?' — a single query that returns all visible accounts." },
      { from: 'gateway', to: 'spicedb',  label: 'Reverse lookup',               narrative: "SpiceDB traverses relationships in reverse: find all accounts where this subject's relations grant can_view permission." },
      { from: 'spicedb', to: 'gateway',  label: '[account:A, account:B]',        narrative: "SpiceDB returns only the accounts the subject can access. No over-fetching, no client-side filtering needed." },
      { from: 'gateway', to: 'audit',    label: 'Log lookup',                   narrative: "Logged: LookupResources query returned N accounts for this subject." },
      { from: 'gateway', to: 'service',  label: 'Account list',                 narrative: "The Gateway returns the scoped account list to the service." },
      { from: 'service',  to: 'subject', label: 'Show accounts',                narrative: "The subject sees only their accessible accounts. Accounts they have no relationship to are invisible — not just hidden." },
    ],
  },
]

const OUTCOME_STYLE = {
  'ALLOW':              { bg: '#ecfdf5', border: '#059669', text: '#065f46', label: '✅ ALLOW' },
  'ALLOW (conditional)':{ bg: '#fffbeb', border: '#d97706', text: '#92400e', label: '🟡 ALLOW (conditional)' },
  'DENY':               { bg: '#fef2f2', border: '#ef4444', text: '#991b1b', label: '🔴 DENY' },
  'DENY (state block)': { bg: '#fef2f2', border: '#ef4444', text: '#991b1b', label: '🔴 DENY (state block)' },
  'DISAGREEMENT':       { bg: '#fefce8', border: '#eab308', text: '#78350f', label: '⚠️ DISAGREEMENT' },
}

// Determine pill colour based on label content and direction
function pillStyle(label, fromIdx, toIdx) {
  const lc = label.toLowerCase()
  if (lc.includes('disagreement') || lc.includes('⚠️')) return { bg: '#fef3c7', text: '#92400e', border: '#fbbf24' }
  if (lc.includes('deny'))  return { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5' }
  if (lc.includes('allow')) return { bg: '#d1fae5', text: '#065f46', border: '#6ee7b7' }
  if (toIdx < fromIdx) return { bg: '#f0fdf4', text: '#15803d', border: '#86efac' }  // response leftward
  return { bg: '#eff6ff', text: '#1d4ed8', border: '#93c5fd' }  // request rightward
}

const COL_W   = 110
const ROW_H   = 50
const HEAD_H  = 72
const PAD     = 16

function colX(cols, id) {
  return PAD + cols.indexOf(id) * COL_W + COL_W / 2
}

export default function DecisionFlowCard({ navigate }) {
  const [scenarioIdx, setScenarioIdx] = useState(0)
  const [step, setStep]               = useState(-1)
  const [playing, setPlaying]         = useState(false)
  const [mode, setMode]               = useState('manual')  // 'auto' | 'manual'
  const timerRef = useRef(null)

  const scenario = SCENARIOS[scenarioIdx]
  const cols     = scenario.columns
  const svgW     = PAD * 2 + cols.length * COL_W
  const svgH     = HEAD_H + scenario.steps.length * ROW_H + 20

  const reset = () => {
    clearInterval(timerRef.current)
    setStep(-1)
    setPlaying(false)
  }

  const play = () => {
    if (playing) return
    setPlaying(true)
    let s = step < 0 ? -1 : step
    timerRef.current = setInterval(() => {
      s++
      setStep(s)
      if (s >= scenario.steps.length - 1) {
        clearInterval(timerRef.current)
        setPlaying(false)
      }
    }, 2000)
  }

  const stepForward = () => {
    if (step < scenario.steps.length - 1) setStep(s => s + 1)
  }
  const stepBack = () => {
    if (step >= 0) setStep(s => s - 1)
  }

  useEffect(() => { reset() }, [scenarioIdx])
  useEffect(() => {
    if (mode === 'auto' && step === -1) play()
  }, [mode])
  useEffect(() => () => clearInterval(timerRef.current), [])

  const activeStep   = step >= 0 ? scenario.steps[step] : null
  const outcomeStyle = OUTCOME_STYLE[scenario.outcome] || OUTCOME_STYLE['ALLOW']
  const total        = scenario.steps.length

  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-xl font-bold text-indigo-700 mb-1">Decision Flow</h2>
      <p className="text-slate-500 text-sm mb-5">
        Follow a permission check as it travels through every layer of the system.
      </p>

      {/* Controls row */}
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        {/* Scenario picker */}
        <select
          value={scenarioIdx}
          onChange={e => { setScenarioIdx(Number(e.target.value)); }}
          className="flex-1 min-w-[220px] border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
        >
          {SCENARIOS.map((s, i) => (
            <option key={s.id} value={i}>{s.title}</option>
          ))}
        </select>

        {/* Mode toggle */}
        <div className="flex gap-0.5 bg-slate-100 rounded-lg p-0.5 flex-shrink-0">
          {['manual', 'auto'].map(m => (
            <button
              key={m}
              onClick={() => { setMode(m); reset(); }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                mode === m ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {m === 'auto' ? '▶ Auto' : '⇥ Manual'}
            </button>
          ))}
        </div>

        {/* Playback controls */}
        {mode === 'manual' ? (
          <div className="flex gap-1 flex-shrink-0">
            <button onClick={stepBack} disabled={step < 0}
              className="px-2.5 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm hover:border-indigo-300 disabled:opacity-30 transition-colors">
              ←
            </button>
            <button onClick={stepForward} disabled={step >= total - 1}
              className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-40 transition-colors">
              → Step
            </button>
            <button onClick={reset} className="px-2.5 py-2 border border-slate-200 text-slate-500 rounded-lg text-sm hover:border-slate-400 transition-colors">
              ⟲
            </button>
          </div>
        ) : (
          <div className="flex gap-1 flex-shrink-0">
            <button onClick={play} disabled={playing || step >= total - 1}
              className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-40 transition-colors">
              {playing ? '⏸ Playing…' : '▶ Play'}
            </button>
            <button onClick={reset} className="px-2.5 py-2 border border-slate-200 text-slate-500 rounded-lg text-sm hover:border-slate-400 transition-colors">
              ⟲
            </button>
          </div>
        )}

        {/* Outcome */}
        <div
          className="px-3 py-1.5 rounded-lg text-xs font-bold border flex-shrink-0"
          style={{ background: outcomeStyle.bg, borderColor: outcomeStyle.border, color: outcomeStyle.text }}
        >
          {outcomeStyle.label}
        </div>
      </div>

      {/* Step counter + progress dots */}
      {step >= 0 && (
        <div className="flex items-center gap-3 mb-4">
          <span className="text-xs font-semibold text-indigo-600">Step {step + 1} of {total}</span>
          <div className="flex gap-1.5">
            {scenario.steps.map((_, i) => (
              <button
                key={i}
                onClick={() => setStep(i)}
                className="transition-all duration-200"
              >
                <div className={`rounded-full transition-all duration-200 ${
                  i < step  ? 'w-2 h-2 bg-indigo-400'
                  : i === step ? 'w-3 h-3 bg-indigo-600 ring-2 ring-indigo-200'
                  : 'w-2 h-2 bg-slate-200'
                }`} />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-5 items-start">
        {/* SVG sequence diagram */}
        <div className="flex-1 min-w-0 overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            width={svgW}
            height={svgH}
            className="rounded-xl border border-slate-200 bg-white shadow-sm"
          >
            {/* Actor headers */}
            {cols.map((col, i) => {
              const cx       = colX(cols, col)
              const isActive = activeStep && (activeStep.from === col || activeStep.to === col)
              const icon     = scenario.columnIcons?.[col] || '◆'
              return (
                <g key={col}>
                  <rect x={cx - 42} y={8} width="84" height="52" rx="10"
                    fill={isActive ? '#EEF2FF' : '#f8fafc'}
                    stroke={isActive ? '#6366f1' : '#e2e8f0'}
                    strokeWidth={isActive ? 2 : 1}
                    style={{ transition: 'all 0.2s' }}
                  />
                  <text x={cx} y={30} textAnchor="middle" fontSize="16">{icon}</text>
                  <text x={cx} y={50} textAnchor="middle" fontSize="8.5" fontWeight="600"
                    fill={isActive ? '#4338ca' : '#64748b'}>
                    {scenario.columnLabels[col].length > 12
                      ? scenario.columnLabels[col].slice(0, 12) + '…'
                      : scenario.columnLabels[col]}
                  </text>
                  {/* Lifeline */}
                  <line
                    x1={cx} y1={62} x2={cx} y2={svgH - 8}
                    stroke={isActive ? '#c7d2fe' : '#f1f5f9'}
                    strokeWidth={isActive ? 2 : 1}
                    strokeDasharray="4,4"
                    style={{ transition: 'all 0.2s' }}
                  />
                </g>
              )
            })}

            {/* Message rows */}
            {scenario.steps.map((s, i) => {
              if (i > step) return null  // hide future steps
              const fromX  = colX(cols, s.from)
              const toX    = colX(cols, s.to)
              const y      = HEAD_H + i * ROW_H + ROW_H / 2
              const going  = toX >= fromX
              const mid    = (fromX + toX) / 2
              const pill   = pillStyle(s.label, cols.indexOf(s.from), cols.indexOf(s.to))
              const isCurr = i === step

              // Shorten label for display
              const displayLabel = s.label.length > 24 ? s.label.slice(0, 24) + '…' : s.label

              return (
                <g key={i} opacity={isCurr ? 1 : 0.45} style={{ transition: 'opacity 0.3s' }}>
                  {/* Arrowhead */}
                  <defs>
                    <marker id={`a${i}`} markerWidth="7" markerHeight="5" refX={going ? 7 : 0} refY="2.5"
                      orient={going ? 'auto' : 'auto-start-reverse'}>
                      <polygon points="0 0, 7 2.5, 0 5" fill={pill.border} />
                    </marker>
                  </defs>

                  {/* Line */}
                  <line
                    x1={fromX + (going ? 8 : -8)} y1={y}
                    x2={toX   - (going ? 8 : -8)} y2={y}
                    stroke={pill.border} strokeWidth={isCurr ? 2 : 1.5}
                    markerEnd={going ? `url(#a${i})` : undefined}
                    markerStart={!going ? `url(#a${i})` : undefined}
                  />

                  {/* Pill label */}
                  <rect
                    x={mid - 52} y={y - 11}
                    width="104" height="18" rx="9"
                    fill={pill.bg} stroke={pill.border} strokeWidth="1"
                  />
                  <text x={mid} y={y + 1.5} textAnchor="middle"
                    fontSize="8" fontWeight={isCurr ? '700' : '500'}
                    fill={pill.text}>
                    {displayLabel}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        {/* Right panel */}
        <div className="w-64 flex-shrink-0 space-y-3">
          {/* Active narrative */}
          <div
            className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 min-h-28 transition-all"
            style={activeStep ? { borderLeft: '4px solid #6366f1' } : {}}
          >
            {activeStep ? (
              <>
                <div className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest mb-2">
                  Step {step + 1} — {activeStep.from} → {activeStep.to}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{activeStep.narrative}</p>
              </>
            ) : (
              <p className="text-sm text-slate-400">
                {mode === 'auto' ? 'Press Play to start.' : 'Press → Step to begin.'}
              </p>
            )}
          </div>

          {/* Steps overview */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">All steps</div>
            <ol className="space-y-1.5">
              {scenario.steps.map((s, i) => {
                const pill = pillStyle(s.label, cols.indexOf(s.from), cols.indexOf(s.to))
                return (
                  <li
                    key={i}
                    className="flex items-start gap-2 cursor-pointer group"
                    onClick={() => setStep(i)}
                  >
                    <span className={`w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center text-[9px] font-bold mt-0.5 transition-colors ${
                      i < step  ? 'bg-indigo-600 text-white'
                      : i === step ? 'bg-indigo-100 text-indigo-700 ring-2 ring-indigo-300'
                      : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'
                    }`}>
                      {i < step ? '✓' : i + 1}
                    </span>
                    <span
                      className="text-[11px] leading-snug transition-colors"
                      style={{ color: i <= step ? '#334155' : '#94a3b8' }}
                    >
                      {s.label}
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>

          <button
            onClick={() => navigate('/simulator')}
            className="w-full px-3 py-2 border border-indigo-200 text-indigo-600 rounded-xl text-sm font-medium hover:bg-indigo-50 transition-colors"
          >
            Try it live in Simulator →
          </button>
        </div>
      </div>
    </div>
  )
}
