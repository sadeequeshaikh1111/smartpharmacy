from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.api.auth.dependency import require_role
from app.models.user import User

from app.api.purchases import service
from app.api.purchases.schema import (
    PurchaseCreate,
    PurchaseUpdate,
    PurchaseResponse,
    PurchaseListItem,
    PurchaseListResponse,
)

PURCHASE_ROLES = ("OWNER", "ADMIN", "MANAGER", "EXECUTIVE")

router = APIRouter(
    prefix="/purchases",
    tags=["Purchases"]
)


@router.post("/", response_model=PurchaseResponse)
def create_purchase(
    payload: PurchaseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*PURCHASE_ROLES))
):
    return service.create_purchase(
        db,
        pharmacy_id=current_user.pharmacy_id,
        user_id=current_user.id,
        payload=payload
    )


@router.get("/", response_model=PurchaseListResponse)
def list_purchases(
    invoice_no: Optional[str] = Query(None),
    supplier_name: Optional[str] = Query(None),
    status: Optional[str] = Query(None, description="Single value or comma-separated, e.g. 'CONFIRMED,CANCELLED'"),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*PURCHASE_ROLES))
):
    items, total = service.list_purchases(
        db,
        pharmacy_id=current_user.pharmacy_id,
        invoice_no=invoice_no,
        supplier_name=supplier_name,
        status=status,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size,
    )

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/{purchase_id}", response_model=PurchaseResponse)
def get_purchase(
    purchase_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*PURCHASE_ROLES))
):
    return service.get_purchase(
        db,
        purchase_id=purchase_id,
        pharmacy_id=current_user.pharmacy_id
    )


@router.put("/{purchase_id}", response_model=PurchaseResponse)
def update_purchase(
    purchase_id: int,
    payload: PurchaseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*PURCHASE_ROLES))
):
    return service.update_purchase(
        db,
        purchase_id=purchase_id,
        pharmacy_id=current_user.pharmacy_id,
        payload=payload
    )


@router.delete("/{purchase_id}")
def delete_purchase(
    purchase_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*PURCHASE_ROLES))
):
    service.delete_purchase(
        db,
        purchase_id=purchase_id,
        pharmacy_id=current_user.pharmacy_id
    )
    return {"message": "Draft purchase deleted"}


@router.post("/{purchase_id}/confirm", response_model=PurchaseResponse)
def confirm_purchase(
    purchase_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(*PURCHASE_ROLES))
):
    return service.confirm_purchase(
        db,
        purchase_id=purchase_id,
        pharmacy_id=current_user.pharmacy_id,
        user_id=current_user.id
    )