import { useState, useCallback, useEffect } from 'react'
import { GATEWAY_URL } from '../config.js'

function PermBadge({ result, expected }) {
  const isAllow = result === 'ALLOW'
  const isConditional = result === 'CONDITIONAL'
  const matchesExpected = expected === undefined || (isAllow === expected)

  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-mono font-medium ${
      isConditional ? 'bg-warning/15 text-warning' :
      isAllow ? 'bg-success/15 text-success' :
      'bg-danger/15 text-danger'
    }`}>
      {isAllow ? '✓' : isConditional ? '?' : '✗'} {result}
      {expected !== undefined && !matchesExpected && (
        <span className="text-warning ml-1">⚠ unexpected</span>
      )}
    </span>
  )
}

function OperationCard({ op, index }) {
  const [expanded, setExpanded] = useState(false)

  if (op.type === 'info') {
    return (
      <div className="flex gap-2 p-2 rounded bg-surface-3/50 border border-border">
        <span className="text-info text-xs mt-0.5">ℹ</span>
        <p className="text-text-secondary text-xs">{op.message}</p>
      </div>
    )
  }

  if (op.type === 'set_routing') {
    return (
      <div className="flex gap-2 p-2 rounded bg-surface-3 border border-border">
        <span className="text-accent text-xs font-mono">⇄</span>
        <div className="text-xs">
          <span className="text-text-muted">routing: </span>
          <span className="font-mono text-text-primary">{op.permission}</span>
          <span className="text-text-muted"> → </span>
          <span className={`font-mono font-medium ${
            op.mode === 'shadow' ? 'text-warning' :
            op.mode === 'legacy' ? 'text-danger' : 'text-success'
          }`}>{op.mode}</span>
          {op.status && <span className="text-success ml-2">✓ {op.status}</span>}
          {op.error && <span className="text-danger ml-2">✗ {op.error}</span>}
        </div>
      </div>
    )
  }

  if (op.type === 'write' || op.type === 'delete') {
    const isWrite = op.type === 'write'
    return (
      <div className={`p-2 rounded border text-xs font-mono ${
        isWrite ? 'bg-success/5 border-success/20' : 'bg-danger/5 border-danger/20'
      }`}>
        <span className={isWrite ? 'text-success' : 'text-danger'}>
          {isWrite ? '+ WRITE' : '- DELETE'}
        </span>
        <span className="text-text-muted mx-1">→</span>
        <span className="text-text-primary">
          {op.resource}#{op.relation}@{op.subject}
        </span>
        {op.caveat && (
          <span className="text-warning ml-2">[caveat: {op.caveat}]</span>
        )}
        {op.status === 'error' && (
          <span className="text-danger ml-2">ERROR: {op.error}</span>
        )}
      </div>
    )
  }

  if (op.type === 'check') {
    return (
      <div className={`p-2 rounded border text-xs ${
        op.disagreement ? 'bg-warning/5 border-warning/20' : 'bg-surface-3 border-border'
      }`}>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-text-muted">CHECK</span>
          <span className="font-mono text-text-primary">{op.permission}</span>
          <span className="text-text-muted">on</span>
          <span className="font-mono text-text-primary">{op.resource}</span>
          <span className="text-text-muted">for</span>
          <span className="font-mono text-text-primary">{op.subject}</span>
          <PermBadge result={op.result} expected={op.expected} />
          {op.disagreement && (
            <span className="badge-amber text-xs">⚠ DISAGREEMENT</span>
          )}
        </div>

        {op.routing === 'shadow' && (
          <div className="mt-1.5 grid grid-cols-2 gap-1 text-xs">
            <div className="bg-surface-3 rounded px-2 py-1">
              <span className="text-text-muted">SpiceDB: </span>
              <PermBadge result={op.spicedb_result} />
            </div>
            <div className="bg-surface-3 rounded px-2 py-1">
              <span className="text-text-muted">Legacy: </span>
              <PermBadge result={op.legacy_result} />
            </div>
          </div>
        )}

        {op.note && (
          <div className="mt-1 text-text-muted text-xs italic">{op.note}</div>
        )}
      </div>
    )
  }

  if (op.type === 'lookup_resources') {
    return (
      <div className="p-2 rounded border border-border bg-surface-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono text-info">LOOKUP_RESOURCES</span>
          <span className="font-mono text-text-primary">{op.permission}</span>
          <span className="text-text-muted">for</span>
          <span className="font-mono text-text-primary">{op.subject}</span>
        </div>
        {op.resources && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {op.resources.length === 0 ? (
              <span className="text-text-muted">No resources found</span>
            ) : op.resources.map(r => (
              <span key={r} className="badge-blue font-mono">{r}</span>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (op.type === 'lookup_subjects') {
    return (
      <div className="p-2 rounded border border-border bg-surface-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono text-info">LOOKUP_SUBJECTS</span>
          <span className="font-mono text-text-primary">{op.permission}</span>
          <span className="text-text-muted">on</span>
          <span className="font-mono text-text-primary">{op.resource}</span>
        </div>
        {op.subjects && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {op.subjects.length === 0 ? (
              <span className="text-text-muted">No subjects found</span>
            ) : op.subjects.map(s => (
              <span key={s} className="badge-blue font-mono">{s}</span>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="p-2 rounded border border-border bg-surface-3 text-xs font-mono text-text-muted">
      {JSON.stringify(op, null, 2)}
    </div>
  )
}

export default function ScenarioRunner({ scenarioId, scenario, onStepExecuted }) {
  const [stepResult, setStepResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState([])
  const [caveatedStep, setCaveatedStep] = useState(null)
  const [caveatJson, setCaveatJson] = useState('')
  const [caveatError, setCaveatError] = useState(false)

  // Detect if current step has caveat context
  useEffect(() => {
    if (!scenario?.next_step_preview) { setCaveatedStep(null); return }
    const ops = scenario.next_step_preview?.operations || []
    const caveated = ops.find(op => op.caveat_context && Object.keys(op.caveat_context).length > 0)
    if (caveated) {
      setCaveatedStep(caveated)
      setCaveatJson(JSON.stringify(caveated.caveat_context, null, 2))
      setCaveatError(false)
    } else {
      setCaveatedStep(null)
    }
  }, [scenario?.next_step_preview])

  const handleCaveatChange = (val) => {
    setCaveatJson(val)
    try { JSON.parse(val); setCaveatError(false) } catch { setCaveatError(true) }
  }

  const executeStep = useCallback(async () => {
    setLoading(true)
    try {
      let body = undefined
      if (caveatedStep && caveatJson && !caveatError) {
        try {
          body = JSON.stringify({ caveat_context_override: JSON.parse(caveatJson) })
        } catch {}
      }
      const res = await fetch(`${GATEWAY_URL}/api/scenarios/${scenarioId}/step`, {
        method: 'POST',
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body,
      })
      const data = await res.json()
      setStepResult(data)
      setHistory(prev => [...prev, data])
      setCaveatedStep(null)
      onStepExecuted?.()
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }, [scenarioId, onStepExecuted, caveatedStep, caveatJson, caveatError])

  const resetScenario = useCallback(async () => {
    try {
      await fetch(`${GATEWAY_URL}/api/scenarios/${scenarioId}/reset`, { method: 'POST' })
      setStepResult(null)
      setHistory([])
      onStepExecuted?.()
    } catch (e) {
      console.error(e)
    }
  }, [scenarioId, onStepExecuted])

  if (!scenario) return null

  const isDone = stepResult?.completed
  const currentStep = scenario.current_step || 0
  const totalSteps = scenario.total_steps || 0

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Scenario header */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-border">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs text-text-muted mb-0.5">Scenario #{scenario.id}</div>
            <div className="font-semibold text-sm text-text-primary leading-snug">{scenario.title}</div>
          </div>
          <div className="flex gap-1.5 flex-shrink-0">
            <button onClick={resetScenario} className="btn btn-ghost text-xs">Reset</button>
            <button
              onClick={executeStep}
              disabled={loading || isDone || caveatError}
              className="btn btn-primary text-xs"
            >
              {loading ? 'Running…' : isDone ? 'Done ✓' : currentStep === 0 ? 'Start' : 'Next Step →'}
            </button>
          </div>
        </div>

        {/* Caveat context editor */}
        {caveatedStep && !isDone && (
          <div className="mt-2">
            <div className="text-xs text-warning font-medium mb-1">Caveat Context (editable before executing)</div>
            <textarea
              value={caveatJson}
              onChange={e => handleCaveatChange(e.target.value)}
              rows={4}
              className={`w-full font-mono text-xs bg-surface-2 border rounded p-2 resize-none text-text-secondary outline-none ${caveatError ? 'border-danger' : 'border-border focus:border-accent'}`}
            />
            {caveatError && <div className="text-danger text-xs mt-0.5">Invalid JSON</div>}
          </div>
        )}

        {/* Progress */}
        <div className="flex items-center gap-2 mt-2">
          <div className="flex-1 h-1.5 bg-surface-3 rounded-full overflow-hidden">
            <div
              className="h-full bg-accent rounded-full transition-all duration-500"
              style={{ width: `${totalSteps > 0 ? (currentStep / totalSteps) * 100 : 0}%` }}
            />
          </div>
          <span className="text-xs text-text-muted">{currentStep}/{totalSteps}</span>
        </div>
      </div>

      {/* Step history */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {history.length === 0 && (
          <div className="text-center py-8">
            <div className="text-text-muted text-sm mb-1">Ready to begin</div>
            <p className="text-text-muted text-xs max-w-xs mx-auto">{scenario.description}</p>
          </div>
        )}

        {history.map((step, i) => (
          <div key={i} className={`rounded-lg border p-3 space-y-2 ${
            i === history.length - 1 ? 'border-accent/30 bg-accent/5' : 'border-border bg-surface-2/50'
          }`}>
            <div className="flex items-start gap-2">
              <span className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-mono ${
                i === history.length - 1 ? 'bg-accent text-white' : 'bg-surface-3 text-text-muted'
              }`}>
                {step.step_number}
              </span>
              <p className="text-sm text-text-secondary leading-relaxed">{step.narrative}</p>
            </div>

            {step.operations?.length > 0 && (
              <div className="space-y-1.5 pl-7">
                {step.operations.map((op, j) => (
                  <OperationCard key={j} op={op} index={j} />
                ))}
              </div>
            )}

            {step.completed && i === history.length - 1 && (
              <div className="pl-7">
                <div className="badge-green text-xs">Scenario complete!</div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
