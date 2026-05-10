import { useState } from 'react'

import { GATEWAY_URL } from '../../config.js'

const CRUD_OPS = [
  {
    op: 'create',
    scenario: 'grant_raj_view_talk',
    icon: '➕',
    label: 'CREATE',
    desc: 'Grant Raj View delegation',
    detail: 'Writes account:james_current#delegate_view@user:raj to SpiceDB.',
    color: '#059669',
    bg: '#ECFDF5',
    border: '#059669',
  },
  {
    op: 'read',
    scenario: 'lookup_access',
    icon: '👁',
    label: 'READ',
    desc: "Who has access to James's account?",
    detail: 'ReadRelationships query against account:james_current.',
    color: '#0ea5e9',
    bg: '#F0F9FF',
    border: '#0ea5e9',
  },
  {
    op: 'update',
    scenario: 'upgrade_raj',
    icon: '✏️',
    label: 'UPDATE',
    desc: "Renew Raj's View delegation",
    detail: 'Delete and re-write delegate_view for user:raj.',
    color: '#6366f1',
    bg: '#EEF2FF',
    border: '#6366f1',
  },
  {
    op: 'delete',
    scenario: 'revoke_raj',
    icon: '🗑',
    label: 'DELETE',
    desc: "Revoke Raj's access",
    detail: 'Delete all delegate relationships for user:raj on james_current.',
    color: '#ef4444',
    bg: '#FEF2F2',
    border: '#ef4444',
  },
]

const TRACK1_STEPS = [
  { label: 'Business Event', sub: '"James grants Raj\nView delegation"', x: 30 },
  { label: 'Entitlements Service', sub: 'Validates &\ntranslates to relations', x: 210 },
  { label: 'SpiceDB', sub: 'Stores relation\ntuple', x: 390 },
]

const TRACK2_STEPS = [
  { label: 'Legacy System', sub: '"Accounts DB has\nowner records"', x: 30 },
  { label: 'Ingestion Pipeline', sub: 'Events →\nrelationship translations', x: 210 },
  { label: 'SpiceDB', sub: 'Mirrors\nlegacy state', x: 390 },
]

function PipelineTrack({ title, subtitle, steps, active, color }) {
  return (
    <div className="mb-6">
      <div className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color }}>
        {title}
      </div>
      <div className="text-[11px] text-slate-400 mb-3">{subtitle}</div>
      <div className="relative flex items-center gap-0">
        {steps.map((step, i) => (
          <div key={i} className="flex items-center flex-1 min-w-0">
            {/* Node */}
            <div
              className="rounded-xl border-2 px-3 py-3 text-center flex-shrink-0 w-36 transition-all duration-300"
              style={{
                borderColor: active ? color : '#e2e8f0',
                background: active ? (color + '15') : '#f8fafc',
              }}
            >
              <div className="text-xs font-semibold text-slate-700 mb-1">{step.label}</div>
              <div className="text-[10px] text-slate-400 leading-tight whitespace-pre-line">{step.sub}</div>
            </div>

            {/* Arrow */}
            {i < steps.length - 1 && (
              <div className="flex-1 relative h-0.5 mx-2" style={{ background: active ? color : '#e2e8f0', transition: 'background 0.3s' }}>
                <div
                  className="absolute right-0 top-1/2 -translate-y-1/2 -translate-x-0 text-xs"
                  style={{ color: active ? color : '#cbd5e1' }}
                >▶</div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function DataLifecycleCard({ navigate }) {
  const [activeOp, setActiveOp]     = useState(null)  // op string
  const [results, setResults]       = useState({})    // { op: { steps, narrative } }
  const [loading, setLoading]       = useState(null)  // op string

  const runOp = async (crud) => {
    setActiveOp(crud.op)
    setLoading(crud.op)
    try {
      const res = await fetch(`${GATEWAY_URL}/api/lifecycle/demo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: crud.op, scenario: crud.scenario }),
      })
      const data = await res.json()
      setResults(prev => ({ ...prev, [crud.op]: data }))
    } catch (e) {
      setResults(prev => ({ ...prev, [crud.op]: { error: 'Failed to connect to gateway.' } }))
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-xl font-bold text-indigo-700 mb-1">Data Lifecycle</h2>
      <p className="text-slate-500 text-sm mb-6">
        How permissions get into SpiceDB — two paths, and four lifecycle operations you can run live.
      </p>

      {/* Pipeline tracks */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-6">
        <PipelineTrack
          title="Track 1: New Capabilities (Direct Path)"
          subtitle="For new features (delegation, PoA) — direct writes, no legacy"
          steps={TRACK1_STEPS}
          active={activeOp === 'create' || activeOp === 'update' || activeOp === 'delete'}
          color="#6366f1"
        />
        <div className="border-t border-slate-100 my-4" />
        <PipelineTrack
          title="Track 2: Migration (Sync Path)"
          subtitle="For existing permissions — sync, verify, then cut over"
          steps={TRACK2_STEPS}
          active={activeOp === 'read'}
          color="#f59e0b"
        />

        {/* Reconciliation box */}
        <div className="mt-4 flex items-center gap-4">
          <div className="w-4 h-4 flex-shrink-0" />
          <div className="border-t-2 border-dashed border-slate-300 flex-1" />
          <div className="rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-3 text-center w-44">
            <div className="text-xs font-bold text-amber-700 mb-1">Reconciliation</div>
            <div className="text-[10px] text-amber-600 leading-tight">
              "Do SpiceDB and legacy agree? Flags disagreements."
            </div>
          </div>
          <div className="border-t-2 border-dashed border-slate-300 flex-1" />
        </div>
      </div>

      {/* CRUD strip */}
      <div className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">
        Lifecycle Operations — Run Live
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {CRUD_OPS.map(crud => {
          const res = results[crud.op]
          const isLoading = loading === crud.op
          return (
            <div
              key={crud.op}
              className="rounded-xl border-2 bg-white p-4 flex flex-col gap-2 transition-all duration-200"
              style={{ borderColor: activeOp === crud.op ? crud.border : '#e2e8f0' }}
            >
              <div className="text-xl">{crud.icon}</div>
              <div className="text-xs font-bold" style={{ color: crud.color }}>{crud.label}</div>
              <div className="text-sm text-slate-700 font-medium leading-tight">{crud.desc}</div>
              <div className="text-[11px] text-slate-400 leading-tight flex-1">{crud.detail}</div>
              <button
                onClick={() => runOp(crud)}
                disabled={isLoading}
                className="mt-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-40"
                style={{ background: crud.bg, color: crud.color, border: `1px solid ${crud.border}` }}
              >
                {isLoading ? '⏳ Running…' : '▶ Run'}
              </button>
            </div>
          )
        })}
      </div>

      {/* Result panel */}
      {activeOp && results[activeOp] && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">Result</div>

          {results[activeOp].error ? (
            <p className="text-sm text-red-600">{results[activeOp].error}</p>
          ) : (
            <>
              <p className="text-sm font-medium text-slate-700 mb-4">{results[activeOp].narrative}</p>
              <div className="space-y-2">
                {(results[activeOp].steps || []).map((s, i) => (
                  <div key={i} className="flex items-start gap-3 text-xs">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold flex-shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <div>
                      <span className="font-semibold text-slate-700">{s.action}</span>
                      <code className="ml-2 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px]">{s.detail}</code>
                      <span className={`ml-2 font-medium ${s.result === 'success' ? 'text-emerald-600' : 'text-slate-500'}`}>
                        → {s.result}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <div className="mt-4">
        <button
          onClick={() => navigate('/studio')}
          className="px-4 py-2 border border-indigo-200 text-indigo-600 rounded-xl text-sm font-medium hover:bg-indigo-50 transition-colors"
        >
          See full delegation walkthrough in Scenario Studio →
        </button>
      </div>
    </div>
  )
}
