import { useState } from 'react'

// Node definitions — position in a 700×480 SVG canvas
const NODES = [
  {
    id: 'banking-apps',
    x: 250, y: 20,
    w: 200, h: 70,
    label: 'Customer Journeys',
    sub: 'Frontend apps & backend APIs that serve customer experiences',
    color: '#6366f1',
    bg: '#EEF2FF',
    border: '#6366f1',
    linksTo: 'decision-flow',
  },
  {
    id: 'gateway',
    x: 250, y: 145,
    w: 200, h: 70,
    label: 'Permission Gateway',
    sub: 'Single place all questions go through',
    color: '#0ea5e9',
    bg: '#F0F9FF',
    border: '#0ea5e9',
    linksTo: 'decision-flow',
  },
  {
    id: 'legacy',
    x: 20, y: 145,
    w: 170, h: 70,
    label: 'Legacy Systems',
    sub: 'Existing systems we\'re migrating from',
    color: '#f59e0b',
    bg: '#FFFBEB',
    border: '#f59e0b',
    linksTo: 'data-lifecycle',
  },
  {
    id: 'audit',
    x: 510, y: 145,
    w: 170, h: 70,
    label: 'Audit & Compliance',
    sub: 'Who accessed what, when',
    color: '#10b981',
    bg: '#ECFDF5',
    border: '#10b981',
    linksTo: null, // links to Studio audit
  },
  {
    id: 'spicedb',
    x: 250, y: 275,
    w: 200, h: 70,
    label: 'SpiceDB Engine',
    sub: 'The brain that knows all relationships',
    color: '#8b5cf6',
    bg: '#F5F3FF',
    border: '#8b5cf6',
    linksTo: 'live-data',
  },
  {
    id: 'migration',
    x: 20, y: 275,
    w: 170, h: 70,
    label: 'Migration Pipeline',
    sub: 'Safe path from old to new',
    color: '#ef4444',
    bg: '#FEF2F2',
    border: '#ef4444',
    linksTo: 'data-lifecycle',
  },
  {
    id: 'schema',
    x: 250, y: 400,
    w: 200, h: 65,
    label: 'Schema / Model',
    sub: 'Rules defining what permissions exist',
    color: '#64748b',
    bg: '#F8FAFC',
    border: '#94a3b8',
    linksTo: 'schema-explorer',
  },
]

// Arrow definitions [fromId, toId, label]
const ARROWS = [
  ['banking-apps', 'gateway', ''],
  ['gateway', 'legacy',  '◄─ compares'],
  ['gateway', 'audit',   'logs ─►'],
  ['gateway', 'spicedb', ''],
  ['spicedb', 'migration','◄─ syncs'],
  ['spicedb', 'schema',  ''],
]

function nodeCenter(n) {
  return { cx: n.x + n.w / 2, cy: n.y + n.h / 2 }
}

// Build path from bottom/top/left/right of node rect
function arrowPath(from, to) {
  const fc = nodeCenter(from)
  const tc = nodeCenter(to)

  // Determine exit/enter sides
  const dx = tc.cx - fc.cx
  const dy = tc.cy - fc.cy

  let x1, y1, x2, y2
  if (Math.abs(dy) >= Math.abs(dx)) {
    // vertical
    x1 = fc.cx; y1 = dy > 0 ? from.y + from.h : from.y
    x2 = tc.cx; y2 = dy > 0 ? to.y : to.y + to.h
  } else {
    // horizontal
    x1 = dx > 0 ? from.x + from.w : from.x; y1 = fc.cy
    x2 = dx > 0 ? to.x : to.x + to.w;       y2 = tc.cy
  }
  return `M${x1},${y1} L${x2},${y2}`
}

const DESCRIPTIONS = {
  'banking-apps': 'The full range of customer journeys — mobile app, internet banking, contact centre systems, backend APIs. Every service makes permission questions to the Gateway before acting on behalf of a customer.',
  'gateway': 'The central authorization proxy. Every permission question flows through here. Routes to SpiceDB, legacy, or both (shadow mode). Owns the audit trail.',
  'legacy': 'Existing permission systems we\'re migrating away from. During shadow mode, the Gateway queries both SpiceDB and legacy simultaneously and compares answers.',
  'audit': 'Every permission check is logged — subject, resource, permission, result, latency, routing mode. Used for compliance, debugging, and migration validation.',
  'spicedb': 'Google Zanzibar–style relationship engine. Stores tuples like "James owns account:current_123" and evaluates them against the schema to answer permission questions.',
  'migration': 'Reads events from legacy systems, translates them into SpiceDB relationship writes. Runs continuously, keeping SpiceDB in sync before the final cutover.',
  'schema': 'A ZED-language schema defining entity types (user, account, flag), relationship types (owner, holder, delegate_view, attorney), and how permissions derive from them.',
}

export default function ArchitectureCard({ navigate, openCard }) {
  const [hovered, setHovered] = useState(null)

  const handleNodeClick = (node) => {
    if (node.linksTo) openCard(node.linksTo)
  }

  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-xl font-bold text-indigo-700 mb-4">Platform Architecture</h2>

      <svg
        viewBox="0 0 700 520"
        className="w-full rounded-xl border border-slate-200 bg-white shadow-sm"
        style={{ maxHeight: 480 }}
      >
        <defs>
          <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="#94a3b8" />
          </marker>
        </defs>

        {/* Arrows */}
        {ARROWS.map(([fromId, toId, label], i) => {
          const from = NODES.find(n => n.id === fromId)
          const to   = NODES.find(n => n.id === toId)
          if (!from || !to) return null
          const path = arrowPath(from, to)
          const fc = nodeCenter(from)
          const tc = nodeCenter(to)
          const mx = (fc.cx + tc.cx) / 2
          const my = (fc.cy + tc.cy) / 2
          return (
            <g key={i}>
              <path
                d={path}
                stroke="#cbd5e1"
                strokeWidth="1.5"
                fill="none"
                markerEnd="url(#arrowhead)"
                strokeDasharray={hovered === fromId || hovered === toId ? '6,3' : 'none'}
                className="transition-all duration-200"
              />
              {label && (
                <text x={mx} y={my - 4} textAnchor="middle" fontSize="9" fill="#94a3b8">{label}</text>
              )}
            </g>
          )
        })}

        {/* Nodes */}
        {NODES.map(node => {
          const isHov = hovered === node.id
          return (
            <g
              key={node.id}
              onMouseEnter={() => setHovered(node.id)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => handleNodeClick(node)}
              style={{ cursor: node.linksTo ? 'pointer' : 'default' }}
            >
              <rect
                x={node.x} y={node.y}
                width={node.w} height={node.h}
                rx="8"
                fill={isHov ? node.bg : '#fff'}
                stroke={isHov ? node.border : '#e2e8f0'}
                strokeWidth={isHov ? 2 : 1.5}
                style={{ transition: 'all 0.15s' }}
                filter={isHov ? 'drop-shadow(0 2px 8px rgba(0,0,0,0.10))' : 'none'}
              />
              <text
                x={node.x + node.w / 2}
                y={node.y + node.h / 2 - 8}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill={isHov ? node.color : '#334155'}
              >
                {node.label}
              </text>
              <text
                x={node.x + node.w / 2}
                y={node.y + node.h / 2 + 10}
                textAnchor="middle"
                fontSize="8.5"
                fill="#94a3b8"
              >
                {node.sub.length > 30 ? node.sub.slice(0, 30) + '…' : node.sub}
              </text>
              {node.linksTo && (
                <text
                  x={node.x + node.w - 8}
                  y={node.y + 14}
                  textAnchor="end"
                  fontSize="8"
                  fill={node.color}
                  opacity={isHov ? 1 : 0}
                >
                  →
                </text>
              )}
            </g>
          )
        })}
      </svg>

      {/* Description panel below diagram */}
      <div className="mt-4 min-h-16">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-200">
          {hovered ? (
            <>
              <div className="text-xs font-semibold uppercase tracking-widest text-indigo-600 mb-2">
                {NODES.find(n => n.id === hovered)?.label}
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {DESCRIPTIONS[hovered]}
              </p>
              {NODES.find(n => n.id === hovered)?.linksTo && (
                <button
                  onClick={() => openCard(NODES.find(n => n.id === hovered).linksTo)}
                  className="mt-3 text-xs text-indigo-600 hover:text-indigo-800 font-medium flex items-center gap-1"
                >
                  See detail view →
                </button>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-400 leading-relaxed">
              Hover a component to learn what it does.
            </p>
          )}
        </div>
      </div>

    </div>
  )
}
