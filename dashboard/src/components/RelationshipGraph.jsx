import { useRef, useEffect, useState, useCallback } from 'react'
import * as d3 from 'd3'

// Known accounts and people for stable layout
const KNOWN_ACCOUNTS = ['james_current', 'joint_js', 'anita_savings']
const KNOWN_USERS    = ['james', 'sarah', 'raj', 'priya', 'anita', 'edwards']
const USER_LABELS    = { james: 'James', sarah: 'Sarah', raj: 'Raj', priya: 'Priya', anita: 'Anita', edwards: 'Edwards' }
const ACCOUNT_LABELS = { james_current: "James's Current", joint_js: 'Joint (JS)', anita_savings: "Anita's Savings" }

const RELATION_COLORS = {
  owner:         '#6366f1',
  holder:        '#6366f1',
  delegate_view: '#10b981',
  attorney:      '#f59e0b',
  ops_agent:     '#3b82f6',
  blocked:       '#ef4444',
}
const RELATION_DASH = {
  owner:         null,
  holder:        null,
  delegate_view: '6,3',
  attorney:      '6,3',
  ops_agent:     '4,2',
  blocked:       null,
}
const RELATION_LABELS = {
  owner:         'Owner',
  holder:        'Holder',
  delegate_view: 'View',
  attorney:      'PoA',
  ops_agent:     'Ops',
  blocked:       'Blocked',
}

function buildLayout(relationships, width, height) {
  // Collect which accounts and users actually appear
  const accountsInUse = new Set()
  const usersInUse    = new Set()
  const flags         = new Map()  // accountId → [flagName, ...]

  for (const rel of relationships) {
    if (rel.resource_type === 'account') {
      accountsInUse.add(rel.resource_id)
      if (rel.subject_type === 'user')   usersInUse.add(rel.subject_id)
      if (rel.subject_type === 'flag')   {
        if (!flags.has(rel.resource_id)) flags.set(rel.resource_id, [])
        flags.get(rel.resource_id).push(rel.subject_id)
      }
    }
  }

  // Use known order, falling back to discovered
  const accounts = KNOWN_ACCOUNTS.filter(a => accountsInUse.has(a))
  const users    = KNOWN_USERS.filter(u => usersInUse.has(u))

  // Layout constants
  const PAD_X  = 48
  const PAD_Y  = 36
  const ACCT_Y = PAD_Y + 28
  const USER_Y = height - PAD_Y - 28
  const acctSpacing = accounts.length > 1 ? (width - PAD_X * 2) / (accounts.length - 1) : 0
  const userSpacing = users.length > 1    ? (width - PAD_X * 2) / (users.length - 1)    : 0

  const acctPos = {}
  accounts.forEach((id, i) => {
    acctPos[id] = {
      x: accounts.length === 1 ? width / 2 : PAD_X + i * acctSpacing,
      y: ACCT_Y,
    }
  })

  const userPos = {}
  users.forEach((id, i) => {
    userPos[id] = {
      x: users.length === 1 ? width / 2 : PAD_X + i * userSpacing,
      y: USER_Y,
    }
  })

  return { acctPos, userPos, flags }
}

function MaximiseIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
    </svg>
  )
}

function GraphCanvas({ relationships, width, height, dark }) {
  const svgRef = useRef(null)

  useEffect(() => {
    const C = {
      bg:         dark ? '#1e2538' : '#ffffff',
      divider:    dark ? '#2a3350' : '#e2e8f0',
      label:      dark ? '#475569' : '#94a3b8',
      nodeAcct:   dark ? '#1e2538' : '#f0fdf4',
      nodeAcctBd: '#10b981',
      nodeAcctTx: dark ? '#10b981' : '#065f46',
      nodeUser:   dark ? '#1e2538' : '#eef2ff',
      nodeUserBd: '#6366f1',
      nodeUserTx: dark ? '#a5b4fc' : '#3730a3',
      nodeUserSub:dark ? '#94a3b8' : '#6366f1',
      emptyTxt:   dark ? '#475569' : '#94a3b8',
      blockedBg:  dark ? '#2a1515' : '#fef2f2',
      blockedBd:  '#ef4444',
      blockedTx:  '#ef4444',
      svgBg:      dark ? '#161b2e' : '#ffffff',
    }

    const svg = d3.select(svgRef.current)
    svg.attr('width', width).attr('height', height)
    svg.selectAll('*').remove()

    svg.append('rect').attr('width', width).attr('height', height).attr('fill', C.svgBg)

    if (!relationships || relationships.length === 0) {
      svg.append('text')
        .attr('x', width / 2).attr('y', height / 2)
        .attr('text-anchor', 'middle')
        .attr('fill', C.emptyTxt).attr('font-size', '12px')
        .text('No relationships yet — run a scenario step')
      return
    }

    const { acctPos, userPos, flags } = buildLayout(relationships, width, height)

    const g = svg.append('g')

    // Divider line
    const midY = height / 2
    g.append('line')
      .attr('x1', 20).attr('y1', midY).attr('x2', width - 20).attr('y2', midY)
      .attr('stroke', C.divider).attr('stroke-width', 1).attr('stroke-dasharray', '3,4')

    g.append('text').attr('x', 22).attr('y', midY - 5)
      .attr('font-size', '9').attr('fill', C.label).attr('font-weight', '600').attr('letter-spacing', '0.05em')
      .text('ACCOUNTS')
    g.append('text').attr('x', 22).attr('y', midY + 14)
      .attr('font-size', '9').attr('fill', C.label).attr('font-weight', '600').attr('letter-spacing', '0.05em')
      .text('PEOPLE')

    // Arrow marker
    const defs = svg.append('defs')
    defs.append('marker').attr('id', 'arrowG')
      .attr('markerWidth', 7).attr('markerHeight', 5)
      .attr('refX', 7).attr('refY', 2.5).attr('orient', 'auto')
      .append('polygon').attr('points', '0 0, 7 2.5, 0 5').attr('fill', C.label).attr('opacity', 0.5)

    // Edges — group by (user, account, relation) pairs
    for (const rel of relationships) {
      if (rel.resource_type !== 'account') continue
      if (rel.subject_type === 'flag') continue

      const ap = acctPos[rel.resource_id]
      const up = userPos[rel.subject_id]
      if (!ap || !up) continue

      const color = RELATION_COLORS[rel.relation] || '#94a3b8'
      const dash  = RELATION_DASH[rel.relation]
      const label = RELATION_LABELS[rel.relation] || rel.relation

      // Curved arc
      const dx = ap.x - up.x
      const dy = ap.y - up.y
      const cx = (ap.x + up.x) / 2 + dy * 0.15
      const cy = (ap.y + up.y) / 2 - dx * 0.10

      g.append('path')
        .attr('d', `M${up.x},${up.y} Q${cx},${cy} ${ap.x},${ap.y + 24}`)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', rel.relation === 'owner' || rel.relation === 'holder' ? 2 : 1.5)
        .attr('stroke-opacity', 0.75)
        .attr('stroke-dasharray', dash || 'none')
        .attr('marker-end', 'url(#arrowG)')

      // Edge label at midpoint
      const lx = (up.x + ap.x) / 2 + dy * 0.08
      const ly = (up.y + ap.y) / 2 - dx * 0.05
      g.append('text')
        .attr('x', lx).attr('y', ly)
        .attr('text-anchor', 'middle')
        .attr('font-size', '8').attr('fill', color).attr('font-weight', '500')
        .attr('paint-order', 'stroke')
        .attr('stroke', C.svgBg).attr('stroke-width', '3px')
        .text(label)
    }

    // Account nodes
    for (const [id, pos] of Object.entries(acctPos)) {
      const blocked = flags.get(id) || []
      const hasBlock = blocked.length > 0
      const nodeG = g.append('g').attr('transform', `translate(${pos.x},${pos.y})`)

      // Node box
      nodeG.append('rect')
        .attr('x', -44).attr('y', -18).attr('width', 88).attr('height', 36).attr('rx', 8)
        .attr('fill', hasBlock ? C.blockedBg : C.nodeAcct)
        .attr('stroke', hasBlock ? '#ef4444' : '#10b981')
        .attr('stroke-width', 1.5)

      nodeG.append('text').attr('text-anchor', 'middle').attr('dy', '0.1em')
        .attr('font-size', '9.5').attr('font-weight', '600')
        .attr('fill', hasBlock ? '#ef4444' : '#10b981')
        .text(ACCOUNT_LABELS[id] || id)

      // Blocked badge
      if (hasBlock) {
        nodeG.append('rect')
          .attr('x', 28).attr('y', -28).attr('width', 36).attr('height', 16).attr('rx', 4)
          .attr('fill', '#ef4444')
        nodeG.append('text')
          .attr('x', 46).attr('y', -17).attr('text-anchor', 'middle')
          .attr('font-size', '7.5').attr('font-weight', '700').attr('fill', '#fff')
          .text(blocked[0].toUpperCase())
      }
    }

    // User nodes
    for (const [id, pos] of Object.entries(userPos)) {
      const nodeG = g.append('g').attr('transform', `translate(${pos.x},${pos.y})`)

      nodeG.append('circle').attr('r', 20)
        .attr('fill', C.nodeUser).attr('stroke', '#6366f1').attr('stroke-width', 1.5)

      const initials = (USER_LABELS[id] || id).slice(0, 2).toUpperCase()
      nodeG.append('text').attr('text-anchor', 'middle').attr('dy', '-0.1em')
        .attr('font-size', '9').attr('font-weight', '700').attr('fill', C.nodeUserTx)
        .text(initials)

      nodeG.append('text').attr('text-anchor', 'middle').attr('y', 32)
        .attr('font-size', '9').attr('fill', C.nodeUserSub)
        .text(USER_LABELS[id] || id)
    }

  }, [relationships, width, height, dark])

  return <svg ref={svgRef} />
}

// Reusable maximise overlay — centered modal, not full-screen takeover
export function MaximiseOverlay({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-[82%] h-[82%] bg-surface border border-border rounded-xl shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-border flex-shrink-0">
          <span className="section-label">{title}</span>
          <button
            onClick={onClose}
            className="btn btn-ghost text-xs flex items-center gap-1.5"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 9L4 4m0 0l5 0M4 4l0 5M15 9l5-5m0 0l-5 0m5 0l0 5M9 15l-5 5m0 0l5 0m-5 0l0-5M15 15l5 5m0 0l-5 0m5 0l0-5" />
            </svg>
            Close
          </button>
        </div>
        <div className="flex-1 overflow-hidden">{children}</div>
      </div>
    </div>
  )
}

export default function RelationshipGraph({ relationships, dark }) {
  const containerRef = useRef(null)
  const [dims, setDims] = useState({ w: 320, h: 300 })
  const [maximised, setMaximised] = useState(false)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setDims({ w: Math.max(width, 200), h: Math.max(height, 200) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [maximised])

  const legend = [
    { label: 'Owner/Holder', color: RELATION_COLORS.owner,         dash: false },
    { label: 'View',         color: RELATION_COLORS.delegate_view, dash: true  },
    { label: 'PoA',          color: RELATION_COLORS.attorney,      dash: true  },
    { label: 'Blocked',      color: RELATION_COLORS.blocked,       dash: false },
  ]

  const relCount = relationships?.length ?? 0

  if (maximised) {
    return (
      <MaximiseOverlay title="Relationship Graph" onClose={() => setMaximised(false)}>
        <div className="h-full flex flex-col">
          <div className="flex-shrink-0 flex flex-wrap gap-4 px-4 py-2 border-b border-border">
            {legend.map(l => (
              <div key={l.label} className="flex items-center gap-1.5">
                <svg width="22" height="8">
                  <line x1="0" y1="4" x2="22" y2="4"
                    stroke={l.color} strokeWidth="2"
                    strokeDasharray={l.dash ? '4,2' : 'none'} />
                </svg>
                <span className="text-xs text-text-muted">{l.label}</span>
              </div>
            ))}
          </div>
          <div className="flex-1 flex justify-center overflow-hidden" ref={containerRef}>
            <div style={{ width: Math.min(dims.w, 860), height: dims.h, flexShrink: 0 }}>
              <GraphCanvas relationships={relationships} width={Math.min(dims.w, 860)} height={dims.h} dark={dark} />
            </div>
          </div>
        </div>
      </MaximiseOverlay>
    )
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex-shrink-0 px-4 py-2 border-b border-border flex items-center justify-between">
        <span className="section-label">Relationship Graph</span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-text-muted">{relCount} rel.</span>
          <button
            onClick={() => setMaximised(true)}
            className="text-text-muted hover:text-text-primary transition-colors"
            title="Maximise"
          >
            <MaximiseIcon />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex-shrink-0 px-3 py-1.5 border-b border-border flex flex-wrap gap-3">
        {legend.map(l => (
          <div key={l.label} className="flex items-center gap-1.5">
            <svg width="18" height="6">
              <line x1="0" y1="3" x2="18" y2="3"
                stroke={l.color} strokeWidth="1.5"
                strokeDasharray={l.dash ? '4,2' : 'none'} />
            </svg>
            <span className="text-xs text-text-muted">{l.label}</span>
          </div>
        ))}
      </div>

      <div className="flex-1 overflow-hidden relative" ref={containerRef}>
        <GraphCanvas relationships={relationships} width={dims.w} height={dims.h} dark={dark} />
      </div>
    </div>
  )
}
