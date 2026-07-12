from sqlalchemy import Column
from sqlalchemy import String
from sqlalchemy import Boolean
from sqlalchemy import BigInteger

from app.db.database import Base


class User(Base):

    __tablename__ = "users"

    id = Column(BigInteger, primary_key=True)

    user_name = Column(String(100), nullable=False)

    email = Column(String(150), unique=True, nullable=False)

    mobile = Column(String(30), unique=True, nullable=False)

    password_hash = Column(String(255), nullable=False)

    user_role = Column(String(50), nullable=False)

    pharmacy_name = Column(String(100), nullable=False)

    city = Column(String(50), nullable=False)

    country = Column(String(50), nullable=False)

    is_active = Column(Boolean, default=True)
    pharmacy_id = Column(BigInteger, nullable=False)