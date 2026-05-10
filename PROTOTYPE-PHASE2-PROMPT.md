# Entitlements Playground — Phase 2 Build Prompt

> Copy everything below the line into Claude Code CLI. This builds on top of the existing working prototype (SpiceDB + Gateway + Banking Services + Dashboard).

---

## Context

You have a working Entitlements Playground prototype with:
- SpiceDB + Postgres running in Docker
- A Python FastAPI Permission Gateway (port 8000)
- Three thin banking services (Accounts 8001, Payments 8002, Cards 8003)
- A React dashboard with an Admin Panel (scenario runner, relationship graph, audit timeline) and a Bank Simulator (persona picker, banking UI, call inspector, gateway panel)

Everything works. Now we're restructuring the UI and adding a major new view.

**BUILD RULE: Do NOT write all code in a single response. Work incrementally. Start with the navigation restructure, then build one Platform Atlas card at a time. Test after each card.**

---

## What's Changing

### 1. Navigation Restructure — Three Separate Pages

The current single-page app with tabs becomes **three full separate pages**, each with its own distinct visual identity. Remove the left sidebar navigation. Replace with a **top-level landing page** that branches into the three views, plus a persistent minimal top navbar on each page to navigate between them.

**Landing Page (`/`)**
A clean, minimal landing with three large clickable cards:

```
┌─────────────────────────────────────────────────────┐
│            ENTITLEMENTS PLAYGROUND                    │
│                                                      │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐   │
│  │  PLATFORM   │ │   SCENARIO  │ │    BANK      │   │
│  │   ATLAS     │ │   STUDIO    │ │  SIMULATOR   │   │
│  │             │ │             │ │              │   │
│  │ Understand  │ │ Set up and  │ │ Experience   │   │
│  │ the six     │ │ walk through│ │ permissions  │   │
│  │ pillars of  │ │ banking     │ │ as a real    │   │
│  │ the platform│ │ scenarios   │ │ bank user    │   │
│  └─────────────┘ └─────────────┘ └─────────────┘   │
│                                                      │
└─────────────────────────────────────────────────────┘
```

Each card has a distinct accent colour:
- **Platform Atlas** → Deep blue/indigo (`#4F46E5`) — analytical, architectural
- **Scenario Studio** → Emerald green (`#059669`) — building, constructing
- **Bank Simulator** → Amber/warm (`#D97706`) — experiential, user-facing

**Top Navbar (on all pages)**
A thin bar with:
- Left: "Entitlements Playground" (clickable → home)
- Right: Three nav links — Atlas | Studio | Simulator — with the active one highlighted in its accent colour

**Key rule:** Each page uses its accent colour for headings, active states, buttons, and borders. This gives each view a distinct feel without being garish. The base theme stays clean (white/light grey backgrounds, dark text).

---

### 2. Scenario Studio (`/studio`) — Formerly "Admin Panel"

Rename the existing Admin Panel to **"Scenario Studio."** Move it to its own full-width page at `/studio`.

Since there's no sidebar eating space, restructure the layout:

```
┌──────────────────────────────────────────────────────┐
│ SCENARIO STUDIO                                       │
│                                                       │
│ ┌─────────────────────────┐ ┌──────────────────────┐ │
│ │   SCENARIO RUNNER       │ │  RELATIONSHIP GRAPH   │ │
│ │                         │ │                       │ │
│ │  [Scenario dropdown]    │ │  (D3 force graph      │ │
│ │                         │ │   — now has more      │ │
│ │  Step 1: ✅ Done        │ │   horizontal space)   │ │
│ │  Step 2: ▶ Current      │ │                       │ │
│ │  Step 3: ○ Pending      │ │                       │ │
│ │                         │ │                       │ │
│ └─────────────────────────┘ └──────────────────────┘ │
│                                                       │
│ ┌──────────────────────────────────────────────────┐ │
│ │   AUDIT TIMELINE                                  │ │
│ │   (full width — more room for detail)             │ │
│ └──────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

All existing functionality stays the same. Just the layout benefits from full-width.

---

### 3. Bank Simulator (`/simulator`) — Formerly "Bank Simulator" Tab

Move to its own full-width page at `/simulator`. Same amber accent colour.

Layout restructure:

```
┌──────────────────────────────────────────────────────┐
│ BANK SIMULATOR                    [Persona: Raj ▼]   │
│                                                       │
│ ┌──────────────────────────────────────────────────┐ │
│ │   BANKING UI                                      │ │
│ │   (Accounts list + account detail + actions)      │ │
│ │   (Now full width — much more space)              │ │
│ └──────────────────────────────────────────────────┘ │
│                                                       │
│ ┌────────────────────────┐ ┌───────────────────────┐ │
│ │  BACKEND CALL INSPECTOR│ │  GATEWAY CONTROL PANEL│ │
│ │  (collapsible)         │ │  (collapsible)        │ │
│ └────────────────────────┘ └───────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

All existing functionality stays the same.

---

### 4. Platform Atlas (`/atlas`) — THE NEW PAGE

This is the main new build. A page with **six cards** in a 3×2 grid. Each card has a title, icon, one-line description, and is clickable to expand into a full interactive view.

```
┌──────────────────────────────────────────────────────┐
│ PLATFORM ATLAS — The Six Pillars                      │
│                                                       │
│ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐     │
│ │ 🏗 Platform │ │ 📋 Permission│ │ 🔷 Schema   │     │
│ │ Architecture│ │    Map      │ │   Explorer  │     │
│ │             │ │             │ │             │     │
│ │ The big     │ │ Who can do  │ │ How         │     │
│ │ picture     │ │ what, where │ │ relationships│    │
│ │             │ │             │ │ are modelled│     │
│ └─────────────┘ └─────────────┘ └─────────────┘     │
│                                                       │
│ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐     │
│ │ ⚡ Decision │ │ 🔄 Data     │ │ 💾 Live     │     │
│ │    Flow     │ │   Lifecycle │ │    Data     │     │
│ │             │ │             │ │             │     │
│ │ How apps    │ │ How perms   │ │ What's in   │     │
│ │ get answers │ │ get in/out  │ │ the system  │     │
│ └─────────────┘ └─────────────┘ └─────────────┘     │
└──────────────────────────────────────────────────────┘
```

Clicking a card opens a **full-screen modal or expands the card to take over the page** (with a back/close button to return to the grid). Do NOT use a separate route per card — keep it as expand/collapse within the Atlas page so navigation stays simple.

---

## Card 1: Platform Architecture — "The Big Picture"

**Purpose:** 30-second overview of the entire platform. The entry point for someone who's never seen this before.

**Visual:** A clean system architecture diagram rendered as an interactive SVG or React component (NOT an image). Six boxes arranged in a logical flow:

```
                    ┌──────────────────┐
                    │   Banking Apps    │
                    │  "Services that   │
                    │  ask permission   │
                    │   questions"      │
                    └────────┬─────────┘
                             │
                             ▼
┌───────────────┐   ┌──────────────────┐   ┌───────────────┐
│ Legacy Systems│◄──│ Permission       │──►│ Audit &       │
│ "Existing     │   │ Gateway          │   │ Compliance    │
│  systems we're│   │ "Single place    │   │ "Who accessed │
│  migrating    │   │  all questions   │   │  what, when"  │
│  from"        │   │  go through"     │   │               │
└───────────────┘   └────────┬─────────┘   └───────────────┘
                             │
                             ▼
┌───────────────┐   ┌──────────────────┐
│ Migration     │◄──│ SpiceDB Engine   │
│ Pipeline      │   │ "The brain that  │
│ "Safe path    │   │  knows all       │
│  from old to  │   │  relationships"  │
│  new"         │   │                  │
└───────────────┘   └────────┬─────────┘
                             │
                             ▼
                    ┌──────────────────┐
                    │ Schema / Model   │
                    │ "Rules defining  │
                    │  what perms      │
                    │  exist"          │
                    └──────────────────┘
```

**Interactive behaviour:**
- Each box is hoverable — on hover, it highlights and shows a 2-3 sentence explanation in a tooltip or side panel.
- Each box is clickable — clicking navigates to the relevant Atlas card:
  - "Banking Apps" → Card 3 (Decision Flow)
  - "Permission Gateway" → Card 3 (Decision Flow)
  - "SpiceDB Engine" → Card 5 (Live Data)
  - "Schema / Model" → Card 2 (Schema Explorer)
  - "Legacy Systems" → Card 4 (Data Lifecycle)
  - "Migration Pipeline" → Card 4 (Data Lifecycle)
  - "Audit & Compliance" → links to Scenario Studio audit timeline
- Arrows between boxes animate on hover to show data flow direction.

**Below the diagram:** A single paragraph of plain-English explanation:
> "The Entitlements Platform answers one question for every service at the bank: 'Can this person do this action on this resource?' Instead of each service having its own permission logic, all permission decisions flow through a central gateway backed by a relationship-based engine. This gives us one source of truth, one audit trail, and the ability to handle complex scenarios like joint accounts, Power of Attorney, and delegated access."

---

## Card 2: Permission Map — "Who Can Do What"

**Purpose:** The visual truth table. One screen that shows every permission for every persona on every account.

**Visual:** A matrix / heatmap table.

**Layout:**
```
Account: [James's Current ▼]  [Joint Account]  [Anita's Savings]
          (tabs across the top — one per account)

                        James    Sarah    Raj      Priya    Edwards
                        Owner    Joint    Delegate Attorney Executor
                                 Holder

View Balance            ✅       —        ✅       ✅       ✅
View Documents          ✅       —        ✅       ✅       ✅
Make Payment            ✅       —        🔴       ✅       🔴
Manage Payees           ✅       —        🔴       ✅       🔴
Cancel Scheduled        ✅       —        🔴       ✅       🔴
Freeze Account          ✅       —        🔴       ✅       🔴
Manage Delegates        ✅       —        🔴       🔴       🔴
Close Account           ✅       —        🔴       🔴       🔴
Contact Bank            ✅       —        ✅       ✅       ✅
Complete KYC            🔴       —        🔴       ✅       🔴
Update Profile          🔴       —        🔴       ✅       🔴
```

(The `—` means the persona has no relationship to that account, so all permissions are ❌)

**Cell styling:**
- ✅ Green background, white checkmark — ALLOW
- 🔴 Red background, white X — DENY
- 🟡 Amber background, "?" — CONDITIONAL (caveat required)
- Grey / `—` — No relationship (not applicable)

**Click behaviour on any cell:**
A popover/side drawer opens showing:
```
Permission: can_transact
Account: James's Current Account
Subject: Raj Patel (Delegate — View & Pay)
Result: ✅ ALLOWED

Why: Raj has a "delegate_view_pay" relationship to this account.
     delegate_view_pay is included in "writer_base."
     writer_base minus account blocks = can_transact.
     Account is not blocked → ALLOWED.

Relationship chain:
  account:james_current#delegate_view_pay@user:raj
  → writer_base (includes delegate_view_pay)
  → can_transact = writer_base - is_blocked
  → is_blocked = (none) → not blocked
  → ALLOW
```

For DENIED cells:
```
Permission: can_manage_payees
Account: James's Current Account
Subject: Raj Patel (Delegate — View & Pay)
Result: 🔴 DENIED

Why: Managing payees requires "holder," "attorney," or "ops_agent" status.
     Raj is a "delegate_view_pay" — this tier cannot manage payees.
     Only account holders and Power of Attorney can set up new payees.

What would need to change:
  Raj would need to be upgraded to Power of Attorney status,
  or James would need to manage payees himself.
```

**CRITICAL:** Every cell is populated by a REAL CheckPermission call to the gateway on page load (or on tab switch). This is not hardcoded. If someone runs a scenario in the Studio that changes relationships, coming back to this map shows the updated state.

**Performance:** Batch the CheckPermission calls. For each account tab, you need (number of personas × number of permissions) checks. That's roughly 5 × 13 = 65 calls per account. Fire them in parallel. Show a brief loading skeleton while they resolve.

---

## Card 3: Schema Explorer — "How Relationships Are Modelled"

**Purpose:** Make the SpiceDB schema understandable without reading ZED code.

**Visual:** Two panels side by side.

**Left panel: Visual schema diagram (default view)**

An entity-relationship style diagram built with React + SVG (or D3):

```
┌──────────┐
│   USER   │──── owns ────────►┌───────────┐
│          │──── holds ───────►│  ACCOUNT   │◄── blocked by ──┌──────┐
│  james   │──── delegate ───►│            │                  │ FLAG │
│  sarah   │    (view&talk)   │ james_curr │                  │      │
│  raj     │──── delegate ───►│ joint_js   │                  │frozen│
│  priya   │    (view&pay)    │ anita_sav  │                  │bereav│
│  anita   │──── attorney ──►│            │                  └──────┘
│  edwards │    (PoA)         └───────────┘
└──────────┘
```

But rendered as a proper interactive diagram:
- **User nodes:** Blue circles with persona name and role label underneath
- **Account nodes:** Green rounded rectangles with account name
- **Flag nodes:** Red diamonds
- **Edges:** Labelled arrows with relationship type, colour-coded by tier:
  - Owner/Holder: solid dark blue
  - View & Talk: dashed light blue
  - View & Pay: dashed purple
  - Attorney/PoA: dashed orange
  - Blocked: thick red

**Below the diagram:** A "Permission Computation" visual showing how permissions are built from relationships:

```
PERMISSIONS PYRAMID

┌─────────────────────────────────────────┐
│              HOLDER                       │
│   can_close, can_delegate,               │
│   can_manage_holders, can_manage_payees, │
│   can_transact, can_view, ...            │
├─────────────────────────────────────────┤
│         ATTORNEY (PoA)                    │
│   can_update_profile, can_complete_kyc,  │
│   can_manage_payees, can_transact,       │
│   can_view (scope-dependent)             │
├─────────────────────────────────────────┤
│       DELEGATE — VIEW & PAY              │
│   can_transact, can_cancel_scheduled,    │
│   can_complete_kyc, can_view             │
├─────────────────────────────────────────┤
│       DELEGATE — VIEW & TALK             │
│   can_view, can_contact_bank,            │
│   can_configure_notifications            │
└─────────────────────────────────────────┘

  ❌ STATE BLOCKS override all write permissions
     (frozen, suspended, bereavement)
```

**Right panel: Raw schema (toggle)**
The actual ZED schema code with syntax highlighting. Show it in a code block with a monospace font. Include a "Copy" button.

**Default:** Left panel (visual) is shown. A toggle at the top switches between "Visual" and "Technical" views.

---

## Card 4: Decision Flow — "How Apps Get Answers"

**Purpose:** Show exactly how a permission check flows through the system, step by step.

**Visual:** An animated sequence diagram.

**Layout:**
```
Scenario: [Raj tries to make a payment ▼]     [▶ Play]  [⟲ Reset]

┌────────┐  ┌──────────┐  ┌─────────┐  ┌────────┐  ┌───────┐
│  User  │  │ Banking  │  │ Gateway │  │SpiceDB │  │ Audit │
│  (Raj) │  │  App     │  │         │  │        │  │  Log  │
└───┬────┘  └────┬─────┘  └────┬────┘  └───┬────┘  └───┬───┘
    │            │              │            │           │
    │─ Tap ─────►│              │            │           │
    │ "Pay £50"  │              │            │           │
    │            │── Can Raj ──►│            │           │
    │            │   pay from   │            │           │
    │            │   James's    │            │           │
    │            │   account?   │            │           │
    │            │              │── Check ──►│           │
    │            │              │  can_      │           │
    │            │              │  transact  │           │
    │            │              │            │── log ───►│
    │            │              │◄── DENY ──│           │
    │            │◄── DENY ────│            │           │
    │◄── "You ──│              │            │           │
    │  don't     │              │            │           │
    │  have      │              │            │           │
    │  perm"     │              │            │           │
```

**Animation behaviour:**
- Each arrow animates from left to right (or right to left for responses) with a brief pause at each column.
- As each step activates, a **narrative box** below the diagram updates with plain-English explanation:
  - Step 1: "Raj opens the banking app and taps 'Make Payment' for £50 from James's Current Account."
  - Step 2: "The Payments Service asks the Permission Gateway: 'Can user:raj perform can_transact on account:james_current?'"
  - Step 3: "The Gateway routes this to SpiceDB (SpiceDB is authoritative for this permission)."
  - Step 4: "SpiceDB evaluates: Raj is a delegate_view_talk. That's not in the writer_base group. Result: DENY."
  - Step 5: "The denial is logged in the audit trail with full context."
  - Step 6: "Raj sees: 'You don't have permission to make payments. Your access tier (View & Talk) covers viewing and contacting the bank only.'"

**Scenario dropdown options:**
1. "Raj tries to make a payment (View & Talk → DENY)"
2. "James makes a payment (Owner → ALLOW)"
3. "Priya makes a payment via PoA (Attorney → ALLOW with caveat)"
4. "Payment on frozen account (Owner → DENY due to state block)"
5. "Shadow mode: Raj after revocation (SpiceDB DENY vs Legacy ALLOW → DISAGREEMENT)"
6. "Sarah views joint account (Joint Holder → ALLOW)"

Each scenario is pre-scripted with the exact steps, API calls, and narrative. The animation plays through automatically when you hit Play, or you can click through step-by-step.

**"See this live" button:** Opens the Bank Simulator in a new tab, pre-loaded with the relevant persona and account.

---

## Card 5: Data Lifecycle — "How Permissions Get In and Out"

**Purpose:** Explain the write path — how relationships are created, updated, and deleted.

**Visual:** A horizontal pipeline diagram with two tracks, plus a CRUD operation strip below.

**Top section: Two pipeline tracks**

```
TRACK 1: NEW CAPABILITIES (Direct Path)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ┌──────────────┐      ┌──────────────┐      ┌──────────┐
  │   Business   │ ───► │ Entitlements │ ───► │  SpiceDB │
  │    Event     │      │   Service    │      │          │
  │              │      │              │      │          │
  │ "James grants│      │ Validates &  │      │ Stores   │
  │  Raj View &  │      │ translates   │      │ relation │
  │  Talk access"│      │ to relations │      │ tuple    │
  └──────────────┘      └──────────────┘      └──────────┘

  Label: "For new features (delegation, PoA) — direct writes, no legacy"


TRACK 2: MIGRATION (Sync Path)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ┌──────────────┐      ┌──────────────┐      ┌──────────┐
  │   Legacy     │ ───► │  Ingestion   │ ───► │  SpiceDB │
  │   System     │      │  Pipeline    │      │          │
  │              │      │              │      │          │
  │ "Accounts DB │      │ Events →     │      │ Mirrors  │
  │  has owner   │      │ relationship │      │ legacy   │
  │  records"    │      │ translations │      │ state    │
  └──────────────┘      └──────────────┘      └──────────┘
                                                    │
                              ┌──────────────┐      │
                              │Reconciliation│◄─────┘
                              │              │
                              │ "Do SpiceDB  │──── compares ────► Legacy
                              │  and legacy  │
                              │  agree?"     │
                              └──────────────┘

  Label: "For existing permissions — sync, verify, then cut over"
```

Render these as clean, animated SVG/React diagrams. Arrows should pulse/animate to show data flow direction.

**Bottom section: CRUD Operation Strip**

Four cards in a row, each representing a lifecycle operation:

```
┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  ➕ CREATE    │  │  👁 READ     │  │  ✏️ UPDATE   │  │  🗑 DELETE   │
│              │  │              │  │              │  │              │
│ "Grant Raj   │  │ "Who has     │  │ "Upgrade Raj │  │ "Revoke Raj's│
│  View & Talk │  │  access to   │  │  to View &   │  │  access"     │
│  access"     │  │  James's     │  │  Pay"        │  │              │
│              │  │  account?"   │  │              │  │              │
│ [Run ▶]      │  │ [Run ▶]      │  │ [Run ▶]      │  │ [Run ▶]      │
└──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘
```

Clicking "Run" on any card:
1. Executes the actual API call against the gateway
2. Shows the request/response in a slide-out panel
3. Shows a brief animation on the pipeline diagram above (the relevant track lights up)
4. Updates a "Result" area below the card with what happened

**"See this live" button:** Links to the Scenario Studio, pre-selecting Scenario 3 (Delegation) which walks through create → update → delete.

---

## Card 6: Live Data Explorer — "What's in the System Right Now"

**Purpose:** Show the current state of all relationships in SpiceDB in a human-readable way.

**Visual:** An account-centric browser — NOT a raw tuple dump.

**Layout:**

```
┌──────────────────────────────────────────────────────┐
│  LIVE DATA EXPLORER                                   │
│                                                       │
│  Account: [All Accounts ▼]     [🔄 Refresh]          │
│                                                       │
│  ┌────────────────────────────────────────────────┐  │
│  │ 💰 James's Current Account (james_current)      │  │
│  │ Status: ● Active                                │  │
│  │                                                  │  │
│  │ OWNERSHIP                                        │  │
│  │ ├── 👤 James Carter — Owner, Holder              │  │
│  │                                                  │  │
│  │ DELEGATES                                        │  │
│  │ ├── 👤 Raj Patel — View & Pay                    │  │
│  │ │   └── (no expiry)                              │  │
│  │                                                  │  │
│  │ ATTORNEYS                                        │  │
│  │ └── (none)                                       │  │
│  │                                                  │  │
│  │ RECENT CHANGES                                   │  │
│  │ ├── 2 min ago: Raj granted View & Talk           │  │
│  │ ├── 1 min ago: Raj upgraded to View & Pay        │  │
│  │                                                  │  │
│  │ [Show raw relationships ▼]                       │  │
│  │  account:james_current#owner@user:james           │  │
│  │  account:james_current#holder@user:james          │  │
│  │  account:james_current#delegate_view_pay@user:raj │  │
│  └────────────────────────────────────────────────┘  │
│                                                       │
│  ┌────────────────────────────────────────────────┐  │
│  │ 💰 Joint Account (joint_js)                      │  │
│  │ Status: ● Active                                │  │
│  │                                                  │  │
│  │ OWNERSHIP                                        │  │
│  │ ├── 👤 James Carter — Owner, Holder              │  │
│  │ ├── 👤 Sarah Mitchell — Holder                   │  │
│  │                                                  │  │
│  │ DELEGATES                                        │  │
│  │ └── (none)                                       │  │
│  │                                                  │  │
│  │ ...                                              │  │
│  └────────────────────────────────────────────────┘  │
│                                                       │
│  ┌────────────────────────────────────────────────┐  │
│  │ 💰 Anita's Savings (anita_savings)               │  │
│  │ Status: ● Active                                │  │
│  │                                                  │  │
│  │ OWNERSHIP                                        │  │
│  │ ├── 👤 Anita Sharma — Owner, Holder              │  │
│  │                                                  │  │
│  │ ATTORNEYS                                        │  │
│  │ ├── 👤 Priya Sharma — Power of Attorney          │  │
│  │ │   └── Scope: view, transact, manage_payees,   │  │
│  │ │       complete_kyc                             │  │
│  │                                                  │  │
│  │ ...                                              │  │
│  └────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────┘
```

**How it works:**
- On load, calls `GET /api/relationships` on the gateway (which calls ReadRelationships on SpiceDB) to fetch ALL relationships
- Groups them by account
- Renders each account as an expandable card
- Determines account status by checking for `blocked` relationships (frozen → red badge, bereavement → grey badge, etc.)
- "Recent Changes" pulls from the audit log API

**"Show raw relationships" toggle:** At the bottom of each account card, collapsed by default. Expands to show the actual SpiceDB tuples in monospace font.

**Refresh button:** Re-fetches all relationships. Useful after running scenarios in the Studio.

**Person-centric view toggle:** A toggle at the top switches from "By Account" to "By Person." In person view:

```
👤 Raj Patel
├── james_current — Delegate (View & Pay)
│   Permissions: can_view ✅, can_transact ✅, can_manage_payees ❌, ...
```

This calls LookupResources for each persona and shows what they can access.

---

## Gateway API Additions

The existing gateway API needs a few new endpoints to support the Atlas cards:

```python
# Batch permission check — for the Permission Map
# Checks multiple permissions for multiple subjects on a resource in one call
POST /api/check/batch
Body: {
    "resource": "account:james_current",
    "subjects": ["user:james", "user:sarah", "user:raj", "user:priya", "user:edwards"],
    "permissions": ["can_view", "can_transact", "can_manage_payees", "can_freeze",
                     "can_delegate", "can_close", "can_contact_bank", "can_complete_kyc",
                     "can_update_profile", "can_view_documents", "can_view_payments",
                     "can_cancel_scheduled", "can_manage_holders", "can_configure_notifications"]
}
Response: {
    "results": {
        "user:james": {
            "can_view": "ALLOW",
            "can_transact": "ALLOW",
            ...
        },
        "user:raj": {
            "can_view": "ALLOW",
            "can_transact": "DENY",
            ...
        }
    }
}

# Get current schema — for Schema Explorer
GET /api/schema
Response: {
    "schema_text": "definition user {} ..."
}

# Get all relationships grouped by account — for Live Data Explorer
GET /api/relationships/by-account
Response: {
    "accounts": {
        "james_current": {
            "owners": [{"user": "james"}],
            "holders": [{"user": "james"}],
            "delegates": [{"user": "raj", "tier": "view_pay", "caveat": null}],
            "attorneys": [],
            "blocked": [],
            "recent_changes": [...]
        },
        ...
    }
}

# Execute a data lifecycle operation — for Data Lifecycle card
POST /api/lifecycle/demo
Body: {
    "operation": "create|read|update|delete",
    "scenario": "grant_raj_view_talk|lookup_access|upgrade_raj|revoke_raj"
}
Response: {
    "steps": [
        {"action": "WriteRelationships", "detail": "account:james_current#delegate_view_talk@user:raj", "result": "success"},
        ...
    ],
    "narrative": "Raj has been granted View & Talk access to James's Current Account."
}
```

---

## Decision Flow — Pre-scripted Scenarios

Each scenario in the Decision Flow card needs exact step data. Here are the six scenarios:

### Scenario 1: "Raj tries to make a payment (DENY)"
```json
{
    "title": "Raj tries to make a payment",
    "outcome": "DENY",
    "steps": [
        {"from": "user", "to": "app", "label": "Tap 'Pay £50'", "narrative": "Raj opens the app and tries to pay £50 from James's Current Account."},
        {"from": "app", "to": "gateway", "label": "CheckPermission: can_transact", "narrative": "The Payments Service asks the Gateway: 'Can user:raj do can_transact on account:james_current?'"},
        {"from": "gateway", "to": "spicedb", "label": "Evaluate relationships", "narrative": "The Gateway routes to SpiceDB. SpiceDB checks: Raj is delegate_view_talk → not in writer_base."},
        {"from": "spicedb", "to": "gateway", "label": "DENY", "narrative": "SpiceDB returns DENY. View & Talk delegates cannot transact."},
        {"from": "gateway", "to": "audit", "label": "Log check", "narrative": "The denial is logged with full context: subject, resource, permission, result, timestamp."},
        {"from": "gateway", "to": "app", "label": "DENY + reason", "narrative": "The Gateway returns DENY to the Payments Service with the reason."},
        {"from": "app", "to": "user", "label": "Permission denied", "narrative": "Raj sees: 'You don't have permission to make payments. Your access tier (View & Talk) covers viewing and contacting the bank only.'"}
    ]
}
```

### Scenario 2: "James makes a payment (ALLOW)"
```json
{
    "title": "James makes a payment",
    "outcome": "ALLOW",
    "steps": [
        {"from": "user", "to": "app", "label": "Tap 'Pay £200'", "narrative": "James pays £200 from his Current Account."},
        {"from": "app", "to": "gateway", "label": "CheckPermission: can_transact", "narrative": "The Payments Service asks: 'Can user:james do can_transact on account:james_current?'"},
        {"from": "gateway", "to": "spicedb", "label": "Evaluate relationships", "narrative": "SpiceDB checks: James is holder → holder is in writer_base → account not blocked."},
        {"from": "spicedb", "to": "gateway", "label": "ALLOW", "narrative": "SpiceDB returns ALLOW. Account holders have full transaction permissions."},
        {"from": "gateway", "to": "audit", "label": "Log check", "narrative": "The approval is logged in the audit trail."},
        {"from": "gateway", "to": "app", "label": "ALLOW", "narrative": "The Gateway returns ALLOW."},
        {"from": "app", "to": "user", "label": "Payment sent ✅", "narrative": "James sees: 'Payment of £200 sent successfully.'"}
    ]
}
```

### Scenario 3: "Priya makes a payment via PoA (ALLOW with caveat)"
```json
{
    "title": "Priya makes a PoA payment",
    "outcome": "ALLOW (conditional)",
    "steps": [
        {"from": "user", "to": "app", "label": "Tap 'Pay £100'", "narrative": "Priya (PoA for Anita) pays £100 from Anita's Savings Account."},
        {"from": "app", "to": "gateway", "label": "CheckPermission: can_transact + caveat context", "narrative": "The service asks: 'Can user:priya do can_transact on account:anita_savings?' with context: action='transact', allowed_actions=[view, transact, manage_payees, complete_kyc]."},
        {"from": "gateway", "to": "spicedb", "label": "Evaluate + caveat check", "narrative": "SpiceDB checks: Priya is attorney → attorney is in writer_base → evaluates poa_scope caveat: is 'transact' in allowed_actions? Yes."},
        {"from": "spicedb", "to": "gateway", "label": "ALLOW", "narrative": "SpiceDB returns ALLOW. The PoA scope includes transaction authority."},
        {"from": "gateway", "to": "audit", "label": "Log (with caveat detail)", "narrative": "Logged with caveat evaluation detail: poa_scope satisfied."},
        {"from": "gateway", "to": "app", "label": "ALLOW", "narrative": "The Gateway returns ALLOW."},
        {"from": "app", "to": "user", "label": "Payment sent ✅", "narrative": "Priya sees: 'Payment of £100 sent from Anita's account.'"}
    ]
}
```

### Scenario 4: "Payment on frozen account (DENY due to state block)"
```json
{
    "title": "Payment on frozen account",
    "outcome": "DENY (state block)",
    "steps": [
        {"from": "user", "to": "app", "label": "Tap 'Pay £50'", "narrative": "James tries to pay £50 from his Current Account, which has been frozen for investigation."},
        {"from": "app", "to": "gateway", "label": "CheckPermission: can_transact", "narrative": "The Payments Service asks: 'Can user:james do can_transact on account:james_current?'"},
        {"from": "gateway", "to": "spicedb", "label": "Evaluate relationships", "narrative": "SpiceDB checks: James is holder → holder is in writer_base → BUT account has blocked@flag:frozen → is_blocked is TRUE."},
        {"from": "spicedb", "to": "gateway", "label": "DENY", "narrative": "SpiceDB returns DENY. can_transact = writer_base - is_blocked. The account is blocked, so ALL write permissions are denied for everyone."},
        {"from": "gateway", "to": "audit", "label": "Log (state block)", "narrative": "Logged with reason: state block (frozen). Even the account owner is denied."},
        {"from": "gateway", "to": "app", "label": "DENY + reason", "narrative": "The Gateway returns DENY."},
        {"from": "app", "to": "user", "label": "Account frozen", "narrative": "James sees: 'This account is currently frozen. Transactions are temporarily suspended.'"}
    ]
}
```

### Scenario 5: "Shadow mode disagreement"
```json
{
    "title": "Shadow mode: SpiceDB vs Legacy disagreement",
    "outcome": "ALLOW (Legacy) / DENY (SpiceDB) — DISAGREEMENT",
    "steps": [
        {"from": "user", "to": "app", "label": "Tap 'View Account'", "narrative": "Raj (whose access was revoked) tries to view James's account. The Gateway is in SHADOW MODE for can_view."},
        {"from": "app", "to": "gateway", "label": "CheckPermission: can_view", "narrative": "The service asks: 'Can user:raj do can_view on account:james_current?'"},
        {"from": "gateway", "to": "spicedb", "label": "Check (parallel)", "narrative": "Gateway calls SpiceDB: Raj has no relationships → DENY."},
        {"from": "gateway", "to": "legacy", "label": "Check (parallel)", "narrative": "Gateway calls Legacy system: Legacy still has stale record showing Raj has access → ALLOW."},
        {"from": "gateway", "to": "audit", "label": "⚠️ DISAGREEMENT", "narrative": "Gateway logs: SpiceDB says DENY, Legacy says ALLOW. Disagreement flagged! This means the legacy system has stale data — Raj's revocation wasn't synced."},
        {"from": "gateway", "to": "app", "label": "ALLOW (Legacy wins)", "narrative": "In shadow mode, Legacy is authoritative. The Gateway returns ALLOW. But the disagreement is recorded for investigation."},
        {"from": "app", "to": "user", "label": "Account visible", "narrative": "Raj can still see the account — but the disagreement has been flagged. Once we switch to SpiceDB-authoritative mode, this stale access would be correctly denied."}
    ]
}
```

For scenario 5, the sequence diagram should show an additional "Legacy" column between Gateway and Audit, and both the SpiceDB and Legacy calls should animate in parallel (simultaneously) to emphasize the dual-evaluation.

### Scenario 6: "Sarah views joint account (ALLOW)"
```json
{
    "title": "Sarah views joint account",
    "outcome": "ALLOW",
    "steps": [
        {"from": "user", "to": "app", "label": "Open app", "narrative": "Sarah opens the banking app. The Digital Channel needs to know which accounts to show her."},
        {"from": "app", "to": "gateway", "label": "LookupResources: can_view", "narrative": "The Accounts Service asks: 'Which accounts of type account can user:sarah view?'"},
        {"from": "gateway", "to": "spicedb", "label": "Lookup", "narrative": "SpiceDB evaluates: Sarah is holder of joint_js → holder is in viewer → can_view includes viewer → return joint_js."},
        {"from": "spicedb", "to": "gateway", "label": "[joint_js]", "narrative": "SpiceDB returns the list: [account:joint_js]. Sarah can only see the joint account — not James's sole account."},
        {"from": "gateway", "to": "audit", "label": "Log lookup", "narrative": "Logged: LookupResources for sarah returned 1 account."},
        {"from": "gateway", "to": "app", "label": "[joint_js]", "narrative": "The Gateway returns the account list to the Accounts Service."},
        {"from": "app", "to": "user", "label": "Show joint account", "narrative": "Sarah sees only the Joint Account on her dashboard. James's sole account is not visible — she has no relationship to it."}
    ]
}
```

---

## Styling & Polish

**Fonts:**
- Headings: Inter or system sans-serif, semibold
- Body: Inter or system sans-serif, regular
- Code/tuples: JetBrains Mono or Fira Code

**Animations:**
- Cards on Atlas grid: subtle hover scale (1.02) + shadow lift
- Card expansion: smooth slide/grow animation (300ms ease)
- Decision Flow arrows: animated dash-offset (CSS) for flowing effect
- Permission Map cells: brief colour pulse on load as results arrive
- Pipeline diagrams: pulsing arrows to show data flow

**Responsiveness:**
- Atlas grid: 3 columns on desktop, 2 on tablet, 1 on mobile
- All expanded cards: full width with scroll

**Loading states:**
- Permission Map: skeleton cells that fill in as CheckPermission results arrive
- Live Data: skeleton cards that populate

---

## Build Sequence

1. **Navigation restructure** — Landing page, top navbar, three routes (`/atlas`, `/studio`, `/simulator`). Move existing Admin Panel and Bank Simulator into their new routes. Verify everything still works.
2. **Atlas page — grid layout** — The six cards in their grid, clickable to expand/collapse. Placeholder content in each.
3. **Card 1: Platform Architecture** — The interactive SVG diagram with hover/click behaviour.
4. **Card 2: Permission Map** — The matrix, batch permission checks, cell click popovers.
5. **Card 3: Schema Explorer** — Visual diagram + raw schema toggle.
6. **Card 4: Decision Flow** — Sequence diagram animation with all 6 pre-scripted scenarios.
7. **Card 5: Data Lifecycle** — Pipeline diagrams + CRUD operation strip.
8. **Card 6: Live Data Explorer** — Account-centric relationship browser.
9. **Gateway API additions** — Batch check, schema endpoint, grouped relationships endpoint, lifecycle demo endpoint.
10. **Polish** — Animations, loading states, cross-linking between Atlas cards and other pages.

**Note:** Step 9 (API additions) should be built as needed alongside the cards that require them, not all at once at the end. Build Card 2 and its batch API together, etc.
