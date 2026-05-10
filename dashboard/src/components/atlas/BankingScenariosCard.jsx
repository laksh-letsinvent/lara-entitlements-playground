import { useState } from 'react'

const SCENARIOS = [
  {
    id: 'A',
    title: 'Raj helps James while he\'s travelling',
    icon: '✈️',
    color: '#059669',
    bg: '#ECFDF5',
    today: {
      heading: 'Today — Manual, slow, risky',
      body: 'James is abroad for 3 months. He needs someone to monitor his account and talk to the bank if issues arise. There\'s no way to grant this digitally — James must call the bank, fill in paper forms, and wait.',
    },
    tomorrow: {
      heading: 'With Entitlements — Instant, scoped, self-expiring',
      body: 'James opens his app, grants Raj "View" delegation with a 3-month expiry. Raj can immediately see James\'s balance and contact the bank on James\'s behalf. After 3 months, the delegation expires automatically via the delegation_window caveat. No manual revocation needed.',
    },
    concepts: ['Relations', 'delegation_window caveat', 'Automatic expiry'],
  },
  {
    id: 'B',
    title: 'Priya manages her mother Anita\'s finances',
    icon: '⚖️',
    color: '#b45309',
    bg: '#FEF3C7',
    today: {
      heading: 'Today — Paper-based, fragmented',
      body: 'Anita is losing capacity. Priya has a Lasting Power of Attorney registered with the Office of the Public Guardian. To use it at the bank, Priya must visit a branch with paper documents. Each service (payments, cards, profile) must be updated separately. Months of back-and-forth.',
    },
    tomorrow: {
      heading: 'With Entitlements — One write, scoped by LPA instrument',
      body: 'Once the PoA is verified, a single relationship is written with the poa_scope caveat. Priya can immediately make payments, set up payees, and manage Anita\'s profile — but only within her LPA scope. She cannot close the account or do anything outside her scope. Every action is audit-logged.',
    },
    concepts: ['attorney relation', 'poa_scope caveat', 'Scope-limited permissions'],
  },
  {
    id: 'C',
    title: 'James passes away',
    icon: '🕊️',
    color: '#7C3AED',
    bg: '#F5F3FF',
    today: {
      heading: 'Today — Manual coordination across services',
      body: 'James\'s joint account with Sarah and his sole account both need attention. The bereavement team manually contacts multiple systems. There\'s confusion about what Sarah can still do. Executor access takes weeks to set up across services.',
    },
    tomorrow: {
      heading: 'With Entitlements — State change propagates everywhere instantly',
      body: 'One state change — blocked@flag:bereavement — freezes both accounts instantly. All writes denied for everyone. Sarah can still view the joint account balance. After probate, James\'s holder relationship is removed (survivorship), the bereavement block is lifted, and Sarah becomes sole effective holder. Executor gets limited attorney access.',
    },
    concepts: ['State overrides', 'Exclusion pattern', 'Relationship lifecycle', 'Survivorship'],
  },
  {
    id: 'D',
    title: 'A fraud investigation',
    icon: '🔒',
    color: '#ef4444',
    bg: '#FEF2F2',
    today: {
      heading: 'Today — Race conditions, coordination gaps',
      body: 'Suspicious activity on James\'s account. The fraud team must coordinate across services to block everything. Some services block faster than others. There\'s a window where transactions might still go through.',
    },
    tomorrow: {
      heading: 'With Entitlements — Atomic freeze, instant effect',
      body: 'One write — blocked@flag:frozen — immediately denies all write operations for everyone, including the account owner. can_view still works (James can see his balance). When the investigation clears, one delete unblocks everything. The entire freeze and unfreeze is audit-logged with timestamps.',
    },
    concepts: ['State overrides', 'Immediate effect', 'Audit trail'],
  },
]

export default function BankingScenariosCard() {
  const [open, setOpen] = useState('A')

  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-xl font-bold text-indigo-700 mb-1">Banking Scenarios</h2>
      <p className="text-slate-500 text-sm mb-6">Real-world stories showing how the entitlements platform changes each situation.</p>

      <div className="space-y-3">
        {SCENARIOS.map(s => {
          const isOpen = open === s.id
          return (
            <div
              key={s.id}
              className="rounded-2xl border overflow-hidden transition-all"
              style={{ borderColor: isOpen ? s.color + '60' : '#e2e8f0' }}
            >
              {/* Header */}
              <button
                onClick={() => setOpen(isOpen ? null : s.id)}
                className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-slate-50 transition-colors"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                  style={{ background: s.bg }}
                >
                  {s.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold uppercase tracking-widest mb-0.5" style={{ color: s.color }}>
                    Scenario {s.id}
                  </div>
                  <div className="text-sm font-semibold text-slate-800">{s.title}</div>
                </div>
                <svg
                  className={`w-4 h-4 text-slate-400 flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Content */}
              {isOpen && (
                <div className="border-t border-slate-100" style={{ background: s.bg + '40' }}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-0 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                    {/* Today */}
                    <div className="px-5 py-5">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-sm">⚠️</span>
                        <div className="text-xs font-bold text-red-600">{s.today.heading}</div>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">{s.today.body}</p>
                    </div>

                    {/* Tomorrow */}
                    <div className="px-5 py-5">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-sm">✅</span>
                        <div className="text-xs font-bold text-emerald-600">{s.tomorrow.heading}</div>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">{s.tomorrow.body}</p>
                    </div>
                  </div>

                  {/* Concepts */}
                  <div className="px-5 py-3 border-t border-slate-100 flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Concepts:</span>
                    {s.concepts.map(c => (
                      <span
                        key={c}
                        className="text-xs px-2 py-0.5 rounded-full font-medium"
                        style={{ background: s.bg, color: s.color, border: `1px solid ${s.color}30` }}
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
