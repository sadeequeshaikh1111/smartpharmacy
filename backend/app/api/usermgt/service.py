from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.user import User
from app.core.security import hash_password


from app.api.usermgt.scheema import (
    UserCreate,
    UserResponse
)


from app.models.user import User


def get_user_by_id(
    db,
    user_id
):

    return (
        db.query(User)
        .filter(User.id == user_id)
        .first()
    )

def get_users(db: Session):

    return (
        db.query(User).filter(User.is_active == True)
        .order_by(User.id.desc())
        .all()
    )


def create_user(db, payload):

    user = User(
        user_name=payload.user_name,
        email=payload.email,
        mobile=payload.mobile,

        password_hash=hash_password(payload.password),

        user_role=payload.user_role,

        pharmacy_name=payload.pharmacy_name,
        pharmacy_id=1,
        city=payload.city,
        country=payload.country,

        is_active=True
    )

    db.add(user)

    db.commit()

    db.refresh(user)

    return user


def update_user(
    db,
    user_id,
    payload
):

    user = (
        db.query(User)
        .filter(User.id == user_id)
        .first()
    )

    if not user:
        return None

    user.user_name = payload.user_name
    user.email = payload.email
    user.mobile = payload.mobile

    user.user_role = payload.user_role

    user.pharmacy_name = payload.pharmacy_name
    user.city = payload.city
    user.country = payload.country

    db.commit()

    db.refresh(user)

    return user


def reset_password(
    db,
    user_id,
    payload
):

    user = (
        db.query(User)
        .filter(User.id == user_id)
        .first()
    )

    if not user:
        return None

    user.password_hash = hash_password(payload.new_password)

    db.commit()

    db.refresh(user)

    return user
#disable user
def disable_user(
    db: Session,
    user_id: int
):
    user = (
        db.query(User)
        .filter(User.id == user_id)
        .first()
    )

    if not user:
        return None

    # Prevent OWNER from being deactivated
    if user.user_role.upper() == "OWNER":
        return "OWNER"

    user.is_active = False

    db.commit()
    db.refresh(user)

    return user