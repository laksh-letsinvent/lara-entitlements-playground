# Entitlements Playground — Phase 4 v2: Clarity, Education & Full Domain Coverage

> Copy everything below the line into Claude Code CLI. Read the existing codebase first.

---

**CRITICAL BUILD RULES:**
1. Work incrementally. ONE section at a time. Test after each.
2. Read the existing dashboard code before changing anything — understand current component structure.
3. The permission matrix data below is the single source of truth for all permission displays.
4. The schema below REPLACES the current schema. The delegation model has been simplified: there is NO "View & Pay" tier. Delegation tiers are now: **View** (read + contact bank) and **PoA** (elevated, scope-dependent). Remove all references to "View & Talk" and "View & Pay" and replace with a single "View" delegation tier.

---

## OVERVIEW: What This Phase Achieves

The prototype currently works well technically, but four problems need solving:

1. **The three views bleed into each other.** Each needs a razor-sharp purpose.
2. **The permission model only covers Accounts.** It needs to cover all 5 banking domains.
3. **ZED/Zanzibar concepts aren't explained.** The prototype demonstrates but doesn't teach.
4. **The "why" is missing.** Non-technical people don't understand what problem this solves.

After this phase, the three views have crystal-clear purposes:

- **Platform Atlas** (`/atlas`) — "Here's what the platform is and why it exists" — Education, concepts, schema, architecture. Shows the SYSTEM, never user-specific data.
- **Scenario Studio** (`/studio`) — "Here's the control panel" — Create data, run scenarios, inspect live data, manage routing modes. The OPERATOR's view.
- **Bank Simulator** (`/simulator`) — "Here's the experience" — Frontend app + backend API integration. The USER/DEVELOPER's view.

---

## GLOBAL: Day/Night Theme Switcher

Add a theme toggle (sun/moon icon) to the top navbar, visible on all pages.

**Light mode (default):**
- White/light grey backgrounds, dark text
- Accent colours per page (indigo for Atlas, emerald for Studio, coral for Simulator)

**Dark mode:**
- Dark backgrounds (`#0F172A` slate-900)
- Light text (`#E2E8F0`)
- Same accent colours but brighter for contrast
- Cards become dark with subtle borders instead of shadows

Use Tailwind `dark:` classes or CSS variables. Store preference in React state (NOT localStorage). Default to light.

---

## GLOBAL: Updated Schema — Simplified Delegation Model + All 5 Domains

**IMPORTANT:** The delegation model has changed. There are now TWO delegation tiers, not three:
- **View** — Can view balances, transactions, documents. Can contact the bank. Cannot transact or manage payees.
- **PoA (Power of Attorney)** — Elevated access, scope-dependent per LPA instrument.

There is NO "View & Pay" tier. Remove `delegate_view_talk` and `delegate_view_pay` from the schema. Replace with a single `delegate_view`.

### Updated Schema (replaces current schema.zed)

```zed
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SHARED DEFINITIONS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

definition user {}
definition flag {}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CAVEATS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// PoA scope — what actions the attorney can perform
caveat poa_scope(action string, allowed_actions list<string>) {
    action in allowed_actions
}

// Delegation validity window — auto-expires delegates
caveat delegation_window(
    request_time timestamp,
    valid_from timestamp,
    valid_until timestamp
) {
    request_time >= valid_from && request_time <= valid_until
}

// Ops consent — ops agent needs explicit customer consent
caveat ops_consent(has_consent bool) {
    has_consent == true
}

// Transaction amount limit
caveat transaction_limit(amount int, max_amount int) {
    amount <= max_amount
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ACCOUNTS DOMAIN
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

definition account {
    // ── Ownership ──
    relation owner: user
    relation holder: user

    // ── Delegation ──
    // View delegate: can view + contact bank. Cannot transact.
    relation delegate_view: user | user with delegation_window

    // Power of Attorney: elevated access, scope-dependent
    relation attorney: user with poa_scope

    // ── Operational ──
    relation ops_agent: user with ops_consent

    // ── State control ──
    relation blocked: flag

    // ── Helper permissions ──
    permission viewer = holder + delegate_view + attorney + ops_agent
    permission writer_base = holder + attorney + ops_agent
    permission is_blocked = blocked

    // ── Read permissions ──
    permission can_view = viewer
    permission can_view_documents = viewer
    permission can_view_payments = viewer

    // ── Write permissions (state-gated) ──
    permission can_transact = writer_base - is_blocked
    permission can_manage_payees = (holder + attorney + ops_agent) - is_blocked
    permission can_cancel_scheduled = (holder + attorney + ops_agent) - is_blocked
    permission can_freeze = (holder + attorney + ops_agent) - is_blocked
    permission can_delegate = holder - is_blocked
    permission can_manage_holders = holder - is_blocked
    permission can_close = holder - is_blocked
    permission can_open_account = holder - is_blocked

    // ── Servicing ──
    permission can_contact_bank = viewer
    permission can_complete_kyc = (attorney + ops_agent) - is_blocked
    permission can_update_profile = attorney - is_blocked
    permission can_configure_notifications = viewer
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// PAYMENTS DOMAIN
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

definition payment {
    relation source_account: account
    relation initiator: user

    permission can_initiate_fps = source_account->can_transact
    permission can_initiate_onus = source_account->can_transact
    permission can_initiate_onme = source_account->can_close
    permission can_setup_payee = source_account->can_manage_payees
    permission can_setup_dd = source_account->can_manage_payees
    permission can_cancel_so = source_account->can_cancel_scheduled
    permission can_cancel_dd = source_account->can_manage_payees
    permission can_modify_limits = source_account->can_freeze
    permission can_approve_3ds = source_account->can_transact
    permission can_view_upcoming = source_account->can_view_payments
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CARDS DOMAIN
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

definition card {
    relation account: account
    relation cardholder: user

    permission can_view_own_card = cardholder
    permission can_view_fp_card = account->can_transact
    permission can_freeze_own_card = cardholder
    permission can_change_pin = cardholder
    permission can_change_controls = (cardholder + account->can_update_profile)
    permission can_report_lost = (cardholder + account->can_freeze)
    permission can_request_replacement = (cardholder + account->can_freeze)
    permission can_set_spending_limits = (cardholder + account->can_update_profile)
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// COMMUNICATIONS DOMAIN
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

definition communication {
    relation account: account
    relation recipient: user

    permission can_view_documents = account->can_view_documents
    permission can_view_security_alerts = account->can_close
    permission can_send_message = account->can_contact_bank
    permission can_initiate_case = account->can_contact_bank
    permission can_configure_notifs = account->can_configure_notifications
    permission can_receive_servicing = account->can_view
    permission can_receive_payment_notifs = account->can_view
    permission can_receive_statement_notifs = account->can_view
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CUSTOMER MANAGEMENT DOMAIN
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

definition customer_profile {
    relation owner: user
    relation managed_account: account

    permission can_view_own_profile = owner
    permission can_update_own_profile = owner
    permission can_view_fp_profile = managed_account->can_update_profile
    permission can_update_fp_profile = managed_account->can_update_profile
    permission can_complete_kyc = managed_account->can_complete_kyc
    permission can_view_kyc_status = managed_account->can_freeze
    permission can_manage_beneficiary = managed_account->can_manage_holders
}
```

**IMPORTANT:** Some cross-definition arrow (`->`) expressions may not validate in SpiceDB. If a permission using `->` fails validation, simplify it by removing the cross-definition reference and using a comment explaining the intent. The prototype needs to work — exact syntax correctness for cross-definition permissions is secondary.

---

## GLOBAL: Full Permission Matrix Data (Updated)

This replaces any previous permission matrix. **5 subject types** (not 6): Owner, Joint Holder, View (delegate), PoA, Ops Agent.

```json
{
  "domains": {
    "ACCOUNTS": {
      "actions": [
        {"name": "View balance & transaction history", "owner": "allow", "joint_holder": "allow", "view": "allow", "poa": "allow", "ops": "conditional", "notes": "Ops: on customer consent"},
        {"name": "View account details (sort code, account number)", "owner": "allow", "joint_holder": "allow", "view": "allow", "poa": "allow", "ops": "conditional", "notes": "Ops: on customer consent"},
        {"name": "Open a new account", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "deny", "ops": "deny", "notes": "PoA: handled via contact centre"},
        {"name": "Close account", "owner": "allow", "joint_holder": "conditional", "view": "deny", "poa": "deny", "ops": "deny", "notes": "Joint: may need both holders"},
        {"name": "Freeze / unfreeze account", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "conditional", "ops": "conditional", "notes": "PoA: depends on scope; Ops: fraud/compliance"},
        {"name": "Add / remove joint holder", "owner": "allow", "joint_holder": "conditional", "view": "deny", "poa": "deny", "ops": "deny", "notes": "Requires consent of all holders"},
        {"name": "Grant delegated access (View)", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "deny", "ops": "deny", "notes": "First Party grants in-app"},
        {"name": "Revoke delegated access", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "deny", "ops": "conditional", "notes": "Ops: on First Party request"},
        {"name": "Switch between own and delegated profiles", "owner": "deny", "joint_holder": "deny", "view": "allow", "poa": "allow", "ops": "deny", "notes": "Delegate-only action"}
      ]
    },
    "PAYMENTS": {
      "actions": [
        {"name": "View upcoming payments", "owner": "allow", "joint_holder": "allow", "view": "allow", "poa": "allow", "ops": "conditional", "notes": ""},
        {"name": "Initiate Faster Payment (FPS)", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "allow", "ops": "conditional", "notes": ""},
        {"name": "Initiate ON_US payment", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "allow", "ops": "conditional", "notes": ""},
        {"name": "Initiate ON_ME payment", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "deny", "ops": "deny", "notes": "Delegate cannot fund via ON_ME"},
        {"name": "Set up new payee", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "allow", "ops": "conditional", "notes": "Only PoA among delegates"},
        {"name": "Set up new Direct Debit", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "allow", "ops": "conditional", "notes": "Only PoA among delegates"},
        {"name": "Cancel Standing Order", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "allow", "ops": "conditional", "notes": ""},
        {"name": "Cancel Direct Debit", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "allow", "ops": "conditional", "notes": "Only PoA among delegates"},
        {"name": "Modify payment limits", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "conditional", "ops": "deny", "notes": "PoA: depends on scope"},
        {"name": "Approve high-value payment (maker-checker)", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "conditional", "ops": "deny", "notes": "Future: both-to-sign for joint"},
        {"name": "Approve 3DS transaction", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "allow", "ops": "deny", "notes": ""}
      ]
    },
    "CARDS": {
      "actions": [
        {"name": "View own card details", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "allow", "ops": "deny", "notes": "Joint: each holder sees own card"},
        {"name": "View First Party card details", "owner": "deny", "joint_holder": "deny", "view": "deny", "poa": "allow", "ops": "deny", "notes": "Only PoA can see First Party card"},
        {"name": "Freeze / unfreeze own card", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "deny", "ops": "deny", "notes": ""},
        {"name": "Change own card PIN", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "deny", "ops": "deny", "notes": "Delegate cannot change PIN"},
        {"name": "Change card controls (online, contactless, intl)", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "allow", "ops": "deny", "notes": "Only PoA among delegates"},
        {"name": "Report card lost / stolen", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "conditional", "ops": "conditional", "notes": ""},
        {"name": "Request replacement card", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "conditional", "ops": "conditional", "notes": "PoA via contact centre"},
        {"name": "Set card spending limits", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "allow", "ops": "deny", "notes": "Only PoA among delegates"}
      ]
    },
    "COMMUNICATIONS": {
      "actions": [
        {"name": "View account documents & statements", "owner": "allow", "joint_holder": "allow", "view": "allow", "poa": "allow", "ops": "conditional", "notes": ""},
        {"name": "View personal security alerts", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "deny", "ops": "deny", "notes": "Personal to individual"},
        {"name": "Send secure message to bank", "owner": "allow", "joint_holder": "allow", "view": "allow", "poa": "allow", "ops": "conditional", "notes": ""},
        {"name": "Initiate a case / complaint", "owner": "allow", "joint_holder": "allow", "view": "allow", "poa": "allow", "ops": "conditional", "notes": ""},
        {"name": "Configure notification preferences", "owner": "allow", "joint_holder": "allow", "view": "allow", "poa": "allow", "ops": "deny", "notes": ""},
        {"name": "Configure spend notification scope", "owner": "deny", "joint_holder": "deny", "view": "allow", "poa": "allow", "ops": "deny", "notes": "All spend / own spend / none"},
        {"name": "Receive servicing notifications", "owner": "allow", "joint_holder": "allow", "view": "allow", "poa": "allow", "ops": "deny", "notes": ""},
        {"name": "Receive DD/SO notifications", "owner": "allow", "joint_holder": "allow", "view": "allow", "poa": "allow", "ops": "deny", "notes": "Both parties notified"},
        {"name": "Receive payment notifications", "owner": "allow", "joint_holder": "allow", "view": "allow", "poa": "allow", "ops": "deny", "notes": "Both parties notified"},
        {"name": "Receive statement-ready notification", "owner": "allow", "joint_holder": "allow", "view": "allow", "poa": "allow", "ops": "deny", "notes": ""}
      ]
    },
    "CUSTOMER_MANAGEMENT": {
      "actions": [
        {"name": "View own profile details", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "deny", "ops": "deny", "notes": "Each person manages own profile"},
        {"name": "Update own contact details", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "deny", "ops": "deny", "notes": ""},
        {"name": "View First Party profile", "owner": "deny", "joint_holder": "deny", "view": "deny", "poa": "conditional", "ops": "conditional", "notes": "PoA: depends on scope"},
        {"name": "Update First Party contact details", "owner": "deny", "joint_holder": "deny", "view": "deny", "poa": "conditional", "ops": "deny", "notes": "PoA only, depends on LPA scope"},
        {"name": "Complete KYC on behalf of First Party", "owner": "deny", "joint_holder": "deny", "view": "deny", "poa": "allow", "ops": "conditional", "notes": ""},
        {"name": "View KYC / identity verification status", "owner": "allow", "joint_holder": "allow", "view": "deny", "poa": "conditional", "ops": "conditional", "notes": "Sensitive — audit logged"},
        {"name": "Manage beneficiary / nominee details", "owner": "allow", "joint_holder": "conditional", "view": "deny", "poa": "conditional", "ops": "deny", "notes": "Joint: may need both; PoA: scope-dependent"},
        {"name": "View vulnerability flags", "owner": "deny", "joint_holder": "deny", "view": "deny", "poa": "deny", "ops": "conditional", "notes": "Ops/internal only"}
      ]
    }
  },
  "state_overrides": [
    {"state": "Active", "description": "Normal operating state", "impact": "Full access as per permission matrix"},
    {"state": "Suspended", "description": "Fraud/compliance hold", "impact": "All parties restricted equally — all writes denied"},
    {"state": "LEFT", "description": "Account closed", "impact": "All access revoked for all parties"},
    {"state": "Suspected Deceased", "description": "Bereavement process", "impact": "Delegates restricted to read-only; survivorship rules for joint"},
    {"state": "Frozen (Fraud)", "description": "Hard freeze", "impact": "No transactions for anyone — all writes denied"},
    {"state": "Dormant", "description": "Account inactive", "impact": "Restricted — reactivation needed"}
  ],
  "subject_types": {
    "Owner": "Sole account holder with full ownership of the account and all linked resources",
    "Joint Holder": "Co-owner with equal access to account and payments; owns their own card independently",
    "View": "Delegated party — can view balances, transactions, documents; can contact bank on behalf of First Party",
    "PoA": "Power of Attorney — elevated access as determined by the PoA instrument scope",
    "Ops Agent": "Internal bank staff — operates on customer consent; restricted by account state"
  },
  "design_notes": [
    "Delegation tiers are: View (read + contact) and PoA (elevated, scope-dependent). No middle tier.",
    "PoA scope varies per instrument — ◐ means check the specific LPA/EPA scope.",
    "Joint Holder has equal access to Owner for account and payment operations. Card access is per-individual.",
    "Ops Agent access is always gated on customer consent or a compliance/fraud trigger.",
    "State overrides take precedence over individual permissions — a frozen account denies all writes regardless of subject type.",
    "Future subject types: Executor, Guardian/Deputy, Mandate, Minor account holder."
  ]
}
```

---

## PLATFORM ATLAS (`/atlas`) — Changes

### Rule: Atlas Shows The SYSTEM, Never User Data

Atlas NEVER shows persona-specific data (James, Sarah, Raj). It shows schema structure, permission rules by subject TYPE, architecture, concepts, and educational content.

### Updated Atlas Grid — 7 Cards

```
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ 💡 Why       │ │ 🏗 Platform  │ │ 📖 ZED       │
│ Entitlements?│ │ Architecture │ │ Concepts     │
│              │ │              │ │ + Glossary   │
│ The problem  │ │ The big      │ │ Building     │
│ we're solving│ │ picture      │ │ blocks       │
└──────────────┘ └──────────────┘ └──────────────┘

┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ 📋 Permissions│ │ 🏦 Banking  │ │ ⚡ Decision  │
│ & Schema     │ │ Scenarios   │ │ Flow         │
│              │ │              │ │              │
│ Rules +      │ │ Real-world  │ │ How apps     │
│ model + code │ │ stories     │ │ get answers  │
└──────────────┘ └──────────────┘ └──────────────┘

┌──────────────┐
│ 🔄 Data      │
│ Lifecycle    │
│              │
│ How data     │
│ gets in/out  │
└──────────────┘
```

### Card 1 (NEW): "Why Entitlements?" — The Problem + Before/After

This is the FIRST card in the grid. The entry point for anyone who doesn't know why this platform exists.

When expanded, show two panels side by side:

**LEFT PANEL: "Today — The Problem"**
Style with a red/warning accent. Content:

> **Every service owns its own permission logic.**
>
> The Payments service hardcodes "only account owners can pay." The Cards service has its own access rules. The Accounts service manages who can view what.
>
> **What goes wrong:**
>
> • When someone gets Power of Attorney, five different teams have to update five different systems manually.
>
> • When a customer dies, the bereavement team has to coordinate across every service to freeze the right things and grant executor access.
>
> • Nobody can answer the question: "Who had access to this account on this date?" There's no single audit trail.
>
> • New products like joint accounts and delegation require months of custom work in every consuming domain.
>
> • Permission logic is duplicated, inconsistent, and untestable.

**RIGHT PANEL: "Tomorrow — With the Entitlements Platform"**
Style with a green/success accent. Content:

> **One service answers all permission questions.**
>
> Every domain — Accounts, Payments, Cards, Communications, Customer Management — asks the same central gateway: "Can this person do this action on this resource?"
>
> **What changes:**
>
> • Delegation and PoA are modelled once and enforced everywhere. A single relationship write grants or revokes access across all domains instantly.
>
> • Bereavement is a state change on the account. One write blocks all transactions for all subjects. No manual coordination.
>
> • Full audit trail — every permission check and every relationship change is logged with who, what, when, and why.
>
> • New domains plug in by calling the gateway. They don't build their own permission logic.
>
> • Permissions are testable. The schema is version-controlled. Changes are safe because permissions are computed, not stored.

### Card 2: Platform Architecture (existing — minor updates)

Keep as-is. Ensure:
- Uses "Customer Journeys" not "Banking Apps"
- Description paragraph is at the TOP, bold, with left-border accent
- Boxes are clickable → navigate to relevant Atlas card

### Card 3 (NEW/EXPANDED): "ZED Concepts + Glossary"

When expanded, shows the 7 ZED concepts as expandable accordions (from Phase 4 v1 — keep that design), PLUS a glossary section at the bottom.

**The 7 concepts (accordion sections):**

1. **Definitions** — "The types of objects in the system"
   - Plain English: "A definition declares what kinds of things exist — users, accounts, cards, flags. It's saying: these are the nouns in our authorization model."
   - Schema example: `definition user {}` / `definition account { ... }`
   - Banking analogy: "Before you can say 'James owns this account,' you need to define what a 'user' is and what an 'account' is."

2. **Relations** — "How objects connect to each other"
   - Plain English: "A relation is a named link between two things. It says what someone IS to a resource — owner, holder, delegate, attorney — not what they can DO."
   - Schema example: `relation owner: user` / `relation delegate_view: user`
   - Banking analogy: "When someone opens a joint account, we record that they ARE a holder. What they can do flows from that relationship automatically."

3. **Permissions** — "What actions are allowed, computed from relations"
   - Plain English: "Permissions are never stored — they're computed on the fly from relations using three operations: union (+) means 'any of these', intersection (&) means 'all of these', exclusion (-) means 'except these'."
   - Schema example: `permission can_transact = writer_base - is_blocked`
   - Banking analogy: "can_transact means: you're a holder, attorney, or ops agent — BUT NOT if the account is blocked. The 'minus' automatically overrides everyone."

4. **Caveats** — "Conditions checked at runtime"
   - Plain English: "A caveat is an 'IF' attached to a relationship. The relationship only counts if the condition is true at the moment you check. Time windows, PoA scope limits, and consent requirements are all caveats."
   - Schema example: `caveat poa_scope(action string, allowed_actions list<string>) { action in allowed_actions }`
   - Banking analogy: "Priya has PoA for Anita — but only for specific actions. The caveat checks: 'Is what Priya is trying to do within her PoA scope?' If not, access is denied even though the relationship exists."

5. **Resources & Subjects** — "The 'what' and the 'who'"
   - Plain English: "Every permission check asks: can this SUBJECT do this action on this RESOURCE? The subject is the person asking. The resource is the thing being protected."
   - Example: "CheckPermission(subject: user:raj, permission: can_view, resource: account:james_current)"
   - Banking analogy: "When Raj opens the banking app, the app asks: 'Can subject Raj VIEW resource James's Current Account?' SpiceDB checks Raj's relationships to that account and computes the answer."

6. **State Overrides** — "Account-level blocks that override everything"
   - Plain English: "When an account is frozen, suspended, or in bereavement, we write a 'blocked' relationship. This overrides ALL write permissions for ALL subjects — even the account owner. It's a safety mechanism."
   - Schema example: `relation blocked: flag` / `permission can_transact = writer_base - is_blocked`
   - Banking analogy: "If James's account is frozen for fraud investigation, even James himself can't make payments. One relationship write blocks everything. One relationship delete unblocks everything."

7. **Consistency (ZedTokens)** — "Preventing stale permission decisions"
   - Plain English: "When a permission changes (e.g., Raj's access is revoked), we need to make sure the very next check reflects that change. ZedTokens are timestamps that guarantee: 'this check is at least as fresh as this change.'"
   - Banking analogy: "If James revokes Raj's delegation at 2:00 PM, and Raj tries to view the account at 2:01 PM, the ZedToken ensures the 2:01 check reflects the 2:00 revocation. No stale access."

**Glossary section (below the 7 concepts):**

A clean two-column table:

| Term | Plain English |
|---|---|
| **First Party** | The account holder. The person whose money it is. |
| **Delegated Party** | Someone authorised to act on behalf of the First Party. |
| **Fine-Grained Authorization (FGA)** | Permission checks at the level of individual actions ("can Raj pay from this account?"), not broad roles ("Raj is a Viewer"). |
| **ReBAC** | Relationship-Based Access Control. Permissions are derived from relationships, not assigned roles. |
| **PEP (Policy Enforcement Point)** | The place in an app or service where the permission check happens. The app asks the question. |
| **PDP (Policy Decision Point)** | The system that answers the question (SpiceDB, via the Permission Gateway). |
| **Caveat** | A runtime condition attached to a relationship. "Allowed IF the PoA scope includes this action." |
| **State Override** | An account-level block (frozen, bereavement) that overrides all individual permissions. |
| **ZedToken** | A consistency marker ensuring permission checks reflect recent changes. |
| **Relation Tuple** | The atomic unit: `account:X#holder@user:Y` — "Y is a holder of X." |
| **Schema** | The rules defining what types exist, how they relate, and how permissions are computed. Written in ZED language. |
| **Exclusion Pattern** | Using minus (-) to remove a set from a permission. How state blocks work: `can_transact = writers - blocked`. |

### Card 4: "Permissions & Schema" (merged — from Phase 4 v1)

Three tabs: **Permission Matrix** | **Schema Visual** | **Schema Code**

**Permission Matrix tab:** Use the UPDATED matrix data above. 5 subject types (Owner, Joint Holder, View, PoA, Ops). Grouped by domain. Include notes column. Include State Overrides section below.

**Schema Visual tab:** Relationship diagram with the simplified model:
- Accounts at top row
- People at bottom row
- Edges: Owner/Holder (solid blue), View delegate (dashed green), Attorney/PoA (dashed orange), Blocked (thick red)
- Permission pyramid below: Holder > Attorney (PoA) > View Delegate
  - Two tiers, not three. The pyramid is simpler now.

**Schema Code tab:** Full updated ZED schema with syntax highlighting.

### Card 5 (NEW): "Banking Scenarios" — Real-World Stories

When expanded, shows 4 scenario cards, each telling a human story with "Today" vs "With Entitlements" versions.

**Scenario A: "Raj helps James while he's travelling"**
> *Today:* James is abroad for 3 months. He needs someone to monitor his account and talk to the bank if issues arise. There's no way to grant this digitally. James would have to call the bank, fill in paper forms, and wait.
>
> *With Entitlements:* James opens his app, grants Raj "View" delegation with a 3-month expiry. Raj can immediately see James's balance and contact the bank on James's behalf. After 3 months, the delegation expires automatically. No manual revocation needed.
>
> **Concepts demonstrated:** Relations, delegation_window caveat, automatic expiry

**Scenario B: "Priya manages her mother Anita's finances"**
> *Today:* Anita is losing capacity. Priya has a Lasting Power of Attorney registered with the Office of the Public Guardian. To use it at the bank, Priya must visit a branch with paper documents. Each service (payments, cards, profile) has to be updated separately. Months of back-and-forth.
>
> *With Entitlements:* Once the PoA is verified, a single relationship is written with the PoA scope caveat. Priya can immediately make payments, set up payees, and manage Anita's profile — but only within the scope defined by the LPA instrument. She can't close the account or do anything outside her scope. Every action is audit-logged.
>
> **Concepts demonstrated:** PoA relation, poa_scope caveat, scope-limited permissions

**Scenario C: "James passes away"**
> *Today:* James's joint account with Sarah and his sole account both need attention. The bereavement team manually contacts multiple systems. There's confusion about what Sarah can still do. Executor access takes weeks to set up across services.
>
> *With Entitlements:* One state change — `blocked@flag:bereavement` — freezes both accounts instantly. All writes denied for everyone. Sarah can still view the joint account balance. After probate, James's holder relationship is removed from the joint account (survivorship), the bereavement block is lifted, and Sarah becomes sole effective holder. For the sole account, an executor is granted limited attorney access.
>
> **Concepts demonstrated:** State overrides, exclusion pattern, relationship lifecycle, survivorship

**Scenario D: "A fraud investigation"**
> *Today:* Suspicious activity on James's account. The fraud team has to coordinate across services to block everything. Some services block faster than others. There's a window where transactions might still go through.
>
> *With Entitlements:* One write — `blocked@flag:frozen` — immediately denies all write operations for everyone, including the account owner. Can_view still works (James can see his balance). When the investigation clears, one delete unblocks everything. The entire freeze and unfreeze is audit-logged with timestamps.
>
> **Concepts demonstrated:** State overrides, immediate effect, audit trail

### Card 6: Decision Flow (simplified — from Phase 4 v1)

One generic animated sequence. NO persona names. Generic labels: "Subject," "Account," "Service."

Keep the Phase 4 v1 spec for this.

### Card 7: Data Lifecycle (unchanged)

Keep as-is from Phase 4 v1.

### Live Data Explorer — REMOVE FROM ATLAS

Remove entirely. It moves to Scenario Studio (see below).

---

## SCENARIO STUDIO (`/studio`) — Changes

### Change 1: Update Scenarios for New Delegation Model

Remove all "View & Talk" and "View & Pay" references. Raj is now a **"View" delegate** (can view + contact bank, cannot transact).

**Updated scenarios:**

1. **"Account Ownership"** — James gets a current account. Owner + holder relations. Basic permission checks. (Concept: definitions, relations, permissions)

2. **"Joint Account"** — James and Sarah open joint account. Both holders. Equal access. LookupSubjects: "who can access this?" (Concept: multiple subjects, same relation)

3. **"View Delegation"** — James grants Raj "View" access. Raj can view and contact bank. Raj CANNOT transact or manage payees. (Concept: delegation tier, permission boundaries)

4. **"View Delegation with Expiry"** — James grants Raj "View" access with a 3-month window. Check within window → allowed. Check after expiry → denied. (Concept: delegation_window caveat, automatic expiry)

5. **"Power of Attorney"** — Priya registered as Anita's PoA with scope: [view, transact, manage_payees, complete_kyc]. Priya can transact (within scope). Priya cannot close account. Priya cannot update profile (not in her scope). (Concept: poa_scope caveat, scope-limited permissions)

6. **"Account Freeze"** — James's account frozen. Even James can't transact. Everyone can still view. Unfreeze restores access. (Concept: state override, exclusion pattern)

7. **"Bereavement"** — James dies. Both accounts blocked. Sarah can view joint account. Survivorship: James removed from joint, Sarah becomes sole holder, block lifted. Executor granted limited access to sole account. (Concept: state transitions, relationship lifecycle)

8. **"Revocation"** — James revokes Raj's View delegation. Immediate permission loss. (Concept: revocation, DeleteRelationships)

### Change 2: Audit Log — Filter + Scroll Fix

Keep Phase 4 v1 spec: write-first filtering, fixed scroll on expand.

### Change 3: Relationship Graph — Expand Fix

Keep Phase 4 v1 spec: SVG resizes to fill expanded panel.

### Change 4: Live Permission Map

Keep Phase 4 v1 spec: per-persona matrix with live SpiceDB calls. Update columns to 5 subject types.

### Change 5: Live Data Explorer — Move Here from Atlas

Keep Phase 4 v1 spec.

### Change 6: Mode Switcher

Keep Phase 4 v1 spec: visible routing mode control at top of Studio.

---

## BANK SIMULATOR (`/simulator`) — Changes

### Change 1: Update for New Delegation Model

- Raj is a **"View" delegate** — he can view and contact bank only
- Remove any "View & Pay" tier references
- Raj's disabled actions should show: "Permission denied — View delegates can view and contact the bank only. Payment and management actions require Holder or PoA status."

### Change 2: Backend Services View (from Phase 4 v1)

Keep the Phase 4 v1 spec for the Backend Services view. Update the service dropdowns to reflect the new 5 subject types and the full 5-domain permission model.

---

## BUILD SEQUENCE

1. **Global: Day/Night theme switcher**
2. **Global: Update schema.zed** — Remove delegate_view_talk/delegate_view_pay, add delegate_view, add all 5 domains. Reload into SpiceDB. Verify schema loads.
3. **Global: Update all existing references** — Search codebase for "view_talk", "view_pay", "View & Talk", "View & Pay" and replace with "view" / "View"
4. **Atlas: Add "Why Entitlements?" card**
5. **Atlas: Expand ZED Concepts + add Glossary**
6. **Atlas: Update Permissions & Schema with full 5-domain matrix** (5 subject types)
7. **Atlas: Add "Banking Scenarios" card**
8. **Atlas: Simplify Decision Flow to one generic sample**
9. **Atlas: Remove Live Data Explorer**
10. **Studio: Update scenarios for new delegation model**
11. **Studio: Add audit log filter + scroll fix**
12. **Studio: Fix relationship graph expand**
13. **Studio: Add Live Permissions + Live Data Explorer + Mode Switcher**
14. **Simulator: Update for new delegation model**
15. **Simulator: Add Backend Services view**
16. **Polish: Consistent theming across all pages in both light/dark modes**

Work through these ONE AT A TIME. Test after each.
