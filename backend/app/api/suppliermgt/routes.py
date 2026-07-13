from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List

from app.db.database import get_db
from app.api.auth.dependency import get_current_user, require_role
from app.models.user import User

from app.api.suppliermgt import service
from app.api.suppliermgt.schema import SupplierCreate, SupplierUpdate, SupplierResponse


router = APIRouter(prefix="/suppliers", tags=["Suppliers"])


@router.get("/", response_model=List[SupplierResponse])
def get_all_suppliers(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN", "OWNER", "MANAGER"))
):
    return service.get_suppliers(db)


# Open to any authenticated role — used for autosuggest during purchase entry
@router.get("/search", response_model=List[SupplierResponse])
def search_suppliers(
    name: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return service.search_suppliers(db, name=name)


@router.post("/", response_model=SupplierResponse)
def create_supplier(
    payload: SupplierCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN", "OWNER", "MANAGER"))
):
    return service.create_supplier(db, payload)


@router.get("/{supplier_id}", response_model=SupplierResponse)
def get_supplier(
    supplier_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN", "OWNER", "MANAGER"))
):
    supplier = service.get_supplier_by_id(db, supplier_id)

    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    return supplier


@router.put("/{supplier_id}", response_model=SupplierResponse)
def update_supplier(
    supplier_id: int,
    payload: SupplierUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN", "OWNER", "MANAGER"))
):
    supplier = service.update_supplier(db, supplier_id, payload)

    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    return supplier


@router.delete("/{supplier_id}")
def disable_supplier(
    supplier_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN", "OWNER", "MANAGER"))
):
    supplier = service.disable_supplier(db, supplier_id)

    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    return {"message": "Supplier disabled successfully"}