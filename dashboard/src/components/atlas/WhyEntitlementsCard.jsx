const TODAY_PROBLEMS = [
  "When someone gets Power of Attorney, five different teams update five different systems manually.",
  "When a customer dies, the bereavement team coordinates across every service to freeze accounts and grant executor access.",
  "Nobody can answer: \"Who had access to this account on this date?\" — there's no single audit trail.",
  "New products like joint accounts and delegation require months of custom work in every consuming domain.",
  "Permission logic is duplicated, inconsistent, and untestable across services.",
]

const TOMORROW_CHANGES = [
  "Delegation and PoA are modelled once and enforced everywhere. A single write grants or revokes access across all domains instantly.",
  "Bereavement is a state change on the account. One write blocks all transactions for all subjects. No manual coordination.",
  "Full audit trail — every permission check and every relationship change is logged with who, what, when, and why.",
  "New domains plug in by calling the gateway. They don't build their own permission logic.",
  "Permissions are testable. The schema is version-controlled. Changes are safe because permissions are computed, not stored.",
]

export default function WhyEntitlementsCard() {
  return (
    <div className="max-w-5xl mx-auto">
      <h2 className="text-xl font-bold text-indigo-700 mb-1">Why Entitlements?</h2>
      <p className="text-slate-500 text-sm mb-6">The problem we're solving — and what changes with a centralised permission platform.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* TODAY */}
        <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-lg">⚠️</div>
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-red-600">Today — The Problem</div>
              <div className="text-sm font-semibold text-red-900">Every service owns its own permission logic.</div>
            </div>
          </div>

          <p className="text-sm text-red-800 leading-relaxed mb-4">
            The Payments service hardcodes "only account owners can pay." The Cards service has its own access rules.
            The Accounts service manages who can view what. No single source of truth.
          </p>

          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-widest text-red-500 mb-2">What goes wrong:</div>
            {TODAY_PROBLEMS.map((p, i) => (
              <div key={i} className="flex gap-2.5 text-sm text-red-800">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-red-200 text-red-700 flex items-center justify-center text-xs font-bold mt-0.5">✗</span>
                <span className="leading-relaxed">{p}</span>
              </div>
            ))}
          </div>
        </div>

        {/* TOMORROW */}
        <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-lg">✅</div>
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-emerald-600">Tomorrow — With the Platform</div>
              <div className="text-sm font-semibold text-emerald-900">One service answers all permission questions.</div>
            </div>
          </div>

          <p className="text-sm text-emerald-800 leading-relaxed mb-4">
            Every domain — Accounts, Payments, Cards, Communications, Customer — asks the same central gateway:
            "Can this person do this action on this resource?"
          </p>

          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-widest text-emerald-600 mb-2">What changes:</div>
            {TOMORROW_CHANGES.map((c, i) => (
              <div key={i} className="flex gap-2.5 text-sm text-emerald-800">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-200 text-emerald-700 flex items-center justify-center text-xs font-bold mt-0.5">✓</span>
                <span className="leading-relaxed">{c}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Callout */}
      <div className="mt-6 bg-indigo-50 border-l-4 border-indigo-500 rounded-r-xl p-5">
        <p className="text-sm font-semibold text-indigo-900 leading-relaxed">
          The platform answers one question for every service:{' '}
          <em>"Can this person do this action on this resource?"</em>
        </p>
        <p className="text-sm text-slate-600 leading-relaxed mt-2">
          One source of truth. One audit trail. Consistent enforcement of Power of Attorney, delegation, joint ownership,
          and state blocks — across Accounts, Payments, Cards, Communications, and Customer.
        </p>
      </div>
    </div>
  )
}
