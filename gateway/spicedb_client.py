"""
SpiceDB gRPC client wrapper.

Uses grpc.insecure_channel() (no TLS) and passes the preshared bearer token
as call metadata on every request — the correct pattern for local SpiceDB.
"""
import os
import time
import logging
from typing import Optional

from google.protobuf import struct_pb2
from google.protobuf.json_format import MessageToDict

logger = logging.getLogger(__name__)


def _perm_name(p) -> str:
    """Safely get permissionship name from int or enum (handles protobuf 4.x)."""
    if hasattr(p, 'name'):
        return p.name
    names = {
        0: "PERMISSIONSHIP_UNSPECIFIED",
        1: "PERMISSIONSHIP_NO_PERMISSION",
        2: "PERMISSIONSHIP_HAS_PERMISSION",
        3: "PERMISSIONSHIP_CONDITIONAL_PERMISSION",
    }
    return names.get(int(p), f"PERMISSIONSHIP_{p}")

SPICEDB_ENDPOINT = os.getenv("SPICEDB_ENDPOINT", "spicedb:50051")
SPICEDB_KEY = os.getenv("SPICEDB_KEY", "entitlements-playground-dev-key")
SCHEMA_PATH = os.getenv("SCHEMA_PATH", "/app/schema.zed")

# Bearer token sent as metadata on every call
_META = [("authorization", f"Bearer {SPICEDB_KEY}")]

_perms_stub = None
_schema_stub = None


def _get_stubs():
    """Return (permissions_stub, schema_stub), creating them on first call."""
    global _perms_stub, _schema_stub
    if _perms_stub is not None:
        return _perms_stub, _schema_stub

    import grpc
    channel = grpc.insecure_channel(SPICEDB_ENDPOINT)

    # authzed-py re-exports the stub classes from authzed.api.v1
    try:
        from authzed.api.v1 import PermissionsServiceStub, SchemaServiceStub
    except ImportError:
        # Fallback to the generated grpc modules directly
        from authzed.api.v1.permission_service_pb2_grpc import PermissionsServiceStub
        from authzed.api.v1.schema_service_pb2_grpc import SchemaServiceStub

    _perms_stub = PermissionsServiceStub(channel)
    _schema_stub = SchemaServiceStub(channel)
    return _perms_stub, _schema_stub


def _dict_to_struct(d: dict) -> struct_pb2.Struct:
    s = struct_pb2.Struct()
    s.update(d)
    return s


def wait_for_spicedb(max_attempts: int = 30, delay: float = 3.0) -> None:
    """Block until SpiceDB is reachable and accepting requests."""
    import grpc
    from authzed.api.v1 import ReadSchemaRequest
    for attempt in range(1, max_attempts + 1):
        try:
            _, schema_stub = _get_stubs()
            schema_stub.ReadSchema(ReadSchemaRequest(), metadata=_META)
            logger.info("SpiceDB is ready!")
            return
        except grpc.RpcError as e:
            # NOT_FOUND = "no schema defined yet" — SpiceDB IS up and accepting calls.
            # That's exactly when we want to proceed and write the schema.
            if e.code() == grpc.StatusCode.NOT_FOUND:
                logger.info("SpiceDB is ready (no schema yet — will load now)")
                return
            logger.info(f"Attempt {attempt}/{max_attempts}: SpiceDB not ready — {e.code()}: {e.details()}")
            time.sleep(delay)
        except Exception as e:
            logger.info(f"Attempt {attempt}/{max_attempts}: SpiceDB not ready — {e}")
            time.sleep(delay)
    raise RuntimeError("SpiceDB did not become ready in time. Check docker-compose logs.")


def load_schema(schema_text: str) -> None:
    from authzed.api.v1 import WriteSchemaRequest
    _, schema_stub = _get_stubs()
    schema_stub.WriteSchema(WriteSchemaRequest(schema=schema_text), metadata=_META)
    logger.info("Schema loaded into SpiceDB")


def check_permission(
    resource_type: str,
    resource_id: str,
    permission: str,
    subject_type: str,
    subject_id: str,
    context: Optional[dict] = None,
) -> dict:
    from authzed.api.v1 import (
        CheckPermissionRequest,
        CheckPermissionResponse,
        ObjectReference,
        SubjectReference,
        Consistency,
    )
    perms, _ = _get_stubs()

    req_kwargs = dict(
        resource=ObjectReference(object_type=resource_type, object_id=resource_id),
        permission=permission,
        subject=SubjectReference(
            object=ObjectReference(object_type=subject_type, object_id=subject_id)
        ),
        consistency=Consistency(fully_consistent=True),
    )
    if context:
        req_kwargs["context"] = _dict_to_struct(context)

    resp = perms.CheckPermission(CheckPermissionRequest(**req_kwargs), metadata=_META)

    P = CheckPermissionResponse.Permissionship
    allowed = resp.permissionship == P.PERMISSIONSHIP_HAS_PERMISSION
    conditional = resp.permissionship == P.PERMISSIONSHIP_CONDITIONAL_PERMISSION

    return {
        "allowed": allowed,
        "conditional": conditional,
        "permissionship": _perm_name(resp.permissionship),
    }


def write_relationship(
    resource_type: str,
    resource_id: str,
    relation: str,
    subject_type: str,
    subject_id: str,
    caveat_name: Optional[str] = None,
    caveat_context: Optional[dict] = None,
) -> None:
    from authzed.api.v1 import (
        WriteRelationshipsRequest,
        RelationshipUpdate,
        Relationship,
        ObjectReference,
        SubjectReference,
        ContextualizedCaveat,
    )
    perms, _ = _get_stubs()

    rel = Relationship(
        resource=ObjectReference(object_type=resource_type, object_id=resource_id),
        relation=relation,
        subject=SubjectReference(
            object=ObjectReference(object_type=subject_type, object_id=subject_id)
        ),
    )
    if caveat_name:
        caveat = ContextualizedCaveat(caveat_name=caveat_name)
        if caveat_context:
            caveat.context.update(caveat_context)
        rel.optional_caveat.CopyFrom(caveat)

    perms.WriteRelationships(
        WriteRelationshipsRequest(
            updates=[RelationshipUpdate(
                operation=RelationshipUpdate.Operation.OPERATION_TOUCH,
                relationship=rel,
            )]
        ),
        metadata=_META,
    )


def delete_relationship(
    resource_type: str,
    resource_id: str,
    relation: str,
    subject_type: str,
    subject_id: str,
) -> None:
    from authzed.api.v1 import (
        WriteRelationshipsRequest,
        RelationshipUpdate,
        Relationship,
        ObjectReference,
        SubjectReference,
    )
    perms, _ = _get_stubs()

    perms.WriteRelationships(
        WriteRelationshipsRequest(
            updates=[RelationshipUpdate(
                operation=RelationshipUpdate.Operation.OPERATION_DELETE,
                relationship=Relationship(
                    resource=ObjectReference(object_type=resource_type, object_id=resource_id),
                    relation=relation,
                    subject=SubjectReference(
                        object=ObjectReference(object_type=subject_type, object_id=subject_id)
                    ),
                )
            )]
        ),
        metadata=_META,
    )


def read_relationships() -> list:
    """Read all account relationships from SpiceDB."""
    from authzed.api.v1 import (
        ReadRelationshipsRequest,
        RelationshipFilter,
        Consistency,
    )
    perms, _ = _get_stubs()
    results = []

    stream = perms.ReadRelationships(
        ReadRelationshipsRequest(
            relationship_filter=RelationshipFilter(resource_type="account"),
            consistency=Consistency(fully_consistent=True),
        ),
        metadata=_META,
    )

    for resp in stream:
        rel = resp.relationship
        entry = {
            "resource_type": rel.resource.object_type,
            "resource_id": rel.resource.object_id,
            "relation": rel.relation,
            "subject_type": rel.subject.object.object_type,
            "subject_id": rel.subject.object.object_id,
        }
        if rel.optional_caveat.caveat_name:
            entry["caveat"] = {
                "name": rel.optional_caveat.caveat_name,
                "context": MessageToDict(rel.optional_caveat.context),
            }
        results.append(entry)

    return results


def lookup_resources(
    resource_type: str,
    permission: str,
    subject_type: str,
    subject_id: str,
) -> list:
    from authzed.api.v1 import (
        LookupResourcesRequest,
        ObjectReference,
        SubjectReference,
        Consistency,
    )
    perms, _ = _get_stubs()
    results = []

    stream = perms.LookupResources(
        LookupResourcesRequest(
            resource_object_type=resource_type,
            permission=permission,
            subject=SubjectReference(
                object=ObjectReference(object_type=subject_type, object_id=subject_id)
            ),
            consistency=Consistency(fully_consistent=True),
        ),
        metadata=_META,
    )

    for resp in stream:
        results.append({
            "resource_id": resp.resource_object_id,
            "permissionship": _perm_name(resp.permissionship),
        })

    return results


def lookup_subjects(
    resource_type: str,
    resource_id: str,
    permission: str,
    subject_type: str,
) -> list:
    from authzed.api.v1 import (
        LookupSubjectsRequest,
        ObjectReference,
        Consistency,
    )
    perms, _ = _get_stubs()
    results = []

    stream = perms.LookupSubjects(
        LookupSubjectsRequest(
            resource=ObjectReference(object_type=resource_type, object_id=resource_id),
            permission=permission,
            subject_object_type=subject_type,
            consistency=Consistency(fully_consistent=True),
        ),
        metadata=_META,
    )

    for resp in stream:
        results.append({
            "subject_id": resp.subject.subject_object_id,
            "permissionship": _perm_name(resp.permissionship),
        })

    return results


def delete_all_relationships() -> None:
    """Delete all relationships — used for scenario reset."""
    from authzed.api.v1 import (
        DeleteRelationshipsRequest,
        RelationshipFilter,
    )
    perms, _ = _get_stubs()
    perms.DeleteRelationships(
        DeleteRelationshipsRequest(
            relationship_filter=RelationshipFilter(resource_type="account"),
        ),
        metadata=_META,
    )
    logger.info("All account relationships deleted")
