# Entitlements Playground — Phase 3: Polish & Improvements

> Copy everything below the line into Claude Code CLI. Read the existing codebase first before making changes.

---

**CRITICAL: Work incrementally. ONE change at a time. Test after each change. Follow the numbered order below.**

There are 8 improvements to make across the Bank Simulator, Scenario Studio, and Platform Atlas. Do them in order.

---

## 1. Bank Simulator — Monzo-Style Theme + Single User Login

### Theme Overhaul
Restyle the Bank Simulator page to look like the **Monzo web app** aesthetic:
- **Hot coral/salmon accent colour** (`#FF5B67` or similar Monzo coral) instead of the current amber
- **Dark navy background** (`#14233C`) for the main banking area
- **White cards** with rounded corners (16px border-radius) floating on the dark background
- **Clean, bold typography** — large balance numbers, clear hierarchy
- Account cards should look like modern fintech — not a data table. Think: large balance at the top, transaction list below, action buttons as rounded pills
- Use subtle shadows and generous whitespace
- Transactions list (even if dummy data) should look like real Monzo transactions — merchant name, icon/emoji, amount, date

### Persona Selection — Login Screen, Not Dropdown
Remove the dropdown persona picker from the top bar. Instead, when the user navigates to `/simulator`, show a **login screen first**:

```
┌──────────────────────────────────────────────────────┐
│                                                       │
│              🏦 Lara Bank                             │
│                                                       │
│         Who would you like to log in as?              │
│                                                       │
│   ┌─────────┐  ┌─────────┐  ┌─────────┐             │
│   │  👤      │  │  👤      │  │  👤      │             │
│   │  James   │  │  Sarah   │  │  Raj     │             │
│   │  Carter  │  │  Mitchell│  │  Patel   │             │
│   │          │  │          │  │          │             │
│   │  Account │  │  Joint   │  │ Delegate │             │
│   │  Owner   │  │  Holder  │  │View&Talk │             │
│   └─────────┘  └─────────┘  └─────────┘             │
│                                                       │
│   ┌─────────┐  ┌─────────┐  ┌─────────┐             │
│   │  👤      │  │  👤      │  │  👤      │             │
│   │  Priya   │  │  Anita   │  │  Mr.     │             │
│   │  Sharma  │  │  Sharma  │  │ Edwards  │             │
│   │          │  │          │  │          │             │
│   │  PoA     │  │  Account │  │ Executor │             │
│   │ Attorney │  │  Holder  │  │          │             │
│   └─────────┘  └─────────┘  └─────────┘             │
│                                                       │
└──────────────────────────────────────────────────────┘
```

When a persona card is clicked:
- Brief "logging in" animation (Monzo-style loading spinner)
- Transition to the banking UI showing ONLY that persona's view
- A small avatar + name in the top-right corner with a "Switch user" or "Log out" button that returns to the login screen

This way, when demoing, you say "Let's log in as Raj and see what he can access" — it feels like a real bank app, not a debug tool.

---

## 2. Gateway Control Panel — Move to Scenario Studio

Remove the Gateway Control Panel (the routing toggle switches: SpiceDB / Shadow / Legacy per permission) from the Bank Simulator page.

Move it to the **Scenario Studio** page (`/studio`). Place it as a collapsible panel below the Audit Timeline:

```
┌──────────────────────────────────────────────────────┐
│ SCENARIO STUDIO                                       │
│                                                       │
│ ┌───────────────────────┐ ┌────────────────────────┐ │
│ │   SCENARIO RUNNER     │ │  RELATIONSHIP GRAPH     │ │
│ └───────────────────────┘ └────────────────────────┘ │
│                                                       │
│ ┌──────────────────────────────────────────────────┐ │
│ │   AUDIT TIMELINE                                  │ │
│ └──────────────────────────────────────────────────┘ │
│                                                       │
│ ┌──────────────────────────────────────────────────┐ │
│ │   ⚙️ GATEWAY CONTROL PANEL            [▼ expand] │ │
│ │   Toggle permission routing modes                 │ │
│ └──────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

The Gateway Control Panel is an admin/configuration concept — it doesn't belong in the user-facing bank simulator. The Studio is where you configure and control the platform.

---

## 3. Relationship Graph — Visual Overhaul + Maximize/Minimize All Panels

### Relationship Graph Improvements (Scenario Studio)

The current D3 force-directed graph is hard to read. Replace it with a **structured layout** — NOT a physics simulation. Use a **hierarchical/layered layout**:

```
                    ACCOUNTS (top row)
        ┌──────────┐  ┌──────────┐  ┌──────────┐
        │ james_   │  │ joint_   │  │ anita_   │
        │ current  │  │ js       │  │ savings  │
        └────┬─────┘  └────┬─────┘  └────┬─────┘
             │              │              │
    ─────────┼──────────────┼──────────────┼─────────
             │              │              │
                    PEOPLE (bottom row)
        ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐
        │James │ │Sarah │ │ Raj  │ │Priya │ │Anita │
        └──────┘ └──────┘ └──────┘ └──────┘ └──────┘
```

Edges between people and accounts, coloured and labelled by relationship type:
- **Owner/Holder:** Solid thick blue line, label "Owner" or "Holder"
- **View & Talk:** Dashed green line, label "View & Talk"
- **View & Pay:** Dashed purple line, label "View & Pay"
- **Attorney (PoA):** Dashed orange line, label "PoA"
- **Blocked:** Thick red line from a red "Frozen"/"Bereavement" badge on the account

State badges appear ON the account node (e.g., a red "FROZEN" tag or grey "BEREAVEMENT" tag).

Use **D3 with a fixed/computed layout** (not force simulation). Position accounts in a row at the top, people in a row at the bottom. Edges are curved arcs between them. This is predictable, readable, and doesn't jiggle around.

Animate changes: when a scenario step adds a relationship, the new edge draws in with a green highlight. When a relationship is removed, the edge flashes red and fades out.

### Maximize/Minimize for ALL Panels in Scenario Studio

Add a **maximize button** (⛶ or ↗️ icon) to the top-right corner of EVERY panel in the Scenario Studio:
- Scenario Runner
- Relationship Graph
- Audit Timeline
- Gateway Control Panel

When clicked, the panel expands to **full screen** (overlay on top of everything else, with a close/minimize button to return). This lets the presenter zoom into any single panel during a demo.

Also apply the same maximize/minimize to the **Backend Call Inspector** in the Bank Simulator.

---

## 4. Atlas — Relationship Graph & Sequence Diagram Polish

### Schema Explorer (Card 3 in Atlas) — Relationship Diagram

Apply the **same structured layout** from improvement #3 to the Schema Explorer's visual diagram. It should look identical in style — accounts on top, people on bottom, coloured edges by relationship type. But since this is the Atlas version, it should also show the **permission pyramid** below it (the concentric tiers: Holder > Attorney > View & Pay > View & Talk).

Use clean, professional styling:
- Rounded node shapes with subtle drop shadows
- Clear labels with good typography (not tiny text crammed into circles)
- A legend in the corner explaining the colours and line styles

### Decision Flow (Card 4 in Atlas) — Sequence Diagram

The sequence diagram animation needs polish:

- **Columns:** Render each actor (User, Banking App, Gateway, SpiceDB, Audit, Legacy) as a **card at the top** with an icon and name, with a vertical dashed lifeline extending down
- **Messages:** Animate as **coloured pills/badges** that slide along the lifelines:
  - Request messages: Blue pills sliding right →
  - Response ALLOW: Green pills sliding left ←
  - Response DENY: Red pills sliding left ←
  - Disagreement: Amber pulsing pill
- **Active step highlight:** The current step's narrative box should be highlighted with a left border accent. Previous steps are greyed slightly. Future steps are hidden until reached.
- **Step counter:** Show "Step 3 of 7" with small progress dots
- **Auto-play vs manual:** Two modes — "Auto" plays through with 2-second pauses between steps. "Manual" shows forward/back arrows to step through.

Make the whole thing feel like a polished explainer animation, not a developer sequence diagram.

---

## 5. Atlas — Permission Map: Domain Categories

In the Permission Map (Card 2), group the permission rows by banking domain instead of listing them flat. Add section headers:

```
Account: [James's Current ▼]

                        James    Sarah    Raj      Priya    Edwards

ACCOUNT OPERATIONS
  View Balance          ✅       —        ✅       ✅       ✅
  View Documents        ✅       —        ✅       ✅       ✅
  Freeze Account        ✅       —        🔴       ✅       🔴
  Close Account         ✅       —        🔴       🔴       🔴
  Manage Holders        ✅       —        🔴       🔴       🔴

PAYMENTS
  Make Payment          ✅       —        🔴       ✅       🔴
  Manage Payees         ✅       —        🔴       ✅       🔴
  Cancel Scheduled      ✅       —        🔴       ✅       🔴
  View Payments         ✅       —        ✅       ✅       ✅

DELEGATION
  Manage Delegates      ✅       —        🔴       🔴       🔴

SERVICING
  Contact Bank          ✅       —        ✅       ✅       ✅
  Complete KYC          🔴       —        🔴       ✅       🔴
  Update Profile        🔴       —        🔴       ✅       🔴
  Configure Notifs      ✅       —        ✅       ✅       ✅
```

The domain section headers should be styled differently — bold, slightly larger, with a subtle background colour or left-border accent. They visually break the matrix into logical groups.

The permission-to-domain mapping:

```
ACCOUNT OPERATIONS: can_view, can_view_documents, can_freeze, can_close, can_manage_holders
PAYMENTS: can_transact, can_manage_payees, can_cancel_scheduled, can_view_payments
DELEGATION: can_delegate
SERVICING: can_contact_bank, can_complete_kyc, can_update_profile, can_configure_notifications
```

---

## 6. Atlas — Live Data Explorer: Raw Data Tab

In the Live Data Explorer (Card 6), add a **tab switcher** at the top of the card:

```
[Friendly View]  [Raw Data]
```

**Friendly View (default):** The existing account-centric cards with human-readable labels (Owner: James Carter, Delegates: Raj Patel — View & Pay, etc.)

**Raw Data View:** A clean table/list showing the actual SpiceDB relationship tuples:

```
┌──────────────────────────────────────────────────────────────────────┐
│  RAW RELATIONSHIPS                                    [🔄 Refresh]  │
│                                                                      │
│  Filter: [All ▼]  [account ▼]  [Search...]                         │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │ #  │ Object                  │ Relation          │ Subject     │  │
│  ├────┼─────────────────────────┼───────────────────┼─────────────│  │
│  │ 1  │ account:james_current   │ owner             │ user:james  │  │
│  │ 2  │ account:james_current   │ holder            │ user:james  │  │
│  │ 3  │ account:james_current   │ delegate_view_pay │ user:raj    │  │
│  │ 4  │ account:joint_js        │ owner             │ user:james  │  │
│  │ 5  │ account:joint_js        │ holder            │ user:james  │  │
│  │ 6  │ account:joint_js        │ holder            │ user:sarah  │  │
│  │ 7  │ account:anita_savings   │ owner             │ user:anita  │  │
│  │ 8  │ account:anita_savings   │ holder            │ user:anita  │  │
│  │ 9  │ account:anita_savings   │ attorney          │ user:priya  │  │
│  │    │                         │                   │ [poa_scope] │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                                                                      │
│  Total: 9 relationships                                              │
└──────────────────────────────────────────────────────────────────────┘
```

Features:
- **Filter dropdowns:** Filter by object type (account, flag), by specific account, or by relation type
- **Search:** Free-text search across all tuple fields
- **Caveat indicator:** If a relationship has a caveat, show it as a subtle tag/badge (e.g., `[poa_scope]`, `[delegation_window]`). Clicking the tag shows the caveat parameters.
- **Colour coding:** Ownership relations in blue, delegation in purple, PoA in orange, blocked/state in red — matching the graph colour scheme
- **Row count:** Total relationships at the bottom
- **Monospace font** for the tuple data (object, relation, subject columns)

---

## 7. Architecture Diagram — Rename "Banking Apps" to "Customer Journeys"

In the Platform Architecture card (Card 1 in Atlas), AND anywhere else in the prototype where "Banking Apps" or "Banking App" appears:

**Rename "Banking Apps" → "Customer Journeys"**

Update the description too:
- Old: *"Services that ask permission questions"*
- New: *"Frontend apps & backend APIs that serve customer experiences"*

This applies to:
- The Architecture diagram box in Atlas Card 1
- The Decision Flow sequence diagram columns (Card 4) — the "Banking App" column header should become "Customer Journey" (or just "App / API" if space is tight in the sequence diagram)
- Any tooltips or narrative text that references "Banking Apps"

The point is: it's not just a mobile app — it's the full journey including BE APIs, web app, contact centre systems, etc.

---

## 8. Architecture Diagram — Move Description to Top, Bold

In the Platform Architecture card (Card 1 in Atlas), there's currently a paragraph of explanation BELOW the diagram:

> "The Entitlements Platform answers one question for every service at the bank: 'Can this person do this action on this resource?' Instead of each service having its own permission logic, all permission decisions flow through a central gateway backed by a relationship-based engine. This gives us one source of truth, one audit trail, and the ability to handle complex scenarios like joint accounts, Power of Attorney, and delegated access."

**Move this paragraph to ABOVE the diagram.** Make it bold and slightly larger font. It should be the first thing someone reads before seeing the diagram. Style it as a callout/quote block with a left border accent (using the Atlas indigo colour).

```
┌──────────────────────────────────────────────────────┐
│ PLATFORM ARCHITECTURE                                 │
│                                                       │
│ ┌──────────────────────────────────────────────────┐ │
│ │ ▌ The Entitlements Platform answers one question  │ │
│ │ ▌ for every service at the bank: "Can this       │ │
│ │ ▌ person do this action on this resource?"       │ │
│ │ ▌                                                │ │
│ │ ▌ Instead of each service having its own         │ │
│ │ ▌ permission logic, all permission decisions     │ │
│ │ ▌ flow through a central gateway backed by a     │ │
│ │ ▌ relationship-based engine. One source of       │ │
│ │ ▌ truth. One audit trail.                        │ │
│ └──────────────────────────────────────────────────┘ │
│                                                       │
│           [Architecture diagram below]                │
│                                                       │
└──────────────────────────────────────────────────────┘
```

---

## Build Order

1. Bank Simulator theme + login screen (biggest visual change — do first)
2. Move Gateway Control Panel to Studio
3. Relationship Graph overhaul + maximize/minimize buttons
4. Atlas graph + sequence diagram polish
5. Permission Map domain categories
6. Live Data Explorer raw data tab
7. Rename Banking Apps → Customer Journeys everywhere
8. Architecture description to top + bold

Test after each. Don't batch them.
