import { useState } from 'react'
import WhyEntitlementsCard  from '../components/atlas/WhyEntitlementsCard.jsx'
import ArchitectureCard     from '../components/atlas/ArchitectureCard.jsx'
import ZedConceptsCard      from '../components/atlas/ZedConceptsCard.jsx'
import PermissionsSchemaCard from '../components/atlas/PermissionsSchemaCard.jsx'
import BankingScenariosCard  from '../components/atlas/BankingScenariosCard.jsx'
import DecisionFlowCard     from '../components/atlas/DecisionFlowCard.jsx'
import DataLifecycleCard    from '../components/atlas/DataLifecycleCard.jsx'

const CARDS = [
  {
    id: 'why-entitlements',
    icon: '💡',
    title: 'Why Entitlements?',
    subtitle: 'The problem we solve',
    desc: 'Before vs. after: why centralised permission management changes everything.',
    Component: WhyEntitlementsCard,
  },
  {
    id: 'architecture',
    icon: '🏗',
    title: 'Platform Architecture',
    subtitle: 'The big picture',
    desc: 'A 30-second tour of every component and how they connect.',
    Component: ArchitectureCard,
  },
  {
    id: 'zed-concepts',
    icon: '📖',
    title: 'ZED Concepts + Glossary',
    subtitle: 'How the model works',
    desc: 'Definitions, relations, permissions, caveats — explained in plain English.',
    Component: ZedConceptsCard,
  },
  {
    id: 'permissions-schema',
    icon: '📋',
    title: 'Permissions & Schema',
    subtitle: 'Who can do what',
    desc: 'Full 5-domain permission matrix, visual ER diagram, and live schema code.',
    Component: PermissionsSchemaCard,
  },
  {
    id: 'banking-scenarios',
    icon: '🏦',
    title: 'Banking Scenarios',
    subtitle: 'Real-world stories',
    desc: 'Four scenarios showing how entitlements change delegation, PoA, bereavement, and fraud.',
    Component: BankingScenariosCard,
  },
  {
    id: 'decision-flow',
    icon: '⚡',
    title: 'Decision Flow',
    subtitle: 'How apps get answers',
    desc: 'Animated sequence diagrams for six pre-scripted permission scenarios.',
    Component: DecisionFlowCard,
  },
  {
    id: 'data-lifecycle',
    icon: '🔄',
    title: 'Data Lifecycle',
    subtitle: 'How permissions get in and out',
    desc: 'Write path: create, update, delete relationships — watch the pipeline.',
    Component: DataLifecycleCard,
  },
]

const ACCENT = '#4F46E5'

export default function AtlasPage({ navigate, dark }) {
  const [expanded, setExpanded] = useState(null)

  const bg = dark ? 'bg-slate-900' : 'bg-slate-50'
  const headerBg = dark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
  const cardBg = dark ? 'bg-slate-800 border-slate-700 hover:border-indigo-500' : 'bg-white border-slate-200'
  const titleColor = dark ? 'text-slate-100' : 'text-slate-800'
  const subtitleColor = dark ? 'text-slate-400' : 'text-slate-500'
  const backColor = dark ? 'text-slate-400 hover:text-slate-100' : 'text-slate-500 hover:text-slate-800'
  const dividerColor = dark ? 'text-slate-600' : 'text-slate-300'

  if (expanded) {
    const card = CARDS.find(c => c.id === expanded)
    const { Component } = card
    return (
      <div className={`min-h-full ${bg}`}>
        {/* Expanded header */}
        <div className={`border-b px-8 py-4 flex items-center gap-4 ${headerBg}`}>
          <button
            onClick={() => setExpanded(null)}
            className={`flex items-center gap-1.5 text-sm transition-colors ${backColor}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            All pillars
          </button>
          <span className={dividerColor}>/</span>
          <span className="text-sm font-semibold" style={{ color: ACCENT }}>
            {card.icon} {card.title}
          </span>
        </div>

        {/* Expanded content */}
        <div className="p-8">
          <Component
            navigate={navigate}
            dark={dark}
            openCard={(id) => setExpanded(id)}
          />
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-full ${bg} px-8 py-10`}>
      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold" style={{ color: ACCENT }}>
          Platform Atlas
        </h1>
        <p className={`mt-1 text-sm ${subtitleColor}`}>
          Seven pillars. Click any card to explore in depth.
        </p>
      </div>

      {/* Card grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl">
        {CARDS.map(card => (
          <button
            key={card.id}
            onClick={() => setExpanded(card.id)}
            className={`group text-left rounded-xl border p-6
                       shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200
                       focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${cardBg}`}
          >
            <div className="text-3xl mb-3">{card.icon}</div>
            <div
              className="text-xs font-semibold uppercase tracking-widest mb-1"
              style={{ color: ACCENT }}
            >
              {card.subtitle}
            </div>
            <h2 className={`text-base font-semibold mb-2 group-hover:text-indigo-500 transition-colors ${titleColor}`}>
              {card.title}
            </h2>
            <p className={`text-sm leading-relaxed ${subtitleColor}`}>
              {card.desc}
            </p>
            <div
              className="mt-4 flex items-center gap-1 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ color: ACCENT }}
            >
              Explore
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
