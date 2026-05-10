# Entitlements Playground — Porting Guide

Use this file as a prompt to Claude Code when recreating this prototype against your own SpiceDB schema.

---

## Prompt to paste into a new Claude Code session

```
I want to build an interactive demo dashboard for our SpiceDB-based authorisation system,
modelled on the "Lara Entitlements Playground" pattern. Here is everything you need.

---

## What to build

A browser-based demo with two panels:

1. **Bank Simulator** (left tab) — a simulated end-user app that:
   - Lets you log in as different personas (users with different relationships in SpiceDB)
   - Shows accounts / resources they have access to
   - Shows permission buttons per domain (green = ALLOW, amber = conditional/caveated, grey = DENY)
   - Checks permissions live against SpiceDB via a gateway API
   - Shows a "Backend Flow" panel on the right: Browser→Service→Gateway→SpiceDB call chain

2. **Scenario Studio** (right tab) — an admin view that:
   - Steps through pre-written scenarios that write relationships to SpiceDB
   - Shows a D3 force graph of all relationships in SpiceDB
   - Shows a live audit log of every permission check
   - Has a "shadow mode" toggle to compare SpiceDB vs a legacy system side-by-side

---

## Architecture (replicate exactly)

```
Browser (React + Vite + Tailwind)
  └─ tracedFetch (wraps fetch, publishes to CallInspector)
       └─ Domain Services (thin FastAPI PEPs, one per domain)
            └─ POST /api/check → Gateway (FastAPI PDP)
                                    └─ gRPC CheckPermission → SpiceDB (already running)
```

Services:
| Service        | Port | Role                                      |
|---------------|------|-------------------------------------------|
| Gateway        | 8000 | PDP — all SpiceDB calls, audit log, routing |
| Domain Service | 800x | PEP — one per domain, calls gateway to check before serving data |
| Dashboard      | 3000 | React UI served by nginx                  |

---

## My SpiceDB setup

- SpiceDB endpoint: [YOUR_SPICEDB_ENDPOINT e.g. localhost:50051]
- Pre-shared key: [YOUR_KEY]
- Schema file: [paste your .zed schema here or attach it]

---

## My domain model

[Describe your resources, relations, and permissions — e.g.:]

Resources: organisation, project, dataset
Key relations: owner, member, viewer, admin
Key permissions: can_read, can_write, can_delete, can_manage_members
Personas / test users: alice (owner), bob (member), carol (viewer), dave (external)

---

## What to generate

### 1. `gateway/main.py`
FastAPI app with these endpoints:
- `POST /api/check` — single permission check against SpiceDB
- `POST /api/check/batch` — check multiple permissions at once
- `GET  /api/relationships` — list all tuples in SpiceDB
- `POST /api/relationships` — write a new tuple
- `GET  /api/audit?limit=N` — recent permission check log
- `PUT  /api/routing` — switch a permission between spicedb/shadow/legacy mode
- `GET  /api/scenarios` — list scenarios + step progress
- `POST /api/scenarios/{id}/step/{n}` — execute a scenario step
- `POST /api/scenarios/reset-all` — clear all relationships

SpiceDB client pattern (Python):
```python
from authzed.api.v1 import Client, CheckPermissionRequest, Consistency, ObjectReference, SubjectReference, Permission
from grpcutil import insecure_bearer_token_credentials

client = Client(endpoint, insecure_bearer_token_credentials(key))

# Check
resp = client.CheckPermission(CheckPermissionRequest(
    consistency=Consistency(fully_consistent=True),
    resource=ObjectReference(object_type="myresource", object_id=resource_id),
    permission=permission,
    subject=SubjectReference(object=ObjectReference(object_type="user", object_id=user_id)),
    context=context,  # pass caveat context here if needed
))
allowed = resp.permissionship == 2  # PERMISSIONSHIP_HAS_PERMISSION

# Write relationship
from authzed.api.v1 import WriteRelationshipsRequest, RelationshipUpdate, Relationship
client.WriteRelationships(WriteRelationshipsRequest(updates=[
    RelationshipUpdate(
        operation=RelationshipUpdate.OPERATION_TOUCH,
        relationship=Relationship(
            resource=ObjectReference(object_type=rtype, object_id=rid),
            relation=relation,
            subject=SubjectReference(object=ObjectReference(object_type=stype, object_id=sid)),
        )
    )
]))
```

Audit log: in-memory list of dicts, each entry has:
`{ id, timestamp, operation, subject_id, resource_type, resource_id, permission, result, routing, latency_ms, spicedb_result }`

Shadow mode: for each permission, `routing_table[permission]` = "spicedb" | "shadow" | "legacy".
In shadow mode, check both SpiceDB and legacy, log disagreements.

### 2. `gateway/scenarios.py`
A list of 5-8 scenarios, each with numbered steps.
Each step has: `title`, `description`, `relationships` to write and/or `relationships` to delete.
Steps are idempotent. Progress tracked in memory per scenario.

Adapt to MY domain — create scenarios that tell a story, e.g.:
- Scenario 1: Basic access — owner can do everything
- Scenario 2: Add a member — member gets partial access
- Scenario 3: Revoke access — member loses access instantly
- Scenario 4: Caveated access — time-limited or scope-limited delegation
- Scenario 5: State block — frozen/suspended resource blocks writes
- Scenario 6: Shadow mode — compare SpiceDB vs legacy

### 3. `services/{domain}_service.py`
One thin FastAPI service per domain. Pattern:
```python
# Before serving any data, call the gateway
resp = requests.post(f"{GATEWAY_URL}/api/check", json={
    "resource_type": "myresource", "resource_id": resource_id,
    "permission": "can_read", "subject_type": "user", "subject_id": user_id
})
if not resp.json().get("allowed"):
    raise HTTPException(403, "Forbidden")
```

### 4. `dashboard/src/` — React app
- Vite + React + Tailwind CSS
- Two top-level tabs: [Bank Simulator] [Scenario Studio]
- Service URLs from env vars (VITE_GATEWAY_URL, VITE_ACCOUNTS_URL etc.) with localhost fallbacks
- Use `tracedFetch` wrapper around fetch so all calls appear in the inspector

Key components to build:
- `BankSimulator.jsx` — persona login grid, resource tab bar, AccountDetail
- `AccountDetail.jsx` — domain nav rail (left) + domain content (centre) + BackendFlowPanel (right)
  - Domain nav: icon + label + "X/Y allowed" count badge per domain
  - 2 tabs per domain: Overview (action buttons) + Permissions (full table)
  - BackendFlowPanel: Section A = 3-layer call trace, Section B = live relation tuples
  - Layout toggle: Split (60/40) | Domain-only | Backend-only
- `AdminPanel.jsx` — ScenarioRunner + RelationshipGraph (D3) + AuditTimeline + LivePermissionsPanel
- `CallInspector.jsx` — sliding panel showing HTTP calls from tracedFetch

`tracedFetch.js` pattern:
```js
const subscribers = []
export function subscribeToApiCalls(fn) {
  subscribers.push(fn)
  return () => subscribers.splice(subscribers.indexOf(fn), 1)
}
export async function tracedFetch(url, options = {}) {
  const id = Math.random().toString(36).slice(2)
  const start = Date.now()
  const entry = { _httpId: id, url, method: options.method || 'GET', status: null, latencyMs: null }
  subscribers.forEach(fn => fn(entry))
  const resp = await fetch(url, options)
  entry.status = resp.status
  entry.latencyMs = Date.now() - start
  subscribers.forEach(fn => fn({ ...entry }))
  return resp
}
```

Permission button states:
- Green dot = ALLOW (direct relationship)
- Amber dot = CONDITIONAL (allowed via caveated relation — persona has poaContext/delegation)
- Grey dot = DENY (disabled, cursor-not-allowed)

### 5. `docker-compose.yml`
Services: gateway, one per domain service, dashboard.
SpiceDB is already running externally — just point SPICEDB_ENDPOINT at it.
Dashboard build args: VITE_GATEWAY_URL, VITE_ACCOUNTS_URL, etc.

### 6. `dashboard/Dockerfile`
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
ARG VITE_GATEWAY_URL
ARG VITE_ACCOUNTS_URL
ENV VITE_GATEWAY_URL=$VITE_GATEWAY_URL
ENV VITE_ACCOUNTS_URL=$VITE_ACCOUNTS_URL
COPY package.json package-lock.json* ./
RUN npm ci
COPY . .
RUN npm run build
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

---

## Conventions to follow

- All frontend HTTP calls use `tracedFetch`, not bare `fetch` (except silent background seeding)
- SpiceDB pre-shared key in env var, never hardcoded
- Audit log resets on gateway restart — that's fine for a demo
- All scenario steps are idempotent (use OPERATION_TOUCH not OPERATION_CREATE)
- `Consistency(fully_consistent=True)` on all SpiceDB reads for demo accuracy
- Dark mode via CSS custom properties (`--color-text-primary`, `--color-surface-2`, etc.)
- Tailwind for all styling, no external component library

---

Start by asking me to confirm or update: the SpiceDB connection details, schema, personas, and domain names.
Then generate all files.
```
