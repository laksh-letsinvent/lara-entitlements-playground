const ACCENT = {
  atlas:     '#4F46E5',
  studio:    '#059669',
  simulator: '#D97706',
}

const NAV_LINKS = [
  { id: 'atlas',     label: 'Atlas' },
  { id: 'studio',    label: 'Studio' },
  { id: 'simulator', label: 'Simulator' },
]

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  )
}

export default function Navbar({ route, navigate, dark, toggleDark }) {
  const bg     = dark ? '#0F172A' : '#ffffff'
  const border = dark ? '#1e293b' : '#e2e8f0'
  const brand  = dark ? '#f1f5f9' : '#1e293b'
  const muted  = dark ? '#94a3b8' : '#64748b'

  return (
    <header
      className="flex-shrink-0 h-11 flex items-center px-6 gap-6 z-50"
      style={{ background: bg, borderBottom: `1px solid ${border}` }}
    >
      {/* Brand */}
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-2 text-sm font-semibold transition-colors"
        style={{ color: brand }}
      >
        <svg className="w-4 h-4" style={{ color: '#6366f1' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
        Entitlements Playground
      </button>

      <div className="flex-1" />

      {/* Nav links */}
      <nav className="flex items-center gap-1">
        {NAV_LINKS.map(link => {
          const active = route === link.id
          const color  = ACCENT[link.id]
          return (
            <button
              key={link.id}
              onClick={() => navigate(`/${link.id}`)}
              className="px-3 py-1.5 rounded-md text-sm font-medium transition-all"
              style={
                active
                  ? { color, background: `${color}15`, fontWeight: 600 }
                  : { color: muted }
              }
              onMouseEnter={e => { if (!active) e.currentTarget.style.color = color }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.color = muted }}
            >
              {link.label}
            </button>
          )
        })}
      </nav>

      {/* Theme toggle */}
      <button
        onClick={toggleDark}
        className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
        style={{
          background: dark ? '#1e293b' : '#f1f5f9',
          color: dark ? '#94a3b8' : '#64748b',
          border: `1px solid ${border}`,
        }}
        title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {dark ? <SunIcon /> : <MoonIcon />}
      </button>
    </header>
  )
}
