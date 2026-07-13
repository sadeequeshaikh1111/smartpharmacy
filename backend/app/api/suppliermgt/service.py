from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.supplier import Supplier


def get_suppliers(db: Session):
    return (
        db.query(Supplier)
        .filter(Supplier.is_active == True)
        .order_by(Supplier.supplier_name.asc())
        .all()
    )


def get_supplier_by_id(db: Session, supplier_id: int):
    return db.query(Supplier).filter(Supplier.id == supplier_id).first()


def search_suppliers(db: Session, name: str = None, limit: int = 8):
    query = db.query(Supplier).filter(Supplier.is_active == True)

    if name:
        query = query.filter(Supplier.supplier_name.ilike(f"%{name}%"))

    return query.order_by(Supplier.supplier_name.asc()).limit(limit).all()


def create_supplier(db: Session, payload):
    supplier = Supplier(
        supplier_name=payload.supplier_name.strip(),
        gst_no=(payload.gst_no or "").strip() or None,
        dl_no=payload.dl_no,
        mobile=payload.mobile,
        email=payload.email,
        address=payload.address,
        is_active=True
    )

    db.add(supplier)
    db.commit()
    db.refresh(supplier)

    return supplier


def update_supplier(db: Session, supplier_id: int, payload):
    supplier = get_supplier_by_id(db, supplier_id)

    if not supplier:
        return None

    supplier.supplier_name = payload.supplier_name.strip()
    supplier.gst_no = (payload.gst_no or "").strip() or None
    supplier.dl_no = payload.dl_no
    supplier.mobile = payload.mobile
    supplier.email = payload.email
    supplier.address = payload.address

    db.commit()
    db.refresh(supplier)

    return supplier


def disable_supplier(db: Session, supplier_id: int):
    supplier = get_supplier_by_id(db, supplier_id)

    if not supplier:
        return None

    supplier.is_active = False

    db.commit()
    db.refresh(supplier)

    return supplier


def find_or_create_supplier(
    db: Session,
    supplier_name: str,
    gst_no: str = None,
    mobile: str = None,
    address: str = None,
    dl_no: str = None
):
    """
    Called from the Purchase module when a bill is entered.
    Not exposed as its own endpoint — any role that can create a
    purchase can trigger this, regardless of Supplier page access.

    Match priority:
      1. gst_no (case-insensitive) if provided
      2. supplier_name + mobile (case-insensitive) if no gst_no
      3. otherwise create a new supplier record
    """

    supplier_name = (supplier_name or "").strip()
    gst_clean = (gst_no or "").strip() or None

    if gst_clean:
        existing = (
            db.query(Supplier)
            .filter(func.lower(Supplier.gst_no) == gst_clean.lower())
            .first()
        )
        if existing:
            return existing

    if mobile:
        existing = (
            db.query(Supplier)
            .filter(
                func.lower(func.trim(Supplier.supplier_name)) == supplier_name.lower(),
                Supplier.mobile == mobile
            )
            .first()
        )
        if existing:
            return existing

    supplier = Supplier(
        supplier_name=supplier_name,
        gst_no=gst_clean,
        dl_no=dl_no,
        mobile=mobile,
        address=address,
        is_active=True
    )

    db.add(supplier)
    db.commit()
    db.refresh(supplier)

    return supplier