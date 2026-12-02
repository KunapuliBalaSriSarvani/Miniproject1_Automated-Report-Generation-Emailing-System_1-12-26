"""Stakeholders / Customers Router (from original ER Diagram)."""
from fastapi import APIRouter, Depends, HTTPException

from app.core.security import get_current_user
from app.dao.daos import AuditDAO, CustomerDAO
from app.schemas.models import CustomerCreate

router = APIRouter(prefix="/api/customers", tags=["Stakeholders"])


@router.get("")
def list_customers(user=Depends(get_current_user)):
    customers = CustomerDAO().list_by_org(user["organization_id"], limit=200)
    return {"customers": customers}


@router.post("")
def create_customer(payload: CustomerCreate, user=Depends(get_current_user)):
    cust = CustomerDAO().create(
        {
            "organization_id": user["organization_id"],
            "name": payload.name,
            "email": str(payload.email),
            "phone_number": payload.phone_number,
            "department": payload.department,
            "role_title": payload.role_title,
            "is_active": True,
        }
    )
    AuditDAO().log(
        organization_id=user["organization_id"],
        action="stakeholder_added",
        resource_type="customer",
        resource_id=cust["id"],
        user_id=user["id"],
        user_email=user["email"],
        level="info",
        details={"name": payload.name, "email": str(payload.email)},
    )
    return {"customer": cust}


@router.delete("/{customer_id}")
def delete_customer(customer_id: str, user=Depends(get_current_user)):
    ok = CustomerDAO().delete_by_id(customer_id, user["organization_id"])
    if not ok:
        raise HTTPException(status_code=404, detail="Stakeholder not found.")
    return {"deleted": True}
