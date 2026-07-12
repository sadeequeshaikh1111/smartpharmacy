from sqlalchemy import Column
from sqlalchemy import BigInteger
from sqlalchemy import String
from sqlalchemy import Text
from sqlalchemy import DateTime
from sqlalchemy.sql import func

from app.db.database import Base


class MedicineMaster(Base):

    __tablename__ = "medicine_master"

    id = Column(BigInteger, primary_key=True)

    medicine_name = Column(String(255), nullable=False)

    composition = Column(Text, nullable=False)

    manufacturer = Column(String(255), nullable=False)

    dosage_form = Column(String(50), nullable=False)

    created_at = Column(
        DateTime,
        server_default=func.now(),
        nullable=False
    )

    updated_at = Column(
        DateTime,
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )