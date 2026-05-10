"""
Scenario definitions and step execution.

Each scenario is a sequence of steps. Steps contain operations
(write, delete, check, lookup_resources, lookup_subjects) and a narrative.
"""
import time
import logging
from threading import Lock
from typing import Optional

logger = logging.getLogger(__name__)

# Scenario state — tracks which step each scenario is on
_state: dict[int, int] = {}
_state_lock = Lock()


# ---------------------------------------------------------------------------
# Scenario definitions
# ---------------------------------------------------------------------------
# Operation types:
#   write            — Write a relationship to SpiceDB
#   delete           — Delete a relationship from SpiceDB
#   check            — CheckPermission (expected: True/False)
#   lookup_resources — LookupResources (return list)
#   lookup_subjects  — LookupSubjects (return list)
#   set_routing      — Change routing table mode (for Scenario 7)
#   info             — Informational only (no SpiceDB call)

SCENARIOS = [
    {
        "id": 1,
        "title": "The Basics — Sole Account",
        "description": "James Carter opens a current account. We verify he has full owner permissions, then confirm Sarah has no access at all.",
        "steps": [
            {
                "step": 1,
                "narrative": "James opens a current account. We create two relationships: owner (for record-keeping) and holder (which grants the actual permissions in our schema).",
                "operations": [
                    {"type": "write", "resource_type": "account", "resource_id": "james_current", "relation": "owner", "subject_type": "user", "subject_id": "james"},
                    {"type": "write", "resource_type": "account", "resource_id": "james_current", "relation": "holder", "subject_type": "user", "subject_id": "james"},
                ],
            },
            {
                "step": 2,
                "narrative": "James is the sole holder — he can do everything: view, transact, delegate, and close. Every permission resolves through the 'holder' relation.",
                "operations": [
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_view", "subject_type": "user", "subject_id": "james", "expected": True},
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_transact", "subject_type": "user", "subject_id": "james", "expected": True},
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_delegate", "subject_type": "user", "subject_id": "james", "expected": True},
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_close", "subject_type": "user", "subject_id": "james", "expected": True},
                ],
            },
            {
                "step": 3,
                "narrative": "Sarah Mitchell has no relationship to James's sole account. SpiceDB correctly denies all access — there's no relationship to evaluate.",
                "operations": [
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_view", "subject_type": "user", "subject_id": "sarah", "expected": False},
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_transact", "subject_type": "user", "subject_id": "sarah", "expected": False},
                ],
            },
        ],
    },
    {
        "id": 2,
        "title": "Joint Account — Multi-Party Ownership",
        "description": "James and Sarah open a joint account. Both become holders with equal rights under an either-to-sign model. We then use LookupSubjects and LookupResources to explore the permission graph.",
        "steps": [
            {
                "step": 1,
                "narrative": "James and Sarah open a joint account. Both are written as 'holder' — in this schema, joint ownership is simply two holder relationships on the same account.",
                "operations": [
                    {"type": "write", "resource_type": "account", "resource_id": "joint_js", "relation": "owner", "subject_type": "user", "subject_id": "james"},
                    {"type": "write", "resource_type": "account", "resource_id": "joint_js", "relation": "holder", "subject_type": "user", "subject_id": "james"},
                    {"type": "write", "resource_type": "account", "resource_id": "joint_js", "relation": "holder", "subject_type": "user", "subject_id": "sarah"},
                ],
            },
            {
                "step": 2,
                "narrative": "Both James and Sarah can view and transact independently (either-to-sign model). SpiceDB evaluates each subject's path through the permission graph separately.",
                "operations": [
                    {"type": "check", "resource_type": "account", "resource_id": "joint_js", "permission": "can_view", "subject_type": "user", "subject_id": "james", "expected": True},
                    {"type": "check", "resource_type": "account", "resource_id": "joint_js", "permission": "can_transact", "subject_type": "user", "subject_id": "james", "expected": True},
                    {"type": "check", "resource_type": "account", "resource_id": "joint_js", "permission": "can_view", "subject_type": "user", "subject_id": "sarah", "expected": True},
                    {"type": "check", "resource_type": "account", "resource_id": "joint_js", "permission": "can_transact", "subject_type": "user", "subject_id": "sarah", "expected": True},
                ],
            },
            {
                "step": 3,
                "narrative": "LookupSubjects: 'Who can access the joint account?' SpiceDB traverses all inbound relationships and returns every subject with the can_view permission.",
                "operations": [
                    {"type": "lookup_subjects", "resource_type": "account", "resource_id": "joint_js", "permission": "can_view", "subject_type": "user"},
                ],
            },
            {
                "step": 4,
                "narrative": "LookupResources: 'Which accounts can Sarah see?' SpiceDB traverses outbound from Sarah and returns every account where she has can_view.",
                "operations": [
                    {"type": "lookup_resources", "resource_type": "account", "permission": "can_view", "subject_type": "user", "subject_id": "sarah"},
                ],
            },
        ],
    },
    {
        "id": 3,
        "title": "Delegation — View Access",
        "description": "James grants Raj Patel 'View' delegation on his current account. Raj can view balances, documents, and contact the bank — but cannot transact or manage payees. There is one delegation tier: View.",
        "steps": [
            {
                "step": 1,
                "narrative": "James grants Raj 'View' delegation. A single delegate_view relationship is written. This puts Raj in the 'viewer' permission group — can see everything, but cannot initiate any financial operations.",
                "operations": [
                    {"type": "write", "resource_type": "account", "resource_id": "james_current", "relation": "delegate_view", "subject_type": "user", "subject_id": "raj"},
                ],
            },
            {
                "step": 2,
                "narrative": "Raj can view and contact the bank. delegate_view is included in 'viewer' but NOT in 'writer_base' — so can_transact, can_manage_payees, and all write operations are denied.",
                "operations": [
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_view", "subject_type": "user", "subject_id": "raj", "expected": True},
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_contact_bank", "subject_type": "user", "subject_id": "raj", "expected": True},
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_transact", "subject_type": "user", "subject_id": "raj", "expected": False},
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_manage_payees", "subject_type": "user", "subject_id": "raj", "expected": False},
                ],
            },
            {
                "step": 3,
                "narrative": "LookupSubjects: 'Who can view James's current account?' SpiceDB traverses all inbound relationships and returns every subject with can_view — including Raj as the active View delegate.",
                "operations": [
                    {"type": "lookup_subjects", "resource_type": "account", "resource_id": "james_current", "permission": "can_view", "subject_type": "user"},
                ],
            },
        ],
    },
    {
        "id": 4,
        "title": "Power of Attorney — Conditional Delegation",
        "description": "Priya Sharma is registered as PoA attorney for Anita Sharma. The poa_scope caveat restricts which actions Priya can perform, even though she has the 'attorney' relation.",
        "steps": [
            {
                "step": 1,
                "narrative": "Anita's savings account is created. Priya is registered as attorney with the poa_scope caveat — her allowed actions are explicitly enumerated in the relationship context.",
                "operations": [
                    {"type": "write", "resource_type": "account", "resource_id": "anita_savings", "relation": "owner", "subject_type": "user", "subject_id": "anita"},
                    {"type": "write", "resource_type": "account", "resource_id": "anita_savings", "relation": "holder", "subject_type": "user", "subject_id": "anita"},
                    {
                        "type": "write",
                        "resource_type": "account", "resource_id": "anita_savings",
                        "relation": "attorney",
                        "subject_type": "user", "subject_id": "priya",
                        "caveat_name": "poa_scope",
                        "caveat_context": {"allowed_actions": ["view", "transact", "manage_payees", "complete_kyc"]}
                    },
                ],
            },
            {
                "step": 2,
                "narrative": "Priya can view and transact — both 'view' and 'transact' are in her allowed_actions list. SpiceDB evaluates the caveat expression: action in allowed_actions → true.",
                "operations": [
                    {"type": "check", "resource_type": "account", "resource_id": "anita_savings", "permission": "can_view", "subject_type": "user", "subject_id": "priya", "context": {"action": "view"}, "expected": True},
                    {"type": "check", "resource_type": "account", "resource_id": "anita_savings", "permission": "can_transact", "subject_type": "user", "subject_id": "priya", "context": {"action": "transact"}, "expected": True},
                ],
            },
            {
                "step": 3,
                "narrative": "Priya CANNOT close the account. can_close requires holder relation, which Priya doesn't have — attorney is not included in can_close regardless of PoA scope.",
                "operations": [
                    {"type": "check", "resource_type": "account", "resource_id": "anita_savings", "permission": "can_close", "subject_type": "user", "subject_id": "priya", "context": {"action": "close"}, "expected": False},
                ],
            },
            {
                "step": 4,
                "narrative": "Priya CANNOT update Anita's profile. While attorney IS in can_update_profile, 'update_profile' is not in Priya's allowed_actions list — the caveat evaluates to false.",
                "operations": [
                    {"type": "check", "resource_type": "account", "resource_id": "anita_savings", "permission": "can_update_profile", "subject_type": "user", "subject_id": "priya", "context": {"action": "update_profile"}, "expected": False},
                ],
            },
        ],
    },
    {
        "id": 5,
        "title": "Bereavement — State Transitions",
        "description": "James passes away. Both his accounts enter a bereavement state (blocked flag). We demonstrate state-gated permissions, then walk through survivorship for the joint account and executor appointment.",
        "steps": [
            {
                "step": 1,
                "narrative": "Starting state: James's sole account and joint account with Sarah are both active. (This step assumes Scenarios 1-3 have been run to set up the base relationships.)",
                "operations": [
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_transact", "subject_type": "user", "subject_id": "james", "expected": True},
                    {"type": "check", "resource_type": "account", "resource_id": "joint_js", "permission": "can_transact", "subject_type": "user", "subject_id": "sarah", "expected": True},
                ],
            },
            {
                "step": 2,
                "narrative": "James passes away. Both accounts are immediately flagged with 'blocked@flag:bereavement'. The flag relation triggers is_blocked, which is subtracted from all write permissions.",
                "operations": [
                    {"type": "write", "resource_type": "account", "resource_id": "james_current", "relation": "blocked", "subject_type": "flag", "subject_id": "bereavement"},
                    {"type": "write", "resource_type": "account", "resource_id": "joint_js", "relation": "blocked", "subject_type": "flag", "subject_id": "bereavement"},
                ],
            },
            {
                "step": 3,
                "narrative": "Nobody can transact on either account — the blocked flag propagates via is_blocked. Note: can_view is NOT blocked (viewer is not state-gated), so Sarah can still see the account.",
                "operations": [
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_transact", "subject_type": "user", "subject_id": "james", "expected": False},
                    {"type": "check", "resource_type": "account", "resource_id": "joint_js", "permission": "can_transact", "subject_type": "user", "subject_id": "sarah", "expected": False},
                    {"type": "check", "resource_type": "account", "resource_id": "joint_js", "permission": "can_view", "subject_type": "user", "subject_id": "sarah", "expected": True},
                ],
            },
            {
                "step": 4,
                "narrative": "Survivorship process: James is removed as holder of the joint account. The bereavement block on the joint account is lifted. Sarah is now the effective sole holder.",
                "operations": [
                    {"type": "delete", "resource_type": "account", "resource_id": "joint_js", "relation": "holder", "subject_type": "user", "subject_id": "james"},
                    {"type": "delete", "resource_type": "account", "resource_id": "joint_js", "relation": "blocked", "subject_type": "flag", "subject_id": "bereavement"},
                    {"type": "check", "resource_type": "account", "resource_id": "joint_js", "permission": "can_transact", "subject_type": "user", "subject_id": "sarah", "expected": True},
                    {"type": "check", "resource_type": "account", "resource_id": "joint_js", "permission": "can_close", "subject_type": "user", "subject_id": "sarah", "expected": True},
                ],
            },
            {
                "step": 5,
                "narrative": "An executor (Mr. Edwards) is appointed for James's estate. He's given attorney relation with poa_scope restricted to 'view' only. The account remains blocked — even the executor can't transact.",
                "operations": [
                    {
                        "type": "write",
                        "resource_type": "account", "resource_id": "james_current",
                        "relation": "attorney",
                        "subject_type": "user", "subject_id": "edwards",
                        "caveat_name": "poa_scope",
                        "caveat_context": {"allowed_actions": ["view"]}
                    },
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_view", "subject_type": "user", "subject_id": "edwards", "context": {"action": "view"}, "expected": True},
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_transact", "subject_type": "user", "subject_id": "edwards", "context": {"action": "transact"}, "expected": False},
                ],
            },
        ],
    },
    {
        "id": 6,
        "title": "Revocation & Offboarding",
        "description": "Raj's delegation is revoked (immediate effect). Then James's account is frozen due to a fraud investigation and later unfrozen.",
        "steps": [
            {
                "step": 1,
                "narrative": "James revokes Raj's View delegation by deleting the relationship. In SpiceDB, revocation is instant — no caches, no lag. Raj immediately loses all access.",
                "operations": [
                    {"type": "delete", "resource_type": "account", "resource_id": "james_current", "relation": "delegate_view", "subject_type": "user", "subject_id": "raj"},
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_view", "subject_type": "user", "subject_id": "raj", "expected": False},
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_transact", "subject_type": "user", "subject_id": "raj", "expected": False},
                ],
            },
            {
                "step": 2,
                "narrative": "A fraud investigation triggers an account freeze on James's sole account. The blocked flag is added. Even James, as the account holder, cannot transact until it's cleared.",
                "operations": [
                    {"type": "write", "resource_type": "account", "resource_id": "james_current", "relation": "blocked", "subject_type": "flag", "subject_id": "frozen"},
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_transact", "subject_type": "user", "subject_id": "james", "expected": False},
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_view", "subject_type": "user", "subject_id": "james", "expected": True},
                ],
            },
            {
                "step": 3,
                "narrative": "Investigation cleared — account unfrozen. The blocked flag is deleted, instantly restoring James's transaction permissions. No code deployment, no cache flush needed.",
                "operations": [
                    {"type": "delete", "resource_type": "account", "resource_id": "james_current", "relation": "blocked", "subject_type": "flag", "subject_id": "frozen"},
                    {"type": "check", "resource_type": "account", "resource_id": "james_current", "permission": "can_transact", "subject_type": "user", "subject_id": "james", "expected": True},
                ],
            },
        ],
    },
    {
        "id": 7,
        "title": "The Migration Story — Shadow Mode",
        "description": "Demonstrates how to safely migrate from a legacy system to SpiceDB using shadow mode. The gateway runs both systems simultaneously, surfaces disagreements, and lets you validate before cutover.",
        "steps": [
            {
                "step": 1,
                "narrative": "The gateway routing table is shown. All permissions default to 'SpiceDB authoritative' — every check goes directly to SpiceDB with no legacy involvement.",
                "operations": [
                    {"type": "info", "message": "Current routing: all permissions → SpiceDB (authoritative). The gateway will only call SpiceDB for permission checks."},
                ],
            },
            {
                "step": 2,
                "narrative": "We switch can_transact to 'shadow mode'. Now the legacy simulator becomes authoritative for can_transact, but SpiceDB is still called in parallel. Results are compared and logged.",
                "operations": [
                    {"type": "set_routing", "permission": "can_transact", "mode": "shadow"},
                ],
            },
            {
                "step": 3,
                "narrative": "Check can_transact for Raj (who was REVOKED in Scenario 6). SpiceDB correctly says DENY. The legacy system — never updated — says ALLOW. Gateway returns ALLOW (legacy is authoritative) and flags a DISAGREEMENT.",
                "operations": [
                    {
                        "type": "check",
                        "resource_type": "account", "resource_id": "james_current",
                        "permission": "can_transact",
                        "subject_type": "user", "subject_id": "raj",
                        "expected": True,
                        "note": "Shadow mode: legacy=ALLOW (stale), spicedb=DENY → DISAGREEMENT"
                    },
                ],
            },
            {
                "step": 4,
                "narrative": "Switch can_transact back to SpiceDB authoritative. The same check now correctly returns DENY — this is the right answer. This is how you validate your migration: fix disagreements until SpiceDB agrees with your intended behaviour.",
                "operations": [
                    {"type": "set_routing", "permission": "can_transact", "mode": "spicedb"},
                    {
                        "type": "check",
                        "resource_type": "account", "resource_id": "james_current",
                        "permission": "can_transact",
                        "subject_type": "user", "subject_id": "raj",
                        "expected": False,
                        "note": "SpiceDB authoritative: DENY — Raj was revoked and SpiceDB reflects that immediately"
                    },
                ],
            },
            {
                "step": 5,
                "narrative": "The audit log is filtered to show disagreements only. Each disagreement is a data quality issue in the legacy system that needs to be resolved before cutover. In this case: Raj was revoked but the legacy system was never told.",
                "operations": [
                    {"type": "info", "message": "Filter the audit log to 'disagreements only' to see all cases where SpiceDB and legacy returned different answers. These are your migration blockers."},
                ],
            },
        ],
    },
]

# Index by ID for fast lookup
SCENARIO_INDEX = {s["id"]: s for s in SCENARIOS}


# ---------------------------------------------------------------------------
# Step execution
# ---------------------------------------------------------------------------

def get_current_step(scenario_id: int) -> int:
    with _state_lock:
        return _state.get(scenario_id, 0)


def reset_scenario(scenario_id: int) -> None:
    with _state_lock:
        _state[scenario_id] = 0


def reset_all() -> None:
    with _state_lock:
        _state.clear()


def execute_next_step(scenario_id: int, caveat_context_override: Optional[dict] = None) -> dict:
    """Execute the next step in the given scenario. Returns step result."""
    import spicedb_client as db
    from router import routing_table
    from audit import audit_log
    import legacy_simulator as legacy

    scenario = SCENARIO_INDEX.get(scenario_id)
    if not scenario:
        raise ValueError(f"Scenario {scenario_id} not found")

    with _state_lock:
        current = _state.get(scenario_id, 0)

    steps = scenario["steps"]
    if current >= len(steps):
        return {
            "scenario_id": scenario_id,
            "step_number": current,
            "total_steps": len(steps),
            "completed": True,
            "narrative": "Scenario complete.",
            "operations": [],
            "results": [],
        }

    step = steps[current]
    results = []
    executed_ops = []

    for op in step["operations"]:
        if caveat_context_override and op.get("caveat_context") is not None:
            op = {**op, "caveat_context": {**op["caveat_context"], **caveat_context_override}}
        op_type = op["type"]
        op_result = {"type": op_type}
        start = time.time()

        try:
            if op_type == "write":
                db.write_relationship(
                    resource_type=op["resource_type"],
                    resource_id=op["resource_id"],
                    relation=op["relation"],
                    subject_type=op["subject_type"],
                    subject_id=op["subject_id"],
                    caveat_name=op.get("caveat_name"),
                    caveat_context=op.get("caveat_context"),
                )
                op_result.update({
                    "resource": f"{op['resource_type']}:{op['resource_id']}",
                    "relation": op["relation"],
                    "subject": f"{op['subject_type']}:{op['subject_id']}",
                    "caveat": op.get("caveat_name"),
                    "status": "written",
                })
                audit_log.new_entry(
                    source="gateway/scenario",
                    operation="write",
                    resource_type=op["resource_type"],
                    resource_id=op["resource_id"],
                    relation=op["relation"],
                    subject_type=op["subject_type"],
                    subject_id=op["subject_id"],
                    result="written",
                    latency_ms=(time.time() - start) * 1000,
                    routing="spicedb",
                )

            elif op_type == "delete":
                db.delete_relationship(
                    resource_type=op["resource_type"],
                    resource_id=op["resource_id"],
                    relation=op["relation"],
                    subject_type=op["subject_type"],
                    subject_id=op["subject_id"],
                )
                op_result.update({
                    "resource": f"{op['resource_type']}:{op['resource_id']}",
                    "relation": op["relation"],
                    "subject": f"{op['subject_type']}:{op['subject_id']}",
                    "status": "deleted",
                })
                audit_log.new_entry(
                    source="gateway/scenario",
                    operation="delete",
                    resource_type=op["resource_type"],
                    resource_id=op["resource_id"],
                    relation=op["relation"],
                    subject_type=op["subject_type"],
                    subject_id=op["subject_id"],
                    result="deleted",
                    latency_ms=(time.time() - start) * 1000,
                    routing="spicedb",
                )

            elif op_type == "check":
                permission = op["permission"]
                resource_type = op["resource_type"]
                resource_id = op["resource_id"]
                subject_type = op["subject_type"]
                subject_id = op["subject_id"]
                context = op.get("context")
                mode = routing_table.get(permission)

                spicedb_result = None
                legacy_result = None
                final_result = None
                disagreement = False

                if mode == "spicedb":
                    r = db.check_permission(resource_type, resource_id, permission, subject_type, subject_id, context)
                    spicedb_result = "ALLOW" if r["allowed"] else ("CONDITIONAL" if r["conditional"] else "DENY")
                    final_result = spicedb_result

                elif mode == "legacy":
                    allowed = legacy.check_permission(f"{subject_type}:{subject_id}", f"{resource_type}:{resource_id}", permission)
                    legacy_result = "ALLOW" if allowed else "DENY"
                    final_result = legacy_result

                elif mode == "shadow":
                    r = db.check_permission(resource_type, resource_id, permission, subject_type, subject_id, context)
                    spicedb_result = "ALLOW" if r["allowed"] else ("CONDITIONAL" if r["conditional"] else "DENY")
                    allowed_legacy = legacy.check_permission(f"{subject_type}:{subject_id}", f"{resource_type}:{resource_id}", permission)
                    legacy_result = "ALLOW" if allowed_legacy else "DENY"
                    final_result = legacy_result  # legacy is authoritative in shadow mode
                    disagreement = spicedb_result != legacy_result

                audit_log.new_entry(
                    source="gateway/scenario",
                    operation="check",
                    resource_type=resource_type,
                    resource_id=resource_id,
                    permission=permission,
                    subject_type=subject_type,
                    subject_id=subject_id,
                    result=final_result,
                    latency_ms=(time.time() - start) * 1000,
                    routing=mode,
                    spicedb_result=spicedb_result,
                    legacy_result=legacy_result,
                    disagreement=disagreement,
                    context=context,
                )

                op_result.update({
                    "resource": f"{resource_type}:{resource_id}",
                    "permission": permission,
                    "subject": f"{subject_type}:{subject_id}",
                    "result": final_result,
                    "expected": op.get("expected"),
                    "match": (final_result == "ALLOW") == op.get("expected", True),
                    "routing": mode,
                    "spicedb_result": spicedb_result,
                    "legacy_result": legacy_result,
                    "disagreement": disagreement,
                    "context": context,
                    "note": op.get("note"),
                })

            elif op_type == "lookup_resources":
                resources = db.lookup_resources(
                    resource_type=op["resource_type"],
                    permission=op["permission"],
                    subject_type=op["subject_type"],
                    subject_id=op["subject_id"],
                )
                op_result.update({
                    "permission": op["permission"],
                    "subject": f"{op['subject_type']}:{op['subject_id']}",
                    "resources": [r["resource_id"] for r in resources],
                    "count": len(resources),
                })
                audit_log.new_entry(
                    source="gateway/scenario",
                    operation="lookup_resources",
                    resource_type=op["resource_type"],
                    permission=op["permission"],
                    subject_type=op["subject_type"],
                    subject_id=op["subject_id"],
                    result=[r["resource_id"] for r in resources],
                    latency_ms=(time.time() - start) * 1000,
                    routing="spicedb",
                )

            elif op_type == "lookup_subjects":
                subjects = db.lookup_subjects(
                    resource_type=op["resource_type"],
                    resource_id=op["resource_id"],
                    permission=op["permission"],
                    subject_type=op["subject_type"],
                )
                op_result.update({
                    "resource": f"{op['resource_type']}:{op['resource_id']}",
                    "permission": op["permission"],
                    "subjects": [s["subject_id"] for s in subjects],
                    "count": len(subjects),
                })
                audit_log.new_entry(
                    source="gateway/scenario",
                    operation="lookup_subjects",
                    resource_type=op["resource_type"],
                    resource_id=op["resource_id"],
                    permission=op["permission"],
                    subject_type=op["subject_type"],
                    result=[s["subject_id"] for s in subjects],
                    latency_ms=(time.time() - start) * 1000,
                    routing="spicedb",
                )

            elif op_type == "set_routing":
                routing_table.set(op["permission"], op["mode"])
                op_result.update({
                    "permission": op["permission"],
                    "mode": op["mode"],
                    "status": "routing updated",
                })

            elif op_type == "info":
                op_result["message"] = op.get("message", "")

        except Exception as e:
            logger.exception(f"Error executing operation {op_type}: {e}")
            op_result["error"] = str(e)
            op_result["status"] = "error"

        executed_ops.append(op_result)

    # Advance step counter
    with _state_lock:
        _state[scenario_id] = current + 1

    next_step = current + 1
    return {
        "scenario_id": scenario_id,
        "step_number": current + 1,
        "total_steps": len(steps),
        "completed": next_step >= len(steps),
        "narrative": step["narrative"],
        "operations": executed_ops,
    }
