"""
Accounts Service — thin service that delegates all AuthZ to the gateway.
"""
import os
import time
import httpx
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

GATEWAY_URL = os.getenv("GATEWAY_URL", "http://gateway:8000")
SERVICE_NAME = os.getenv("SERVICE_NAME", "accounts-service")

app = FastAPI(title="Accounts Service")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# Fake but realistic account data
ACCOUNT_DATA = {
    "james_current": {
        "id": "james_current",
        "name": "Current Account",
        "holder": "James Carter",
        "account_number": "78901234",
        "sort_code": "12-34-56",
        "balance": 12450.00,
        "currency": "GBP",
        "type": "Current",
        "status": "Active",
        "transactions": [
            {"date": "2025-03-15", "description": "Direct Debit — BT Group", "amount": -45.00},
            {"date": "2025-03-14", "description": "Transfer In — Sarah Mitchell", "amount": 250.00},
            {"date": "2025-03-13", "description": "AMZN UK Marketplace", "amount": -89.99},
            {"date": "2025-03-12", "description": "Salary — Hartley & Co", "amount": 3200.00},
            {"date": "2025-03-10", "description": "Costa Coffee", "amount": -4.85},
            {"date": "2025-03-08", "description": "Council Tax DD", "amount": -148.00},
            {"date": "2025-03-05", "description": "TfL Contactless", "amount": -2.90},
        ],
    },
    "joint_js": {
        "id": "joint_js",
        "name": "Joint Account",
        "holder": "James Carter & Sarah Mitchell",
        "account_number": "11223344",
        "sort_code": "12-34-56",
        "balance": 8750.00,
        "currency": "GBP",
        "type": "Joint Current",
        "status": "Active",
        "transactions": [
            {"date": "2025-03-15", "description": "Ocado Grocery Delivery", "amount": -134.50},
            {"date": "2025-03-12", "description": "Mortgage DD — Halifax", "amount": -1250.00},
            {"date": "2025-03-10", "description": "John Lewis Partnership", "amount": -89.00},
            {"date": "2025-03-05", "description": "Utility Bill — E.ON", "amount": -62.40},
            {"date": "2025-03-01", "description": "Transfer In — James Carter", "amount": 2000.00},
        ],
    },
    "anita_savings": {
        "id": "anita_savings",
        "name": "ISA Savings Account",
        "holder": "Anita Sharma",
        "account_number": "87654321",
        "sort_code": "65-43-21",
        "balance": 45200.00,
        "currency": "GBP",
        "type": "Cash ISA",
        "status": "Active",
        "transactions": [
            {"date": "2025-03-01", "description": "Interest Credit", "amount": 188.33},
            {"date": "2025-02-01", "description": "Interest Credit", "amount": 181.20},
            {"date": "2025-01-15", "description": "Deposit", "amount": 5000.00},
            {"date": "2025-01-01", "description": "Interest Credit", "amount": 175.40},
        ],
    },
}

ALL_ACCOUNT_IDS = list(ACCOUNT_DATA.keys())

ALL_PERMISSIONS = [
    "can_view", "can_transact", "can_manage_payees", "can_freeze",
    "can_delegate", "can_manage_holders", "can_close", "can_contact_bank",
    "can_complete_kyc", "can_update_profile", "can_configure_notifications",
    "can_cancel_scheduled",
]


def gateway_post(path: str, body: dict) -> dict:
    """Call the gateway and return the response."""
    with httpx.Client(timeout=10.0) as client:
        resp = client.post(f"{GATEWAY_URL}{path}", json=body)
        resp.raise_for_status()
        return resp.json()


@app.get("/accounts")
def list_accounts(user: str = Query(..., description="User ID (without 'user:' prefix)")):
    """Return all accounts the user can view."""
    start = time.time()
    try:
        result = gateway_post("/api/lookup/resources", {
            "resource_type": "account",
            "permission": "can_view",
            "subject_type": "user",
            "subject_id": user,
            "source": SERVICE_NAME,
        })
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Gateway error: {e}")

    account_ids = [r["resource_id"] for r in result.get("resources", [])]
    accounts = []
    for aid in account_ids:
        if aid in ACCOUNT_DATA:
            accounts.append({k: v for k, v in ACCOUNT_DATA[aid].items() if k != "transactions"})

    return {
        "accounts": accounts,
        "user": user,
        "gateway_latency_ms": result.get("latency_ms"),
        "total_latency_ms": round((time.time() - start) * 1000, 2),
    }


@app.get("/accounts/{account_id}")
def get_account(
    account_id: str,
    user: str = Query(...),
    poa_action: str = Query(default=None, description="PoA action context (e.g. 'view')"),
):
    """Return account detail + full permission map for this user."""
    if account_id not in ACCOUNT_DATA:
        raise HTTPException(status_code=404, detail="Account not found")

    account = ACCOUNT_DATA[account_id]
    perm_map = {}
    context = {"action": poa_action} if poa_action else None

    for permission in ALL_PERMISSIONS:
        try:
            # For PoA permissions, pass the action context
            perm_context = None
            if context and permission in (
                "can_view", "can_transact", "can_manage_payees",
                "can_complete_kyc", "can_update_profile", "can_freeze",
                "can_close", "can_cancel_scheduled",
            ):
                perm_context = {"action": permission.replace("can_", "")}

            result = gateway_post("/api/check", {
                "resource_type": "account",
                "resource_id": account_id,
                "permission": permission,
                "subject_type": "user",
                "subject_id": user,
                "context": perm_context,
                "source": SERVICE_NAME,
            })
            perm_map[permission] = {
                "allowed": result["allowed"],
                "result": result["result"],
                "reason": result.get("reason"),
                "routing": result.get("routing"),
                "disagreement": result.get("disagreement", False),
            }
        except Exception as e:
            perm_map[permission] = {"allowed": False, "result": "ERROR", "reason": str(e)}

    return {
        "account": account,
        "permissions": perm_map,
        "user": user,
    }


@app.get("/health")
def health():
    return {"status": "ok", "service": SERVICE_NAME}
