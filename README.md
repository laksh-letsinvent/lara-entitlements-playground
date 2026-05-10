# Lara Entitlements Playground

A local, fully functional prototype of a centralised authorization (AuthZ) platform for retail banking, powered by real SpiceDB (Google Zanzibar).

## Quick Start

```bash
docker-compose up --build
```

Then open **http://localhost:3000**

---

## What's running

| Service | Port | Purpose |
|---|---|---|
| SpiceDB | 50051 / 8080 | Permission database (Zanzibar) |
| PostgreSQL | 5432 | SpiceDB persistence |
| Gateway API | 8000 | Permission gateway (FastAPI) |
| Accounts Service | 8001 | Account data + AuthZ |
| Payments Service | 8002 | Payments + AuthZ |
| Cards Service | 8003 | Cards + AuthZ |
| Dashboard | 3000 | React UI |

---

## Views

### Admin Panel
Step through 7 banking scenarios:
1. **The Basics** — Sole account, owner permissions
2. **Joint Account** — Multi-party ownership, LookupSubjects/LookupResources
3. **Delegation** — View & Talk → View & Pay upgrade
4. **Power of Attorney** — Caveated permissions (poa_scope)
5. **Bereavement** — State transitions, blocked flag
6. **Revocation** — Instant revocation + account freeze
7. **Shadow Mode** — SpiceDB vs legacy comparison, migration story

### Bank Simulator
Log in as any persona and experience permissions in action:
- **James Carter** — Account holder (full access)
- **Sarah Mitchell** — Joint account holder
- **Raj Patel** — Delegate (tier changes per scenario)
- **Priya Sharma** — PoA attorney (scoped permissions)
- **Anita Sharma** — ISA savings account holder
- **Mr. Edwards** — Executor (view-only, post-bereavement)

---

## Testing the backend with curl

```bash
# Health check
curl http://localhost:8000/api/health

# List scenarios
curl http://localhost:8000/api/scenarios

# Execute Scenario 1, Step 1 (James opens account)
curl -X POST http://localhost:8000/api/scenarios/1/step

# Check a permission
curl -X POST http://localhost:8000/api/check \
  -H 'Content-Type: application/json' \
  -d '{"resource_type":"account","resource_id":"james_current","permission":"can_view","subject_type":"user","subject_id":"james"}'

# List accounts for James (via banking service)
curl "http://localhost:8001/accounts?user=james"

# View routing table
curl http://localhost:8000/api/routing

# Switch can_transact to shadow mode (Scenario 7)
curl -X PUT http://localhost:8000/api/routing \
  -H 'Content-Type: application/json' \
  -d '{"permission":"can_transact","mode":"shadow"}'

# View audit log
curl "http://localhost:8000/api/audit?limit=20"

# View disagreements only
curl "http://localhost:8000/api/audit?disagreements_only=true"

# Reset everything
curl -X POST http://localhost:8000/api/scenarios/reset-all
```

---

## Architecture

```
Browser → Dashboard (React, :3000)
              │
              ├── Gateway (:8000)  ←→  SpiceDB (:50051) ←→ Postgres
              ├── Accounts (:8001) ←→  Gateway
              ├── Payments (:8002) ←→  Gateway
              └── Cards    (:8003) ←→  Gateway
```

## SpiceDB Key
Pre-shared key: `entitlements-playground-dev-key`
