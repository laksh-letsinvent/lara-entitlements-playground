"""
Routing table for the permission gateway.

Each permission can be routed to:
  - "spicedb": SpiceDB is authoritative. Only SpiceDB is called.
  - "legacy":  Legacy simulator is authoritative. Only legacy is called.
  - "shadow":  Both are called. Legacy is authoritative but disagreements are logged.
"""
from threading import Lock

ALL_PERMISSIONS = [
    "can_view",
    "can_view_documents",
    "can_view_payments",
    "can_transact",
    "can_manage_payees",
    "can_cancel_scheduled",
    "can_freeze",
    "can_delegate",
    "can_manage_holders",
    "can_close",
    "can_contact_bank",
    "can_complete_kyc",
    "can_update_profile",
    "can_configure_notifications",
]

VALID_MODES = {"spicedb", "legacy", "shadow"}


class RoutingTable:
    def __init__(self):
        self._table: dict[str, str] = {p: "spicedb" for p in ALL_PERMISSIONS}
        self._lock = Lock()

    def get(self, permission: str) -> str:
        with self._lock:
            return self._table.get(permission, "spicedb")

    def set(self, permission: str, mode: str) -> None:
        if mode not in VALID_MODES:
            raise ValueError(f"Invalid mode '{mode}'. Must be one of: {VALID_MODES}")
        with self._lock:
            self._table[permission] = mode

    def get_all(self) -> dict[str, str]:
        with self._lock:
            return dict(self._table)

    def reset(self) -> None:
        with self._lock:
            self._table = {p: "spicedb" for p in ALL_PERMISSIONS}


# Global instance
routing_table = RoutingTable()
