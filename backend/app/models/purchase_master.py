from sqlalchemy import Column
from sqlalchemy import BigInteger
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy import Text
from sqlalchemy import Date
from sqlalchemy import Numeric
from sqlalchemy import TIMESTAMP
from sqlalchemy import ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from app.db.database import Base


class PurchaseMaster(Base):

    __tablename__ = "purchase_master"

    purchase_id = Column(BigInteger, primary_key=True)

    # Purchases are pharmacy-scoped even though supplier_master currently
    # isn't (matches app.models.user.User.pharmacy_id usage elsewhere).
    pharmacy_id = Column(BigInteger, nullable=False)

    supplier_id = Column(
        BigInteger,
        ForeignKey("supplier_master.id"),
        nullable=False
    )

    # Snapshot for historical accuracy even if the supplier record changes later
    supplier_name = Column(String(200), nullable=False)

    invoice_no = Column(String(100), nullable=False)
    invoice_date = Column(Date, nullable=False)

    payment_type = Column(String(30), nullable=True)

    # User-editable, defaulted from the item grid on the frontend but the
    # backend stores whatever value is sent (see schema docstring).
    total_items = Column(Integer, nullable=True)
    total_quantity = Column(Integer, nullable=True)

    invoice_amount = Column(Numeric(12, 2), default=0)
    discount_amount = Column(Numeric(12, 2), default=0)
    taxable_amount = Column(Numeric(12, 2), default=0)

    cgst_amount = Column(Numeric(12, 2), default=0)
    sgst_amount = Column(Numeric(12, 2), default=0)
    igst_amount = Column(Numeric(12, 2), default=0)

    round_off = Column(Numeric(8, 2), default=0)
    grand_total = Column(Numeric(12, 2), default=0)

    remarks = Column(Text, nullable=True)

    # DRAFT | CONFIRMED | CANCELLED
    status = Column(String(20), nullable=False, default="DRAFT")

    created_by = Column(BigInteger, ForeignKey("users.id"), nullable=False)
    created_at = Column(TIMESTAMP, server_default=func.now())

    confirmed_by = Column(BigInteger, ForeignKey("users.id"), nullable=True)
    confirmed_at = Column(TIMESTAMP, nullable=True)

    cancelled_by = Column(BigInteger, ForeignKey("users.id"), nullable=True)
    cancelled_at = Column(TIMESTAMP, nullable=True)
    cancellation_remark = Column(Text, nullable=True)

    updated_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now()
    )

    items = relationship(
        "PurchaseDetail",
        back_populates="purchase",
        cascade="all, delete-orphan"
    )