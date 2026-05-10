import { useState, useEffect } from 'react'
import Navbar from './components/Navbar.jsx'
import LandingPage from './pages/LandingPage.jsx'
import AtlasPage from './pages/AtlasPage.jsx'
import StudioPage from './pages/StudioPage.jsx'
import SimulatorPage from './pages/SimulatorPage.jsx'

function getRoute() {
  const hash = window.location.hash.replace('#', '') || '/'
  if (hash.startsWith('/atlas')) return 'atlas'
  if (hash.startsWith('/studio')) return 'studio'
  if (hash.startsWith('/simulator')) return 'simulator'
  return 'home'
}

export default function App() {
  const [route, setRoute] = useState(getRoute())
  const [dark, setDark]   = useState(() => localStorage.getItem('dark') === 'true')

  useEffect(() => {
    const handler = () => setRoute(getRoute())
    window.addEventListener('hashchange', handler)
    return () => window.removeEventListener('hashchange', handler)
  }, [])

  const navigate = (path) => {
    window.location.hash = path
  }

  const toggleDark = () => setDark(d => { localStorage.setItem('dark', String(!d)); return !d })

  if (route === 'home') {
    return (
      <div className={dark ? 'dark' : ''}>
        <LandingPage navigate={navigate} dark={dark} toggleDark={toggleDark} />
      </div>
    )
  }

  const needsFullHeight = route === 'studio' || route === 'simulator'

  return (
    <div
      className={`flex flex-col ${dark ? 'dark bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-900'}`}
      style={{ height: '100vh' }}
    >
      <Navbar route={route} navigate={navigate} dark={dark} toggleDark={toggleDark} />
      <main
        className={`flex-1 overflow-auto ${dark ? 'bg-slate-900' : 'bg-slate-50'}`}
        style={needsFullHeight ? { overflow: 'hidden', display: 'flex', flexDirection: 'column' } : {}}
      >
        {route === 'atlas'     && <AtlasPage navigate={navigate} dark={dark} />}
        {route === 'studio'    && <StudioPage dark={dark} />}
        {route === 'simulator' && <SimulatorPage dark={dark} />}
      </main>
    </div>
  )
}
