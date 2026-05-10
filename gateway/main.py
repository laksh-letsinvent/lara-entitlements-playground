"""
Entitlements Playground — Permission Gateway

Central authorization service. All permission decisions flow through here.
"""
import os
import time
import logging
from contextlib import asynccontextmanager
from typing import Optional, Any, List

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import spicedb_client as db
from audit import audit_log
from router import routing_table, ALL_PERMISSIONS
import legacy_simulator as legacy
import scenarios as scenario_runner

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

SCHEMA_PATH = os.getenv("SCHEMA_PATH", "/app/schema.zed")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: connect to SpiceDB and load schema
    logger.info("Waiting for SpiceDB to be ready...")
    db.wait_for_spicedb()
    logger.info("Loading schema...")
    with open(SCHEMA_PATH) as f:
        schema = f.read()
    db.load_schema(schema)
    logger.info("Gateway ready!")
    yield


app = FastAPI(title="Entitlements Playground Gateway", lifespan=lifespan, docs_url="/docs", redoc_url="/redoc")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request / Response models
# ---------------------------------------------------------------------------

class CheckRequest(BaseModel):
    resource_type: str
    resource_id: str
    permission: str
    subject_type: str
    subject_id: str
    context: Optional[dict] = None
    source: Optional[str] = "gateway"  # which service is calling


class WriteRelationshipRequest(BaseModel):
    resource_type: str
    resource_id: str
    relation: str
    subject_type: str
    subject_id: str
    caveat_name: Optional[str] = None
    caveat_context: Optional[dict] = None


class DeleteRelationshipRequest(BaseModel):
    resource_type: str
    resource_id: str
    relation: str
    subject_type: str
    subject_id: str


class LookupResourcesRequest(BaseModel):
    resource_type: str
    permission: str
    subject_type: str
    subject_id: str
    source: Optional[str] = "gateway"


class LookupSubjectsRequest(BaseModel):
    resource_type: str
    resource_id: str
    permission: str
    subject_type: str
    source: Optional[str] = "gateway"


class RoutingUpdateRequest(BaseModel):
    permission: str
    mode: str  # "spicedb" | "legacy" | "shadow"


class BatchCheckRequest(BaseModel):
    resource_type: str
    resource_id: str
    subjects: List[str]    # plain subject ids, e.g. ["james", "sarah", "raj"]
    permissions: List[str]


class LifecycleDemoRequest(BaseModel):
    operation: str   # create | read | update | delete
    scenario: str    # grant_raj_view_talk | lookup_access | upgrade_raj | revoke_raj


# ---------------------------------------------------------------------------
# Helper: apply routing logic for CheckPermission
# ---------------------------------------------------------------------------

def routed_check(
    resource_type: str,
    resource_id: str,
    permission: str,
    subject_type: str,
    subject_id: str,
    context: Optional[dict],
    source: str,
) -> dict:
    mode = routing_table.get(permission)
    start = time.time()

    spicedb_result = None
    legacy_result = None
    final_result = None
    disagreement = False
    allowed = False
    conditional = False

    try:
        if mode in ("spicedb", "shadow"):
            r = db.check_permission(resource_type, resource_id, permission, subject_type, subject_id, context)
            spicedb_result = "ALLOW" if r["allowed"] else ("CONDITIONAL" if r["conditional"] else "DENY")
            if mode == "spicedb":
                final_result = spicedb_result
                allowed = r["allowed"]
                conditional = r.get("conditional", False)

        if mode in ("legacy", "shadow"):
            leg = legacy.check_permission(
                f"{subject_type}:{subject_id}",
                f"{resource_type}:{resource_id}",
                permission
            )
            legacy_result = "ALLOW" if leg else "DENY"
            if mode == "legacy":
                final_result = legacy_result
                allowed = leg

        if mode == "shadow":
            final_result = legacy_result  # legacy is authoritative
            allowed = legacy_result == "ALLOW"
            disagreement = spicedb_result != legacy_result

    except Exception as e:
        logger.exception(f"Permission check failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

    latency_ms = (time.time() - start) * 1000

    # Generate a human-readable reason
    reason = _build_reason(permission, subject_type, subject_id, resource_id, allowed, mode, disagreement)

    audit_log.new_entry(
        source=source,
        operation="check",
        resource_type=resource_type,
        resource_id=resource_id,
        permission=permission,
        subject_type=subject_type,
        subject_id=subject_id,
        result=final_result,
        latency_ms=latency_ms,
        routing=mode,
        spicedb_result=spicedb_result,
        legacy_result=legacy_result,
        disagreement=disagreement,
        context=context,
        reason=reason,
    )

    return {
        "allowed": allowed,
        "conditional": conditional,
        "result": final_result,
        "routing": mode,
        "spicedb_result": spicedb_result,
        "legacy_result": legacy_result,
        "disagreement": disagreement,
        "reason": reason,
        "latency_ms": round(latency_ms, 2),
    }


def _build_reason(permission, subject_type, subject_id, resource_id, allowed, mode, disagreement) -> str:
    """Construct a human-readable denial/grant reason for the UI."""
    PERMISSION_REASONS = {
        "can_transact": {
            True: "Subject is in writer_base (holder/attorney/ops_agent) and account is not blocked.",
            False: "View delegates (delegate_view) can only read — they are not in writer_base. Only holders, attorneys, and ops_agents can transact.",
        },
        "can_manage_payees": {
            True: "Subject is holder, attorney, or ops_agent.",
            False: "View delegates cannot manage payees. Only holder, attorney, and ops_agent can.",
        },
        "can_close": {
            True: "Subject is the account holder.",
            False: "Only the account holder can close the account. Delegates and attorneys cannot.",
        },
        "can_delegate": {
            True: "Subject is the account holder.",
            False: "Only the account holder can grant or revoke delegation.",
        },
        "can_freeze": {
            True: "Subject is holder, attorney, or ops_agent.",
            False: "View delegates cannot freeze accounts. Only holder, attorney, and ops_agent can.",
        },
        "can_update_profile": {
            True: "Subject is an attorney with update_profile in their PoA scope.",
            False: "View delegates cannot update the profile. Only attorneys with update_profile in their PoA scope can.",
        },
        "can_complete_kyc": {
            True: "Subject is attorney or ops_agent.",
            False: "View delegates cannot complete KYC. Only attorney or ops_agent can.",
        },
        "can_view": {
            True: "Subject is in the viewer set (holder / delegate_view / attorney / ops_agent).",
            False: "Subject has no relationship to this account.",
        },
        "can_contact_bank": {
            True: "Subject is in the viewer set — View delegates can contact the bank on the holder's behalf.",
            False: "Subject has no relationship to this account.",
        },
        "can_cancel_scheduled": {
            True: "Subject is holder, attorney, or ops_agent.",
            False: "View delegates cannot cancel scheduled payments. Only holder, attorney, and ops_agent can.",
        },
        "can_configure_notifications": {
            True: "Subject is in the viewer set — all account viewers can configure their notifications.",
            False: "Subject has no relationship to this account.",
        },
        "can_manage_holders": {
            True: "Subject is the account holder (owner).",
            False: "Only the account owner can add or remove holders.",
        },
        "can_view_documents": {
            True: "Subject is in the viewer set — all account viewers can access documents.",
            False: "Subject has no relationship to this account.",
        },
        "can_open_account": {
            True: "Subject is a holder and account is not blocked.",
            False: "Only account holders can open new accounts.",
        },
    }
    reasons = PERMISSION_REASONS.get(permission, {})
    base = reasons.get(allowed, "Permission evaluated by SpiceDB.")
    if disagreement:
        return f"{base} ⚠️ Shadow mode disagreement detected."
    return base


# ---------------------------------------------------------------------------
# Permission endpoints
# ---------------------------------------------------------------------------

@app.post("/api/check")
def check_permission(req: CheckRequest):
    return routed_check(
        resource_type=req.resource_type,
        resource_id=req.resource_id,
        permission=req.permission,
        subject_type=req.subject_type,
        subject_id=req.subject_id,
        context=req.context,
        source=req.source or "gateway",
    )


@app.post("/api/lookup/resources")
def lookup_resources(req: LookupResourcesRequest):
    start = time.time()
    try:
        resources = db.lookup_resources(
            resource_type=req.resource_type,
            permission=req.permission,
            subject_type=req.subject_type,
            subject_id=req.subject_id,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    latency_ms = (time.time() - start) * 1000
    audit_log.new_entry(
        source=req.source or "gateway",
        operation="lookup_resources",
        resource_type=req.resource_type,
        permission=req.permission,
        subject_type=req.subject_type,
        subject_id=req.subject_id,
        result=[r["resource_id"] for r in resources],
        latency_ms=latency_ms,
        routing="spicedb",
    )

    return {"resources": resources, "latency_ms": round(latency_ms, 2)}


@app.post("/api/lookup/subjects")
def lookup_subjects(req: LookupSubjectsRequest):
    start = time.time()
    try:
        subjects = db.lookup_subjects(
            resource_type=req.resource_type,
            resource_id=req.resource_id,
            permission=req.permission,
            subject_type=req.subject_type,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    latency_ms = (time.time() - start) * 1000
    audit_log.new_entry(
        source=req.source or "gateway",
        operation="lookup_subjects",
        resource_type=req.resource_type,
        resource_id=req.resource_id,
        permission=req.permission,
        subject_type=req.subject_type,
        result=[s["subject_id"] for s in subjects],
        latency_ms=latency_ms,
        routing="spicedb",
    )

    return {"subjects": subjects, "latency_ms": round(latency_ms, 2)}


# ---------------------------------------------------------------------------
# Relationship management
# ---------------------------------------------------------------------------

@app.post("/api/relationships")
def write_relationship(req: WriteRelationshipRequest):
    try:
        db.write_relationship(
            resource_type=req.resource_type,
            resource_id=req.resource_id,
            relation=req.relation,
            subject_type=req.subject_type,
            subject_id=req.subject_id,
            caveat_name=req.caveat_name,
            caveat_context=req.caveat_context,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    audit_log.new_entry(
        source="gateway",
        operation="write",
        resource_type=req.resource_type,
        resource_id=req.resource_id,
        relation=req.relation,
        subject_type=req.subject_type,
        subject_id=req.subject_id,
        result="written",
        routing="spicedb",
    )
    return {"status": "written"}


@app.delete("/api/relationships")
def delete_relationship(req: DeleteRelationshipRequest):
    try:
        db.delete_relationship(
            resource_type=req.resource_type,
            resource_id=req.resource_id,
            relation=req.relation,
            subject_type=req.subject_type,
            subject_id=req.subject_id,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    audit_log.new_entry(
        source="gateway",
        operation="delete",
        resource_type=req.resource_type,
        resource_id=req.resource_id,
        relation=req.relation,
        subject_type=req.subject_type,
        subject_id=req.subject_id,
        result="deleted",
        routing="spicedb",
    )
    return {"status": "deleted"}


@app.get("/api/relationships")
def get_relationships():
    try:
        rels = db.read_relationships()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    return {"relationships": rels}


@app.delete("/api/relationships/all")
def delete_all_relationships():
    """Clear all relationships — for demo reset."""
    try:
        db.delete_all_relationships()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    audit_log.clear()
    scenario_runner.reset_all()
    routing_table.reset()
    return {"status": "cleared"}


# ---------------------------------------------------------------------------
# Routing table
# ---------------------------------------------------------------------------

@app.get("/api/routing")
def get_routing():
    return {"routing": routing_table.get_all(), "permissions": ALL_PERMISSIONS}


@app.put("/api/routing")
def update_routing(req: RoutingUpdateRequest):
    try:
        routing_table.set(req.permission, req.mode)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"permission": req.permission, "mode": req.mode}


# ---------------------------------------------------------------------------
# Audit log
# ---------------------------------------------------------------------------

@app.get("/api/audit")
def get_audit(
    limit: int = Query(default=100, le=500),
    disagreements_only: bool = Query(default=False),
):
    return {"entries": audit_log.get_all(limit=limit, disagreements_only=disagreements_only)}


# ---------------------------------------------------------------------------
# Scenarios
# ---------------------------------------------------------------------------

@app.get("/api/scenarios")
def list_scenarios():
    return {
        "scenarios": [
            {
                "id": s["id"],
                "title": s["title"],
                "description": s["description"],
                "total_steps": len(s["steps"]),
                "current_step": scenario_runner.get_current_step(s["id"]),
            }
            for s in scenario_runner.SCENARIOS
        ]
    }


class StepRequest(BaseModel):
    caveat_context_override: Optional[dict] = None


@app.post("/api/scenarios/{scenario_id}/step")
def execute_scenario_step(scenario_id: int, body: Optional[StepRequest] = None):
    override = body.caveat_context_override if body else None
    try:
        result = scenario_runner.execute_next_step(scenario_id, caveat_context_override=override)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.exception(f"Scenario step error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    return result


@app.post("/api/scenarios/{scenario_id}/reset")
def reset_scenario(scenario_id: int):
    if scenario_id not in scenario_runner.SCENARIO_INDEX:
        raise HTTPException(status_code=404, detail=f"Scenario {scenario_id} not found")
    scenario_runner.reset_scenario(scenario_id)
    return {"ok": True, "scenario_id": scenario_id}


@app.post("/api/scenarios/reset-all")
def reset_all_scenarios():
    scenario_runner.reset_all()
    routing_table.reset()
    audit_log.clear()
    try:
        db.delete_all_relationships()
    except Exception as e:
        logger.warning(f"Could not clear relationships: {e}")
    return {"status": "all scenarios reset"}


@app.post("/api/check/batch")
def batch_check(req: BatchCheckRequest):
    results = {}
    for subject_id in req.subjects:
        results[subject_id] = {}
        for perm in req.permissions:
            try:
                r = routed_check(
                    resource_type=req.resource_type,
                    resource_id=req.resource_id,
                    permission=perm,
                    subject_type="user",
                    subject_id=subject_id,
                    context=None,
                    source="gateway/batch",
                )
                results[subject_id][perm] = {
                    "allowed": r["allowed"],
                    "result": r["result"],
                    "reason": r["reason"],
                    "routing": r["routing"],
                    "latency_ms": r["latency_ms"],
                }
            except Exception as e:
                results[subject_id][perm] = {"allowed": False, "result": "ERROR", "reason": str(e), "routing": "unknown", "latency_ms": 0}
    return {"results": results}


@app.get("/api/schema")
def get_schema():
    """Return the current ZED schema text."""
    try:
        with open(SCHEMA_PATH) as f:
            schema_text = f.read()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    return {"schema_text": schema_text}


@app.get("/api/relationships/by-account")
def get_relationships_by_account():
    """Return all relationships grouped by account, for the Live Data Explorer."""
    try:
        rels = db.read_relationships()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    accounts = {}
    account_ids = ["james_current", "joint_js", "anita_savings"]

    for aid in account_ids:
        accounts[aid] = {
            "owners": [], "holders": [], "delegates": [],
            "attorneys": [], "blocked": [], "flags": [],
        }

    for r in rels:
        rtype = r.get("resource_type", "")
        rid   = r.get("resource_id", "")
        rel   = r.get("relation", "")
        stype = r.get("subject_type", "")
        sid   = r.get("subject_id", "")
        caveat_obj = r.get("caveat") or {}
        caveat = caveat_obj.get("name") if caveat_obj else None
        caveat_ctx = caveat_obj.get("context", {}) if caveat_obj else {}

        if rtype == "account" and rid in accounts:
            entry = {"user": sid, "subject_type": stype, "caveat": caveat, "caveat_context": caveat_ctx}
            if rel == "owner":
                accounts[rid]["owners"].append(entry)
            elif rel == "holder":
                accounts[rid]["holders"].append(entry)
            elif rel == "delegate_view":
                accounts[rid]["delegates"].append({**entry, "tier": rel})
            elif rel == "attorney":
                accounts[rid]["attorneys"].append(entry)
            elif rel == "blocked":
                # subject_type is "flag"
                accounts[rid]["blocked"].append({"flag": sid})

    # Attach recent audit entries per account
    audit_entries = audit_log.get_all(limit=200)
    for aid in account_ids:
        recent = [
            e for e in audit_entries
            if e.get("resource_id") == aid
        ][:5]
        accounts[aid]["recent_changes"] = recent

    return {"accounts": accounts}


@app.post("/api/lifecycle/demo")
def lifecycle_demo(req: LifecycleDemoRequest):
    """Execute a demo data lifecycle operation and return step narrative."""
    op = req.operation
    scenario = req.scenario

    DEMOS = {
        ("create", "grant_raj_view_talk"): {
            "narrative": "Raj has been granted View delegation on James's Current Account.",
            "steps": [
                {"action": "WriteRelationship", "detail": "account:james_current#delegate_view@user:raj", "result": "success"},
            ],
            "write": {"resource_type": "account", "resource_id": "james_current",
                      "relation": "delegate_view", "subject_type": "user", "subject_id": "raj"},
        },
        ("read", "lookup_access"): {
            "narrative": "Raj has delegate_view access to James's Current Account.",
            "steps": [
                {"action": "ReadRelationships", "detail": "account:james_current#*@user:raj", "result": "delegate_view"},
            ],
            "write": None,
        },
        ("update", "upgrade_raj"): {
            "narrative": "Raj's delegation is renewed — delegate_view relationship is refreshed.",
            "steps": [
                {"action": "DeleteRelationship", "detail": "account:james_current#delegate_view@user:raj", "result": "success"},
                {"action": "WriteRelationship",  "detail": "account:james_current#delegate_view@user:raj", "result": "success"},
            ],
            "delete": {"resource_type": "account", "resource_id": "james_current",
                       "relation": "delegate_view", "subject_type": "user", "subject_id": "raj"},
            "write":  {"resource_type": "account", "resource_id": "james_current",
                       "relation": "delegate_view",  "subject_type": "user", "subject_id": "raj"},
        },
        ("delete", "revoke_raj"): {
            "narrative": "Raj's View delegation has been fully revoked from James's Current Account.",
            "steps": [
                {"action": "DeleteRelationship", "detail": "account:james_current#delegate_view@user:raj", "result": "success"},
            ],
            "deletes": [
                {"resource_type": "account", "resource_id": "james_current",
                 "relation": "delegate_view", "subject_type": "user", "subject_id": "raj"},
            ],
        },
    }

    demo = DEMOS.get((op, scenario))
    if not demo:
        raise HTTPException(status_code=400, detail=f"Unknown operation/scenario: {op}/{scenario}")

    steps = list(demo["steps"])

    try:
        if op == "create" and demo.get("write"):
            w = demo["write"]
            db.write_relationship(w["resource_type"], w["resource_id"], w["relation"], w["subject_type"], w["subject_id"])

        elif op == "update":
            if demo.get("delete"):
                d = demo["delete"]
                try:
                    db.delete_relationship(d["resource_type"], d["resource_id"], d["relation"], d["subject_type"], d["subject_id"])
                except Exception:
                    pass
            if demo.get("write"):
                w = demo["write"]
                db.write_relationship(w["resource_type"], w["resource_id"], w["relation"], w["subject_type"], w["subject_id"])

        elif op == "delete":
            for d in demo.get("deletes", []):
                try:
                    db.delete_relationship(d["resource_type"], d["resource_id"], d["relation"], d["subject_type"], d["subject_id"])
                except Exception:
                    pass

        elif op == "read":
            pass  # read-only, no writes needed

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    return {"steps": steps, "narrative": demo["narrative"]}


@app.get("/api/health")
def health():
    return {"status": "ok"}
