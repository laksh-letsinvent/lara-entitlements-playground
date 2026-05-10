const PERSONAS = [
  {
    id: 'james',
    name: 'James Carter',
    role: 'Account Holder',
    desc: 'Sole current account + joint account holder',
    avatar: 'JC',
    color: '#6366f1',
    poaContext: null,
  },
  {
    id: 'sarah',
    name: 'Sarah Mitchell',
    role: 'Joint Holder',
    desc: 'Joint account holder with James',
    avatar: 'SM',
    color: '#10b981',
    poaContext: null,
  },
  {
    id: 'raj',
    name: 'Raj Patel',
    role: 'Delegate',
    desc: "James's delegate — tier depends on scenario step",
    avatar: 'RP',
    color: '#f59e0b',
    poaContext: null,
  },
  {
    id: 'priya',
    name: 'Priya Sharma',
    role: 'PoA Attorney',
    desc: "Anita's Power of Attorney",
    avatar: 'PS',
    color: '#a855f7',
    poaContext: 'view',  // default action for PoA checks
  },
  {
    id: 'anita',
    name: 'Anita Sharma',
    role: 'Account Holder',
    desc: 'ISA savings account holder',
    avatar: 'AS',
    color: '#3b82f6',
    poaContext: null,
  },
  {
    id: 'edwards',
    name: 'Mr. Edwards',
    role: 'Executor',
    desc: "Appointed executor of James's estate",
    avatar: 'ME',
    color: '#94a3b8',
    poaContext: 'view',
  },
]

export { PERSONAS }

export default function PersonaPicker({ selected, onSelect }) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {PERSONAS.map(persona => (
        <button
          key={persona.id}
          onClick={() => onSelect(persona)}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-sm transition-all ${
            selected?.id === persona.id
              ? 'border-accent/50 bg-accent/10 text-text-primary'
              : 'border-border hover:border-border/80 hover:bg-surface-3 text-text-secondary'
          }`}
        >
          <span
            className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
            style={{ background: persona.color }}
          >
            {persona.avatar}
          </span>
          <div className="text-left">
            <div className="font-medium text-xs text-text-primary">{persona.name}</div>
            <div className="text-xs text-text-muted">{persona.role}</div>
          </div>
        </button>
      ))}
    </div>
  )
}
