from sqlalchemy import Column, BigInteger, String, Text, Boolean, TIMESTAMP
from sqlalchemy.sql import func

from app.db.database import Base


class Supplier(Base):

    __tablename__ = "supplier_master"

    id = Column(BigInteger, primary_key=True, index=True)

    supplier_name = Column(String(200), nullable=False)

    gst_no = Column(String(30), unique=True, nullable=True)
    dl_no = Column(String(100), nullable=True)
    mobile = Column(String(20), nullable=True)
    email = Column(String(150), nullable=True)
    address = Column(Text, nullable=True)

    is_active = Column(Boolean, default=True)

    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())