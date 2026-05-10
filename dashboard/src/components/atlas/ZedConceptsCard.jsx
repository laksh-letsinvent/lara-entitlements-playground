import { useState } from 'react'

const CONCEPTS = [
  {
    id: 1,
    title: 'Definitions',
    subtitle: 'The types of objects in the system',
    plain: 'A definition declares what kinds of things exist — users, accounts, cards, flags. It\'s saying: these are the nouns in our authorisation model.',
    code: `definition user {}\ndefinition account { ... }`,
    analogy: 'Before you can say "James owns this account," you need to define what a "user" is and what an "account" is.',
    color: '#4F46E5',
  },
  {
    id: 2,
    title: 'Relations',
    subtitle: 'How objects connect to each other',
    plain: 'A relation is a named link between two things. It says what someone IS to a resource — owner, holder, delegate, attorney — not what they can DO.',
    code: `relation owner: user\nrelation delegate_view: user | user with delegation_window`,
    analogy: 'When someone opens a joint account, we record that they ARE a holder. What they can do flows from that relationship automatically.',
    color: '#059669',
  },
  {
    id: 3,
    title: 'Permissions',
    subtitle: 'What actions are allowed, computed from relations',
    plain: 'Permissions are never stored — they\'re computed on the fly from relations using three operations: union (+) means "any of these", intersection (&) means "all of these", exclusion (-) means "except these".',
    code: `permission can_transact = writer_base - is_blocked`,
    analogy: 'can_transact means: you\'re a holder, attorney, or ops_agent — BUT NOT if the account is blocked. The minus automatically overrides everyone.',
    color: '#7C3AED',
  },
  {
    id: 4,
    title: 'Caveats',
    subtitle: 'Conditions checked at runtime',
    plain: 'A caveat is an "IF" attached to a relationship. The relationship only counts if the condition is true at the moment you check. Time windows, PoA scope limits, and consent requirements are all caveats.',
    code: `caveat poa_scope(action string, allowed_actions list<string>) {\n    action in allowed_actions\n}`,
    analogy: 'Priya has PoA for Anita — but only for specific actions. The caveat checks: "Is what Priya is trying to do within her PoA scope?" If not, access is denied even though the relationship exists.',
    color: '#b45309',
  },
  {
    id: 5,
    title: 'Resources & Subjects',
    subtitle: 'The "what" and the "who"',
    plain: 'Every permission check asks: can this SUBJECT do this action on this RESOURCE? The subject is the person asking. The resource is the thing being protected.',
    code: `CheckPermission(\n  subject: user:raj,\n  permission: can_view,\n  resource: account:james_current\n)`,
    analogy: 'When Raj opens the app, it asks: "Can subject Raj VIEW resource James\'s Current Account?" SpiceDB checks Raj\'s relationships to that account and computes the answer.',
    color: '#0ea5e9',
  },
  {
    id: 6,
    title: 'State Overrides',
    subtitle: 'Account-level blocks that override everything',
    plain: 'When an account is frozen, suspended, or in bereavement, we write a "blocked" relationship. This overrides ALL write permissions for ALL subjects — even the account owner. It\'s a safety mechanism.',
    code: `relation blocked: flag\npermission can_transact = writer_base - is_blocked`,
    analogy: 'If James\'s account is frozen for fraud investigation, even James himself can\'t make payments. One relationship write blocks everything. One relationship delete unblocks everything.',
    color: '#ef4444',
  },
  {
    id: 7,
    title: 'Consistency (ZedTokens)',
    subtitle: 'Preventing stale permission decisions',
    plain: 'When a permission changes (e.g., Raj\'s access is revoked), we need to make sure the very next check reflects that change. ZedTokens are timestamps that guarantee: "this check is at least as fresh as this change."',
    code: `// Consistency guarantee:\nfull_consistent: true\n// Or pinned to a specific write:\nat_least_as_fresh: <zedtoken>`,
    analogy: 'If James revokes Raj\'s delegation at 2:00 PM, and Raj tries to view the account at 2:01 PM, the ZedToken ensures the 2:01 check reflects the 2:00 revocation. No stale access.',
    color: '#64748b',
  },
]

const GLOSSARY = [
  ['First Party', 'The account holder. The person whose money it is.'],
  ['Delegated Party', 'Someone authorised to act on behalf of the First Party.'],
  ['Fine-Grained Authorization (FGA)', 'Permission checks at the level of individual actions ("can Raj pay from this account?"), not broad roles ("Raj is a Viewer").'],
  ['ReBAC', 'Relationship-Based Access Control. Permissions are derived from relationships, not assigned roles.'],
  ['PEP (Policy Enforcement Point)', 'The place in an app or service where the permission check happens. The app asks the question.'],
  ['PDP (Policy Decision Point)', 'The system that answers the question (SpiceDB, via the Permission Gateway).'],
  ['Caveat', 'A runtime condition attached to a relationship. "Allowed IF the PoA scope includes this action."'],
  ['State Override', 'An account-level block (frozen, bereavement) that overrides all individual permissions.'],
  ['ZedToken', 'A consistency marker ensuring permission checks reflect recent changes.'],
  ['Relation Tuple', 'The atomic unit: account:X#holder@user:Y — "Y is a holder of X."'],
  ['Schema', 'The rules defining what types exist, how they relate, and how permissions are computed. Written in ZED language.'],
  ['Exclusion Pattern', 'Using minus (-) to remove a set from a permission. How state blocks work: can_transact = writers - blocked.'],
]

function Accordion({ concept, open, onToggle }) {
  return (
    <div
      className="border rounded-xl overflow-hidden transition-all"
      style={{ borderColor: open ? concept.color + '60' : '#e2e8f0' }}
    >
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black text-white flex-shrink-0"
            style={{ background: concept.color }}
          >
            {concept.id}
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-800">{concept.title}</div>
            <div className="text-xs text-slate-400">{concept.subtitle}</div>
          </div>
        </div>
        <svg
          className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="px-5 pb-5 border-t border-slate-100" style={{ background: concept.color + '06' }}>
          <div className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: concept.color }}>Plain English</div>
              <p className="text-sm text-slate-600 leading-relaxed">{concept.plain}</p>

              <div className="text-xs font-bold uppercase tracking-widest mt-4 mb-2 text-slate-400">Banking Analogy</div>
              <p className="text-sm text-slate-500 leading-relaxed italic border-l-2 pl-3" style={{ borderColor: concept.color + '80' }}>
                {concept.analogy}
              </p>
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: concept.color }}>ZED Schema Example</div>
              <pre className="text-xs font-mono bg-slate-900 text-slate-100 rounded-lg p-3 leading-relaxed overflow-auto">
                <code>{concept.code}</code>
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ZedConceptsCard() {
  const [open, setOpen] = useState(1)

  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-xl font-bold text-indigo-700 mb-1">ZED Concepts + Glossary</h2>
      <p className="text-slate-500 text-sm mb-6">The building blocks of the Zanzibar / SpiceDB authorisation model.</p>

      {/* 7 Accordions */}
      <div className="space-y-2 mb-10">
        {CONCEPTS.map(c => (
          <Accordion
            key={c.id}
            concept={c}
            open={open === c.id}
            onToggle={() => setOpen(open === c.id ? null : c.id)}
          />
        ))}
      </div>

      {/* Glossary */}
      <div>
        <div className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-3">Glossary</div>
        <div className="rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <tbody>
              {GLOSSARY.map(([term, def], i) => (
                <tr key={term} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  <td className="px-4 py-3 font-semibold text-slate-700 whitespace-nowrap w-64 align-top border-r border-slate-100">
                    {term}
                  </td>
                  <td className="px-4 py-3 text-slate-600 leading-relaxed">{def}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
