"""
Legacy permission simulator.

Mimics a legacy authorization system with stale/hardcoded data.
Intentionally diverges from SpiceDB in specific cases to demonstrate
why shadow mode matters (e.g., Raj still has access after revocation).
"""

# Pre-populated "stale" data — represents what an old system would say.
# NOTE: Raj was revoked in Scenario 6, but legacy still shows him as allowed.
# This is the key divergence point for the shadow mode demo.
LEGACY_PERMISSIONS: dict[tuple, bool] = {
    # James — Current Account
    ("user:james", "account:james_current", "can_view"): True,
    ("user:james", "account:james_current", "can_transact"): True,
    ("user:james", "account:james_current", "can_manage_payees"): True,
    ("user:james", "account:james_current", "can_freeze"): True,
    ("user:james", "account:james_current", "can_delegate"): True,
    ("user:james", "account:james_current", "can_manage_holders"): True,
    ("user:james", "account:james_current", "can_close"): True,
    ("user:james", "account:james_current", "can_contact_bank"): True,
    ("user:james", "account:james_current", "can_configure_notifications"): True,
    ("user:james", "account:james_current", "can_cancel_scheduled"): True,

    # James — Joint Account
    ("user:james", "account:joint_js", "can_view"): True,
    ("user:james", "account:joint_js", "can_transact"): True,
    ("user:james", "account:joint_js", "can_manage_payees"): True,
    ("user:james", "account:joint_js", "can_freeze"): True,
    ("user:james", "account:joint_js", "can_contact_bank"): True,

    # Sarah — Joint Account
    ("user:sarah", "account:joint_js", "can_view"): True,
    ("user:sarah", "account:joint_js", "can_transact"): True,
    ("user:sarah", "account:joint_js", "can_manage_payees"): True,
    ("user:sarah", "account:joint_js", "can_freeze"): True,
    ("user:sarah", "account:joint_js", "can_contact_bank"): True,

    # Raj — STALE: Raj was granted View delegation then REVOKED in Scenario 6,
    # but legacy system was never updated. This causes the shadow mode disagreement.
    ("user:raj", "account:james_current", "can_view"): True,
    ("user:raj", "account:james_current", "can_transact"): True,
    ("user:raj", "account:james_current", "can_contact_bank"): True,
    ("user:raj", "account:james_current", "can_cancel_scheduled"): True,

    # Priya — PoA attorney for Anita
    ("user:priya", "account:anita_savings", "can_view"): True,
    ("user:priya", "account:anita_savings", "can_transact"): True,
    ("user:priya", "account:anita_savings", "can_manage_payees"): True,
    ("user:priya", "account:anita_savings", "can_complete_kyc"): True,
    ("user:priya", "account:anita_savings", "can_contact_bank"): True,

    # Anita
    ("user:anita", "account:anita_savings", "can_view"): True,
    ("user:anita", "account:anita_savings", "can_transact"): True,
    ("user:anita", "account:anita_savings", "can_manage_payees"): True,
    ("user:anita", "account:anita_savings", "can_close"): True,
    ("user:anita", "account:anita_savings", "can_delegate"): True,
    ("user:anita", "account:anita_savings", "can_contact_bank"): True,
}


def check_permission(subject_id: str, resource_id: str, permission: str) -> bool:
    """Check if subject has permission on resource according to the legacy system."""
    # Prepend type prefixes if not present
    if not subject_id.startswith("user:"):
        subject_id = f"user:{subject_id}"
    if not resource_id.startswith("account:"):
        resource_id = f"account:{resource_id}"

    return LEGACY_PERMISSIONS.get((subject_id, resource_id, permission), False)


def get_reason(subject_id: str, resource_id: str, permission: str) -> str:
    """Return a human-readable reason for the legacy decision."""
    allowed = check_permission(subject_id, resource_id, permission)
    if allowed:
        return "Legacy system: permission granted (static rule)"
    return "Legacy system: no matching rule found"
