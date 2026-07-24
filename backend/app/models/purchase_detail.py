from sqlalchemy import Column
from sqlalchemy import BigInteger
from sqlalchemy import String
from sqlalchemy import Text
from sqlalchemy import Date
from sqlalchemy import Numeric
from sqlalchemy import TIMESTAMP
from sqlalchemy import ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.db.database import Base


class PurchaseDetail(Base):

    __tablename__ = "purchase_details"

    purchase_detail_id = Column(BigInteger, primary_key=True)

    purchase_id = Column(
        BigInteger,
        ForeignKey("purchase_master.purchase_id", ondelete="CASCADE"),
        nullable=False
    )

    # Optional link to Medicine Master. The invoice is the source of truth
    # for this line item — medicine_name below is always trusted from the
    # scan/manual entry directly, never overwritten from this FK. A NULL
    # here just means "not linked to a Medicine Master record"; it must
    # never block saving a purchase.
    medicine_id = Column(
        BigInteger,
        ForeignKey("medicine_master.id"),
        nullable=True
    )

    # Snapshot — always the name as entered/scanned, regardless of whether
    # medicine_id above is set.
    medicine_name = Column(String(255), nullable=False)

    # Manual-entry snapshots captured at purchase time — medicine_master
    # does not carry these fields, so nothing here is auto-fetched. They
    # must never be recomputed from medicine_master when viewing a purchase.
    manufacturer = Column(String(255), nullable=True)
    unit_size = Column(String(50), nullable=True)
    schedule = Column(String(20), nullable=True)
    hsn_code = Column(String(20), nullable=True)

    # Per-medicine rack/location — moved here from purchase_master because
    # different items on the same invoice can legitimately sit in different
    # racks (e.g. Cipla brands in Rack A, Mankind brands in Rack B).
    inventory_location = Column(String(50), nullable=False, default="MAIN STORE")

    batch_no = Column(String(100), nullable=False)
    expiry_date = Column(Date, nullable=True)

    purchased_qty = Column(Numeric(10, 2), nullable=False)
    cancelled_qty = Column(Numeric(10, 2), default=0)
    free_qty = Column(Numeric(10, 2), default=0)

    purchase_rate = Column(Numeric(10, 2), nullable=False)
    sale_rate = Column(Numeric(10, 2), nullable=True)
    mrp = Column(Numeric(10, 2), nullable=True)

    discount_percent = Column(Numeric(5, 2), default=0)
    discount_amount = Column(Numeric(10, 2), default=0)

    cgst_percent = Column(Numeric(5, 2), default=0)
    sgst_percent = Column(Numeric(5, 2), default=0)
    igst_percent = Column(Numeric(5, 2), default=0)

    line_total = Column(Numeric(12, 2), nullable=True)

    edit_remark = Column(Text, nullable=True)
    edited_by = Column(BigInteger, ForeignKey("users.id"), nullable=True)
    edited_at = Column(TIMESTAMP, nullable=True)

    created_at = Column(TIMESTAMP, server_default=func.now())

    purchase = relationship("PurchaseMaster", back_populates="items")