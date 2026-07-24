from datetime import datetime, date
from decimal import Decimal
from typing import Optional

from sqlalchemy.orm import Session, joinedload
from fastapi import HTTPException

from app.models.purchase_master import PurchaseMaster
from app.models.purchase_detail import PurchaseDetail
from app.models.supplier import Supplier
from app.models.medicine_master import MedicineMaster

from app.api.suppliermgt import service as supplier_service
from app.api.purchases.schema import PurchaseCreate, PurchaseUpdate


# ---------------------------------------------------------------------------
# Supplier
# ---------------------------------------------------------------------------

def get_or_create_supplier(db: Session, payload: PurchaseCreate) -> Supplier:
    """
    If supplier_id is given, reuse that exact supplier record.
    Otherwise defer to the existing find_or_create_supplier (matches on
    gst_no first, then supplier_name + mobile, else creates a new one) —
    the same dedup logic already used by Supplier Management, so a user
    entering a purchase never has to visit that page directly.
    """

    if payload.supplier_id:
        supplier = supplier_service.get_supplier_by_id(db, payload.supplier_id)
        if not supplier:
            raise HTTPException(status_code=404, detail="Supplier not found")
        return supplier

    return supplier_service.find_or_create_supplier(
        db,
        supplier_name=payload.supplier_name,
        gst_no=payload.supplier_gst_no,
        mobile=payload.supplier_mobile,
        address=payload.supplier_address,
        dl_no=payload.supplier_dl_no,
    )


# ---------------------------------------------------------------------------
# Line / invoice total calculations
# ---------------------------------------------------------------------------

def _to_decimal(value) -> Decimal:
    return Decimal(str(value if value is not None else 0))


def _compute_line(item) -> dict:
    qty = _to_decimal(item.purchased_qty)
    rate = _to_decimal(item.purchase_rate)

    gross = qty * rate
    discount_amount = gross * (_to_decimal(item.discount_percent) / Decimal(100))
    taxable = gross - discount_amount

    cgst_amt = taxable * (_to_decimal(item.cgst_percent) / Decimal(100))
    sgst_amt = taxable * (_to_decimal(item.sgst_percent) / Decimal(100))
    igst_amt = taxable * (_to_decimal(item.igst_percent) / Decimal(100))

    line_total = taxable + cgst_amt + sgst_amt + igst_amt

    return {
        "gross": gross,
        "discount_amount": discount_amount,
        "taxable": taxable,
        "cgst_amt": cgst_amt,
        "sgst_amt": sgst_amt,
        "igst_amt": igst_amt,
        "line_total": line_total,
    }


def _resolve_optional_medicine_id(db: Session, medicine_id) -> Optional[int]:
    """
    Medicine Master is an optional link only — it must never block a save.
    If an id is given but doesn't resolve to a real record, we silently
    treat this line as unlinked rather than rejecting the whole purchase.
    """
    if not medicine_id:
        return None

    exists = (
        db.query(MedicineMaster.id)
        .filter(MedicineMaster.id == medicine_id)
        .first()
    )
    return medicine_id if exists else None


def _build_detail_rows(db: Session, items) -> list:
    rows = []

    for item in items:
        calc = _compute_line(item)

        rows.append(
            PurchaseDetail(
                medicine_id=_resolve_optional_medicine_id(db, item.medicine_id),
                # Source of truth is always what was entered/scanned —
                # never overwritten from a Medicine Master lookup.
                medicine_name=item.medicine_name,
                manufacturer=item.manufacturer,
                unit_size=item.unit_size,
                schedule=item.schedule,
                hsn_code=item.hsn_code,
                inventory_location=item.inventory_location or "MAIN STORE",
                batch_no=item.batch_no,
                expiry_date=item.expiry_date,
                purchased_qty=item.purchased_qty,
                free_qty=item.free_qty,
                purchase_rate=item.purchase_rate,
                sale_rate=item.sale_rate,
                mrp=item.mrp,
                discount_percent=item.discount_percent,
                discount_amount=calc["discount_amount"],
                cgst_percent=item.cgst_percent,
                sgst_percent=item.sgst_percent,
                igst_percent=item.igst_percent,
                line_total=calc["line_total"],
            )
        )

    return rows


def _apply_invoice_totals(purchase: PurchaseMaster, items) -> None:
    gross_total = Decimal(0)
    discount_total = Decimal(0)
    taxable_total = Decimal(0)
    cgst_total = Decimal(0)
    sgst_total = Decimal(0)
    igst_total = Decimal(0)

    for item in items:
        calc = _compute_line(item)
        gross_total += calc["gross"]
        discount_total += calc["discount_amount"]
        taxable_total += calc["taxable"]
        cgst_total += calc["cgst_amt"]
        sgst_total += calc["sgst_amt"]
        igst_total += calc["igst_amt"]

    grand_total = taxable_total + cgst_total + sgst_total + igst_total
    rounded_grand_total = round(grand_total)
    round_off = rounded_grand_total - grand_total

    purchase.invoice_amount = gross_total
    purchase.discount_amount = discount_total
    purchase.taxable_amount = taxable_total
    purchase.cgst_amount = cgst_total
    purchase.sgst_amount = sgst_total
    purchase.igst_amount = igst_total
    purchase.round_off = round_off
    purchase.grand_total = rounded_grand_total


def _resolve_totals(payload) -> tuple:
    """
    total_items / total_quantity are user-editable on the frontend with a
    calculated default. If the client omits them, fall back to computing
    from the item list; otherwise trust exactly what was sent.
    """
    total_items = payload.total_items
    if total_items is None:
        total_items = len(payload.items)

    total_quantity = payload.total_quantity
    if total_quantity is None:
        total_quantity = sum(_to_decimal(i.purchased_qty) for i in payload.items)

    return total_items, total_quantity


# ---------------------------------------------------------------------------
# CRUD
# ---------------------------------------------------------------------------

def create_purchase(
    db: Session,
    pharmacy_id: int,
    user_id: int,
    payload: PurchaseCreate
) -> PurchaseMaster:

    supplier = get_or_create_supplier(db, payload)

    total_items, total_quantity = _resolve_totals(payload)

    purchase = PurchaseMaster(
        pharmacy_id=pharmacy_id,
        supplier_id=supplier.id,
        supplier_name=supplier.supplier_name,
        invoice_no=payload.invoice_no,
        invoice_date=payload.invoice_date,
        payment_type=payload.payment_type,
        remarks=payload.remarks,
        total_items=total_items,
        total_quantity=total_quantity,
        status="DRAFT",
        created_by=user_id,
    )

    purchase.items = _build_detail_rows(db, payload.items)
    _apply_invoice_totals(purchase, payload.items)

    db.add(purchase)
    db.commit()
    db.refresh(purchase)

    return purchase


def _get_purchase_or_404(db: Session, purchase_id: int, pharmacy_id: int) -> PurchaseMaster:
    purchase = (
        db.query(PurchaseMaster)
        .options(joinedload(PurchaseMaster.items))
        .filter(
            PurchaseMaster.purchase_id == purchase_id,
            PurchaseMaster.pharmacy_id == pharmacy_id
        )
        .first()
    )

    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")

    return purchase


def get_purchase(db: Session, purchase_id: int, pharmacy_id: int) -> PurchaseMaster:
    return _get_purchase_or_404(db, purchase_id, pharmacy_id)


def list_purchases(
    db: Session,
    pharmacy_id: int,
    invoice_no: Optional[str] = None,
    supplier_name: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = 1,
    page_size: int = 10,
):
    """
    Returns (items, total) so the caller can build pagination metadata.
    `status` accepts either a single value ("DRAFT") or a comma-separated
    list ("CONFIRMED,CANCELLED") — the History tab needs the latter since
    it shows everything that isn't a draft.
    """
    query = db.query(PurchaseMaster).filter(
        PurchaseMaster.pharmacy_id == pharmacy_id
    )

    if invoice_no:
        query = query.filter(PurchaseMaster.invoice_no.ilike(f"%{invoice_no}%"))

    if supplier_name:
        query = query.filter(PurchaseMaster.supplier_name.ilike(f"%{supplier_name}%"))

    if status:
        statuses = [s.strip().upper() for s in status.split(",") if s.strip()]
        if len(statuses) == 1:
            query = query.filter(PurchaseMaster.status == statuses[0])
        elif statuses:
            query = query.filter(PurchaseMaster.status.in_(statuses))

    if date_from:
        query = query.filter(PurchaseMaster.invoice_date >= date_from)

    if date_to:
        query = query.filter(PurchaseMaster.invoice_date <= date_to)

    total = query.count()

    items = (
        query
        .order_by(PurchaseMaster.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return items, total


def update_purchase(
    db: Session,
    purchase_id: int,
    pharmacy_id: int,
    payload: PurchaseUpdate
) -> PurchaseMaster:

    purchase = _get_purchase_or_404(db, purchase_id, pharmacy_id)

    if purchase.status != "DRAFT":
        raise HTTPException(
            status_code=400,
            detail="Only DRAFT purchases can be edited"
        )

    supplier = get_or_create_supplier(db, payload)

    purchase.supplier_id = supplier.id
    purchase.supplier_name = supplier.supplier_name
    purchase.invoice_no = payload.invoice_no
    purchase.invoice_date = payload.invoice_date
    purchase.payment_type = payload.payment_type
    purchase.remarks = payload.remarks

    total_items, total_quantity = _resolve_totals(payload)
    purchase.total_items = total_items
    purchase.total_quantity = total_quantity

    # Draft edits replace the item lines wholesale — simplest safe approach
    # while nothing downstream (inventory) depends on these rows yet.
    purchase.items.clear()
    db.flush()
    purchase.items = _build_detail_rows(db, payload.items)

    _apply_invoice_totals(purchase, payload.items)

    db.commit()
    db.refresh(purchase)

    return purchase


def delete_purchase(db: Session, purchase_id: int, pharmacy_id: int) -> None:
    purchase = _get_purchase_or_404(db, purchase_id, pharmacy_id)

    if purchase.status != "DRAFT":
        raise HTTPException(
            status_code=400,
            detail="Only DRAFT purchases can be deleted"
        )

    db.delete(purchase)
    db.commit()


def confirm_purchase(
    db: Session,
    purchase_id: int,
    pharmacy_id: int,
    user_id: int
) -> PurchaseMaster:

    purchase = _get_purchase_or_404(db, purchase_id, pharmacy_id)

    if purchase.status != "DRAFT":
        raise HTTPException(
            status_code=400,
            detail="Only DRAFT purchases can be confirmed"
        )

    if not purchase.items:
        raise HTTPException(
            status_code=400,
            detail="Cannot confirm a purchase with no items"
        )

    # Phase 1: status change only. Inventory is intentionally NOT touched
    # here — that lands in the Inventory integration phase.
    purchase.status = "CONFIRMED"
    purchase.confirmed_by = user_id
    purchase.confirmed_at = datetime.utcnow()

    db.commit()
    db.refresh(purchase)

    return purchase