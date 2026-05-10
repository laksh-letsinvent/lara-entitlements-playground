"""
Cards Service — thin service that delegates all AuthZ to the gateway.
"""
import os
import httpx
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

GATEWAY_URL = os.getenv("GATEWAY_URL", "http://gateway:8000")
SERVICE_NAME = os.getenv("SERVICE_NAME", "cards-service")

app = FastAPI(title="Cards Service")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# Fake card data keyed by account
CARDS = {
    "james_current": [
        {"card_id": "CARD-JC-001", "last_four": "4821", "type": "Debit", "status": "Active", "expiry": "03/28"},
        {"card_id": "CARD-JC-002", "last_four": "9134", "type": "Debit (Contactless)", "status": "Active", "expiry": "11/27"},
    ],
    "joint_js": [
        {"card_id": "CARD-JS-001", "last_four": "7732", "type": "Joint Debit", "status": "Active", "expiry": "06/28"},
    ],
    "anita_savings": [],
}


class FreezeRequest(BaseModel):
    user: str
    account_id: str
    card_id: str
    context: Optional[dict] = None


def gateway_check(user: str, account_id: str, permission: str, context: Optional[dict] = None) -> dict:
    with httpx.Client(timeout=10.0) as client:
        resp = client.post(f"{GATEWAY_URL}/api/check", json={
            "resource_type": "account",
            "resource_id": account_id,
            "permission": permission,
            "subject_type": "user",
            "subject_id": user,
            "context": context,
            "source": SERVICE_NAME,
        })
        resp.raise_for_status()
        return resp.json()


@app.get("/cards")
def list_cards(
    user: str = Query(...),
    account: str = Query(...),
    context: Optional[str] = Query(default=None),
):
    """List cards for an account — requires can_view."""
    try:
        result = gateway_check(user, account, "can_view")
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Gateway error: {e}")

    if not result["allowed"]:
        return {
            "cards": [],
            "message": f"Access denied: {result.get('reason', 'No permission')}",
            "permission_result": result,
        }

    cards = CARDS.get(account, [])
    return {
        "cards": cards,
        "account_id": account,
        "permission_result": result,
    }


@app.post("/cards/freeze")
def freeze_card(req: FreezeRequest):
    """Freeze a card — requires can_freeze on the account."""
    try:
        result = gateway_check(req.user, req.account_id, "can_freeze", req.context)
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Gateway error: {e}")

    if not result["allowed"]:
        return {
            "success": False,
            "message": f"Card freeze denied: {result.get('reason', 'Insufficient permissions')}",
            "permission_result": result,
        }

    return {
        "success": True,
        "message": f"Card ending {req.card_id[-4:]} has been frozen successfully.",
        "card_id": req.card_id,
        "permission_result": result,
    }


@app.post("/cards/unfreeze")
def unfreeze_card(req: FreezeRequest):
    """Unfreeze a card — requires can_freeze on the account."""
    try:
        result = gateway_check(req.user, req.account_id, "can_freeze", req.context)
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Gateway error: {e}")

    if not result["allowed"]:
        return {
            "success": False,
            "message": f"Card unfreeze denied: {result.get('reason', 'Insufficient permissions')}",
            "permission_result": result,
        }

    return {
        "success": True,
        "message": f"Card ending {req.card_id[-4:]} has been unfrozen.",
        "card_id": req.card_id,
        "permission_result": result,
    }


@app.get("/health")
def health():
    return {"status": "ok", "service": SERVICE_NAME}
