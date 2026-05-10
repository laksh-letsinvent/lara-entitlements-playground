"""
Payments Service — thin service that delegates all AuthZ to the gateway.
"""
import os
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

GATEWAY_URL = os.getenv("GATEWAY_URL", "http://gateway:8000")
SERVICE_NAME = os.getenv("SERVICE_NAME", "payments-service")

app = FastAPI(title="Payments Service")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


class PaymentRequest(BaseModel):
    user: str                    # user ID (without prefix)
    account_id: str              # source account
    payee: str
    amount: float
    reference: Optional[str] = None
    context: Optional[dict] = None  # e.g. PoA action context


class PayeeRequest(BaseModel):
    user: str
    account_id: str
    payee_name: str
    sort_code: str
    account_number: str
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


@app.post("/payments/initiate")
def initiate_payment(req: PaymentRequest):
    """Initiate a payment — requires can_transact on source account."""
    try:
        result = gateway_check(req.user, req.account_id, "can_transact", req.context)
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Gateway error: {e}")

    if not result["allowed"]:
        return {
            "success": False,
            "message": f"Payment denied: {result.get('reason', 'Insufficient permissions')}",
            "permission_result": result,
        }

    # Simulate payment processing
    return {
        "success": True,
        "message": f"Payment of £{req.amount:.2f} to {req.payee} initiated successfully.",
        "transaction_id": f"TXN-{hash(f'{req.user}{req.amount}{req.payee}') % 100000:05d}",
        "reference": req.reference or "No reference",
        "permission_result": result,
    }


@app.post("/payments/payee")
def add_payee(req: PayeeRequest):
    """Add a new payee — requires can_manage_payees."""
    try:
        result = gateway_check(req.user, req.account_id, "can_manage_payees", req.context)
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Gateway error: {e}")

    if not result["allowed"]:
        return {
            "success": False,
            "message": f"Payee management denied: {result.get('reason', 'Insufficient permissions')}",
            "permission_result": result,
        }

    return {
        "success": True,
        "message": f"Payee '{req.payee_name}' ({req.sort_code} {req.account_number}) added successfully.",
        "payee_id": f"PAY-{hash(req.payee_name) % 10000:04d}",
        "permission_result": result,
    }


@app.get("/health")
def health():
    return {"status": "ok", "service": SERVICE_NAME}
