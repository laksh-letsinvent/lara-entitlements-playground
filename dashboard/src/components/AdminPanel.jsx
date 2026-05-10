import { useState, useEffect, useCallback } from 'react'
import ScenarioRunner from './ScenarioRunner.jsx'
import RelationshipGraph, { MaximiseOverlay } from './RelationshipGraph.jsx'
import AuditTimeline from './AuditTimeline.jsx'
import GatewayPanel from './GatewayPanel.jsx'
import LivePermissionsPanel from './LivePermissionsPanel.jsx'
import LiveDataPanel from './LiveDataPanel.jsx'
import LatencyPanel from './LatencyPanel.jsx'
import ErrorBoundary from './ErrorBoundary.jsx'
import { GATEWAY_URL } from '../config.js'

function MaximiseIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
    </svg>
  )
}

export default function AdminPanel({ dark }) {
  const [scenarios, setScenarios] = useState([])
  const [selectedScenario, setSelectedScenario] = useState(null)
  const [relationships, setRelationships] = useState([])
  const [loading, setLoading] = useState(false)
  const [gatewayOpen, setGatewayOpen] = useState(false)

  // Maximise state per panel
  const [maxPanel, setMaxPanel] = useState(null)  // 'runner' | 'graph' | 'audit' | 'gateway'
  const [bottomTab, setBottomTab] = useState('audit')  // 'audit' | 'permissions' | 'data' | 'latency'

  const fetchScenarios = useCallback(async () => {
    try {
      const res = await fetch(`${GATEWAY_URL}/api/scenarios`)
      const data = await res.json()
      setScenarios(data.scenarios || [])
      if (!selectedScenario && data.scenarios?.length > 0) {
        setSelectedScenario(data.scenarios[0].id)
      }
    } catch (e) {
      console.error('Failed to fetch scenarios', e)
    }
  }, [selectedScenario])

  const fetchRelationships = useCallback(async () => {
    try {
      const res = await fetch(`${GATEWAY_URL}/api/relationships`)
      const data = await res.json()
      setRelationships(data.relationships || [])
    } catch (e) {
      console.error('Failed to fetch relationships', e)
    }
  }, [])

  useEffect(() => {
    fetchScenarios()
    fetchRelationships()
  }, [])

  const handleStepExecuted = useCallback(() => {
    fetchRelationships()
    fetchScenarios()
  }, [fetchRelationships, fetchScenarios])

  const handleReset = async () => {
    if (!window.confirm('Reset all scenarios and clear SpiceDB relationships?')) return
    setLoading(true)
    try {
      await fetch(`${GATEWAY_URL}/api/scenarios/reset-all`, { method: 'POST' })
      await fetchScenarios()
      await fetchRelationships()
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  // Maximised overlays
  if (maxPanel === 'runner') {
    return (
      <MaximiseOverlay title="Scenario Runner" onClose={() => setMaxPanel(null)}>
        <div className="h-full flex overflow-hidden">
          <div className="w-52 flex-shrink-0 border-r border-border overflow-y-auto">
            <ScenarioList scenarios={scenarios} selected={selectedScenario} onSelect={setSelectedScenario} onReset={fetchScenarios} />
          </div>
          <div className="flex-1 overflow-hidden">
            {selectedScenario && (
              <ScenarioRunner
                scenarioId={selectedScenario}
                scenario={scenarios.find(s => s.id === selectedScenario)}
                onStepExecuted={handleStepExecuted}
              />
            )}
          </div>
        </div>
      </MaximiseOverlay>
    )
  }

  if (maxPanel === 'graph') {
    return (
      <MaximiseOverlay title="Relationship Graph" onClose={() => setMaxPanel(null)}>
        <RelationshipGraph relationships={relationships} dark={dark} />
      </MaximiseOverlay>
    )
  }

  if (maxPanel === 'audit') {
    return (
      <MaximiseOverlay title="Audit Timeline" onClose={() => setMaxPanel(null)}>
        <AuditTimeline />
      </MaximiseOverlay>
    )
  }

  if (maxPanel === 'permissions') {
    return (
      <MaximiseOverlay title="Live Permissions" onClose={() => setMaxPanel(null)}>
        <LivePermissionsPanel />
      </MaximiseOverlay>
    )
  }

  if (maxPanel === 'data') {
    return (
      <MaximiseOverlay title="Live Data" onClose={() => setMaxPanel(null)}>
        <LiveDataPanel />
      </MaximiseOverlay>
    )
  }

  if (maxPanel === 'latency') {
    return (
      <MaximiseOverlay title="Latency" onClose={() => setMaxPanel(null)}>
        <LatencyPanel />
      </MaximiseOverlay>
    )
  }

  if (maxPanel === 'gateway') {
    return (
      <MaximiseOverlay title="Gateway Control Panel" onClose={() => setMaxPanel(null)}>
        <GatewayPanel visible={true} onToggle={() => setMaxPanel(null)} />
      </MaximiseOverlay>
    )
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">Scenario Studio</h1>
          <p className="text-sm text-text-muted mt-0.5">Step through banking scenarios and observe SpiceDB in real time</p>
        </div>
        <button onClick={handleReset} disabled={loading} className="btn btn-danger text-xs">
          {loading ? 'Resetting…' : 'Reset All'}
        </button>
      </div>

      {/* Top half: Scenario runner + Graph */}
      <div className="flex-1 flex overflow-hidden min-h-0" style={{ maxHeight: '58%' }}>

        {/* Scenario list */}
        <div className="w-52 flex-shrink-0 border-r border-border overflow-y-auto">
          <ScenarioList scenarios={scenarios} selected={selectedScenario} onSelect={setSelectedScenario} onReset={fetchScenarios} />
        </div>

        {/* Step runner */}
        <div className="flex-1 overflow-hidden border-r border-border relative">
          <button
            onClick={() => setMaxPanel('runner')}
            className="absolute top-2 right-2 z-10 text-text-muted hover:text-text-primary transition-colors"
            title="Maximise"
          >
            <MaximiseIcon />
          </button>
          {selectedScenario && (
            <ScenarioRunner
              scenarioId={selectedScenario}
              scenario={scenarios.find(s => s.id === selectedScenario)}
              onStepExecuted={handleStepExecuted}
            />
          )}
        </div>

        {/* Relationship graph */}
        <div className="w-80 flex-shrink-0 overflow-hidden relative">
          <RelationshipGraph relationships={relationships} dark={dark} />
        </div>
      </div>

      {/* Bottom panel with tabs */}
      <div className="flex-shrink-0 border-t border-border flex flex-col" style={{ height: '33%' }}>
        {/* Tab bar */}
        <div className="flex-shrink-0 flex items-center border-b border-border">
          {[
            { id: 'audit', label: 'Audit Log' },
            { id: 'permissions', label: 'Live Permissions' },
            { id: 'data', label: 'Live Data' },
            { id: 'latency', label: 'Latency' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setBottomTab(tab.id)}
              className={`px-4 py-2 text-xs font-medium transition-colors border-b-2 ${
                bottomTab === tab.id
                  ? 'text-accent border-accent'
                  : 'text-text-muted border-transparent hover:text-text-secondary'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <button
            onClick={() => setMaxPanel(bottomTab)}
            className="ml-auto mr-3 text-text-muted hover:text-text-primary transition-colors"
            title="Maximise"
          >
            <MaximiseIcon />
          </button>
        </div>
        {/* Tab content */}
        <div className="flex-1 overflow-hidden">
          {bottomTab === 'audit' && <ErrorBoundary><AuditTimeline /></ErrorBoundary>}
          {bottomTab === 'permissions' && <ErrorBoundary><LivePermissionsPanel /></ErrorBoundary>}
          {bottomTab === 'data' && <ErrorBoundary><LiveDataPanel /></ErrorBoundary>}
          {bottomTab === 'latency' && <ErrorBoundary><LatencyPanel /></ErrorBoundary>}
        </div>
      </div>

      {/* Gateway Control Panel — collapsible */}
      <div className="flex-shrink-0 border-t border-border">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setGatewayOpen(o => !o)}
            className="flex-1 flex items-center justify-between px-4 py-2 hover:bg-surface-3 transition-colors text-left"
          >
            <span className="section-label flex items-center gap-2">
              ⚙️ Gateway Control Panel
              <span className="text-text-muted font-normal normal-case tracking-normal">
                — Toggle permission routing modes
              </span>
            </span>
            <span className="text-text-muted text-xs">{gatewayOpen ? '▲' : '▼'}</span>
          </button>
          {gatewayOpen && (
            <button
              onClick={() => setMaxPanel('gateway')}
              className="px-3 py-2 text-text-muted hover:text-text-primary transition-colors"
              title="Maximise"
            >
              <MaximiseIcon />
            </button>
          )}
        </div>
        <GatewayPanel visible={gatewayOpen} onToggle={() => setGatewayOpen(false)} />
      </div>
    </div>
  )
}

function ScenarioList({ scenarios, selected, onSelect, onReset }) {
  const handleReset = async (e, scenarioId) => {
    e.stopPropagation()
    try {
      await fetch(`${GATEWAY_URL}/api/scenarios/${scenarioId}/reset`, { method: 'POST' })
      onReset?.()
    } catch {}
  }

  return (
    <div className="p-3">
      <div className="section-label mb-2">Scenarios</div>
      <div className="space-y-1">
        {scenarios.map(s => (
          <div key={s.id} className="group relative">
            <button
              onClick={() => onSelect(s.id)}
              className={`w-full text-left px-3 py-2 rounded-md text-xs transition-colors ${
                selected === s.id
                  ? 'bg-accent/10 text-accent border border-accent/20'
                  : 'hover:bg-surface-3 text-text-secondary'
              }`}
            >
              <div className="font-medium text-xs mb-0.5 pr-5">
                <span className="text-text-muted mr-1">#{s.id}</span>
                {s.title.split('—')[0].trim()}
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <div className="flex-1 h-1 bg-surface-3 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-accent/50 rounded-full transition-all"
                    style={{ width: `${s.total_steps > 0 ? (s.current_step / s.total_steps) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-text-muted text-xs">{s.current_step}/{s.total_steps}</span>
              </div>
            </button>
            <button
              onClick={(e) => handleReset(e, s.id)}
              title="Reset this scenario"
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-text-muted hover:text-text-primary transition-all text-xs leading-none"
            >
              ↺
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
