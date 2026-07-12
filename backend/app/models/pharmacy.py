from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy import Boolean
from sqlalchemy import BigInteger
from sqlalchemy import Text
from sqlalchemy import TIMESTAMP
from sqlalchemy.sql import func

from app.db.database import Base


class Pharmacy(Base):

    __tablename__ = "pharmacies"

    id = Column(BigInteger, primary_key=True, index=True)

    pharmacy_name = Column(String(150), nullable=False)

    owner_name = Column(String(100), nullable=False)

    email = Column(String(150), unique=True, nullable=False)

    mobile = Column(String(30), unique=True, nullable=False)

    gst_number = Column(String(30), nullable=True)

    drug_license_number = Column(String(50), nullable=True)

    address = Column(Text, nullable=True)

    city = Column(String(50), nullable=False)

    state = Column(String(50), nullable=True)

    country = Column(String(50), nullable=False)

    is_active = Column(Boolean, default=True)

    created_at = Column(
        TIMESTAMP,
        server_default=func.now()
    )

    updated_at = Column(
        TIMESTAMP,
        server_default=func.now(),
        onupdate=func.now()
    )