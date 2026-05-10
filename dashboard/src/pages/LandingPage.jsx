const CARDS = [
  {
    id: 'atlas',
    label: 'Platform Atlas',
    color: '#4F46E5',
    bg: '#EEF2FF',
    bgDark: '#1e1b4b',
    icon: (
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
      </svg>
    ),
    headline: 'Understand the platform',
    body: 'Seven interactive views covering why entitlements exist, architecture, ZED concepts, permissions, banking scenarios, decision flow, and data lifecycle.',
  },
  {
    id: 'studio',
    label: 'Scenario Studio',
    color: '#059669',
    bg: '#ECFDF5',
    bgDark: '#064e3b',
    icon: (
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    headline: 'Set up banking scenarios',
    body: 'Walk through eight pre-built scenarios step by step. Watch the relationship graph evolve and trace every decision in the audit trail.',
  },
  {
    id: 'simulator',
    label: 'Bank Simulator',
    color: '#D97706',
    bg: '#FFFBEB',
    bgDark: '#451a03',
    icon: (
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
      </svg>
    ),
    headline: 'Experience it as a user',
    body: 'Switch between personas — James, Sarah, Raj, Priya, Anita — and experience the bank from each person\'s perspective.',
  },
]

function MoonIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  )
}

function SunIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5"/>
      <line x1="12" y1="1" x2="12" y2="3"/>
      <line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/>
      <line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  )
}

export default function LandingPage({ navigate, dark, toggleDark }) {
  const bg       = dark ? '#0F172A' : '#f8fafc'
  const cardBg   = dark ? '#1e293b' : '#ffffff'
  const cardBdr  = dark ? '#334155' : '#e2e8f0'
  const heading  = dark ? '#f1f5f9' : '#0f172a'
  const subtext  = dark ? '#94a3b8' : '#64748b'
  const bodyText = dark ? '#cbd5e1' : '#64748b'

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-16" style={{ background: bg }}>

      {/* Top-right theme toggle */}
      <div className="fixed top-4 right-6">
        <button
          onClick={toggleDark}
          className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
          style={{
            background: dark ? '#1e293b' : '#f1f5f9',
            color: dark ? '#94a3b8' : '#64748b',
            border: `1px solid ${dark ? '#334155' : '#e2e8f0'}`,
          }}
          title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {dark ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>

      {/* Header */}
      <div className="text-center mb-12">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: heading }}>Entitlements Playground</h1>
        </div>
        <p className="text-base max-w-md mx-auto" style={{ color: subtext }}>
          A hands-on environment for exploring relationship-based authorization with SpiceDB.
        </p>
      </div>

      {/* Three cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-4xl">
        {CARDS.map(card => (
          <button
            key={card.id}
            onClick={() => navigate(`/${card.id}`)}
            className="group text-left rounded-2xl p-7 transition-all duration-200 focus:outline-none hover:-translate-y-0.5"
            style={{
              background: cardBg,
              border: `1px solid ${cardBdr}`,
              boxShadow: dark ? 'none' : '0 1px 3px rgba(0,0,0,0.06)',
            }}
          >
            {/* Icon */}
            <div
              className="inline-flex p-3 rounded-xl mb-5"
              style={{
                background: dark ? card.bgDark : card.bg,
                color: card.color,
              }}
            >
              {card.icon}
            </div>

            {/* Label */}
            <div className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: card.color }}>
              {card.label}
            </div>

            {/* Headline */}
            <h2 className="text-lg font-semibold mb-2 transition-colors" style={{ color: heading }}>
              {card.headline}
            </h2>

            {/* Body */}
            <p className="text-sm leading-relaxed" style={{ color: bodyText }}>
              {card.body}
            </p>

            {/* Arrow */}
            <div
              className="mt-5 flex items-center gap-1 text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ color: card.color }}
            >
              Open
              <svg className="w-4 h-4 translate-x-0 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </button>
        ))}
      </div>

      {/* Footer note */}
      <div className="mt-12 flex items-center gap-2 text-xs" style={{ color: subtext }}>
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        SpiceDB (Zanzibar) running on port 50051
      </div>
    </div>
  )
}
