from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class PurchaseItemCreate(BaseModel):

    # Medicine Master is an OPTIONAL link only. The invoice/user entry is
    # the source of truth — medicine_name is always required and always
    # trusted as-is; medicine_id is never required and never blocks a
    # save if it's missing or doesn't resolve to a real record.
    medicine_id: Optional[int] = None
    medicine_name: str
    batch_no: str
    expiry_date: Optional[date] = None

    # Manual-entry snapshots — medicine_master has no source data for
    # these, so they are never auto-fetched; whatever the user typed is
    # what gets stored.
    manufacturer: Optional[str] = None
    unit_size: Optional[str] = None
    schedule: Optional[str] = None
    hsn_code: Optional[str] = None

    # Per-medicine rack/location (e.g. Cipla brands -> Rack A, Mankind
    # brands -> Rack B) — genuinely varies line-to-line, matching what
    # real supplier invoices show per item, not per invoice.
    inventory_location: str = "MAIN STORE"

    purchased_qty: float = Field(gt=0)
    free_qty: float = 0

    purchase_rate: float = Field(ge=0)
    sale_rate: Optional[float] = None
    mrp: Optional[float] = None

    discount_percent: float = 0
    cgst_percent: float = 0
    sgst_percent: float = 0
    igst_percent: float = 0


class PurchaseItemResponse(BaseModel):

    purchase_detail_id: int
    medicine_id: Optional[int] = None
    medicine_name: str

    manufacturer: Optional[str] = None
    unit_size: Optional[str] = None
    schedule: Optional[str] = None
    hsn_code: Optional[str] = None
    inventory_location: str

    batch_no: str
    expiry_date: Optional[date] = None

    purchased_qty: float
    cancelled_qty: float
    free_qty: float

    purchase_rate: float
    sale_rate: Optional[float] = None
    mrp: Optional[float] = None

    discount_percent: float
    discount_amount: float

    cgst_percent: float
    sgst_percent: float
    igst_percent: float

    line_total: float

    class Config:
        from_attributes = True


class PurchaseCreate(BaseModel):

    # Provide supplier_id to reuse an existing supplier, OR supplier_name
    # (+ optional details) to auto-create one via find_or_create_supplier.
    # supplier_name is always required so it can be stored as a snapshot
    # on the invoice even if the supplier record changes later.
    supplier_id: Optional[int] = None
    supplier_name: str
    supplier_mobile: Optional[str] = None
    supplier_gst_no: Optional[str] = None
    supplier_dl_no: Optional[str] = None
    supplier_address: Optional[str] = None

    invoice_no: str
    invoice_date: date
    payment_type: Optional[str] = None
    remarks: Optional[str] = None

    # Defaulted from the item grid on the frontend, but the backend trusts
    # and stores whatever the user has in the box at save time — these are
    # NOT recomputed server-side from the item list.
    total_items: Optional[int] = None
    total_quantity: Optional[int] = None

    items: List[PurchaseItemCreate] = Field(min_length=1)


class PurchaseUpdate(PurchaseCreate):
    """Same shape as create — draft edits replace supplier + item lines wholesale."""
    pass


class PurchaseResponse(BaseModel):

    purchase_id: int
    supplier_id: int
    supplier_name: str

    invoice_no: str
    invoice_date: date
    payment_type: Optional[str] = None
    remarks: Optional[str] = None

    total_items: Optional[int] = None
    total_quantity: Optional[int] = None

    status: str

    invoice_amount: float
    discount_amount: float
    taxable_amount: float
    cgst_amount: float
    sgst_amount: float
    igst_amount: float
    round_off: float
    grand_total: float

    created_by: int
    created_at: datetime

    confirmed_by: Optional[int] = None
    confirmed_at: Optional[datetime] = None

    cancelled_by: Optional[int] = None
    cancelled_at: Optional[datetime] = None
    cancellation_remark: Optional[str] = None

    items: List[PurchaseItemResponse]

    class Config:
        from_attributes = True


class PurchaseListItem(BaseModel):

    purchase_id: int
    invoice_no: str
    invoice_date: date
    supplier_name: str
    grand_total: float
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class PurchaseListResponse(BaseModel):
    """Paginated envelope — history/drafts screens show 10 at a time."""

    items: List[PurchaseListItem]
    total: int
    page: int
    page_size: int


class PurchaseCancelRequest(BaseModel):
    cancellation_remark: str = Field(min_length=1)