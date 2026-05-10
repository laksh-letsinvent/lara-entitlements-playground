import time
import uuid
import sqlite3
from dataclasses import dataclass, field
from typing import Optional, Any
from threading import Lock

_DB_PATH = "/app/audit.db"


@dataclass
class AuditEntry:
    id: str
    timestamp: float
    source: str          # "gateway", "accounts-service", "payments-service", "cards-service"
    operation: str       # "check", "write", "delete", "lookup_resources", "lookup_subjects"
    resource_type: Optional[str] = None
    resource_id: Optional[str] = None
    relation: Optional[str] = None
    subject_type: Optional[str] = None
    subject_id: Optional[str] = None
    permission: Optional[str] = None
    result: Any = None   # "ALLOW", "DENY", "CONDITIONAL", list, etc.
    latency_ms: float = 0.0
    routing: str = "spicedb"   # "spicedb" | "legacy" | "shadow"
    spicedb_result: Optional[Any] = None
    legacy_result: Optional[Any] = None
    disagreement: bool = False
    context: Optional[dict] = None
    reason: Optional[str] = None

    def to_dict(self):
        return {
            "id": self.id,
            "timestamp": self.timestamp,
            "timestamp_human": time.strftime("%H:%M:%S", time.localtime(self.timestamp)),
            "source": self.source,
            "operation": self.operation,
            "resource_type": self.resource_type,
            "resource_id": self.resource_id,
            "relation": self.relation,
            "subject_type": self.subject_type,
            "subject_id": self.subject_id,
            "permission": self.permission,
            "result": self.result,
            "latency_ms": round(self.latency_ms, 2),
            "routing": self.routing,
            "spicedb_result": self.spicedb_result,
            "legacy_result": self.legacy_result,
            "disagreement": self.disagreement,
            "context": self.context,
            "reason": self.reason,
        }


class AuditLog:
    def __init__(self, max_entries: int = 500):
        self._entries: list[AuditEntry] = []
        self._lock = Lock()
        self._max_entries = max_entries

    def add(self, entry: AuditEntry) -> AuditEntry:
        with self._lock:
            self._entries.append(entry)
            if len(self._entries) > self._max_entries:
                self._entries = self._entries[-self._max_entries:]
        return entry

    def new_entry(self, **kwargs) -> AuditEntry:
        entry = AuditEntry(
            id=str(uuid.uuid4())[:8],
            timestamp=time.time(),
            **kwargs
        )
        return self.add(entry)

    def get_all(self, limit: int = 100, disagreements_only: bool = False) -> list:
        with self._lock:
            entries = list(self._entries)
        if disagreements_only:
            entries = [e for e in entries if e.disagreement]
        return [e.to_dict() for e in entries[-limit:]]

    def clear(self):
        with self._lock:
            self._entries.clear()


# Global instance
audit_log = AuditLog()
