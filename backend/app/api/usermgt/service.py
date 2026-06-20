from sqlalchemy.orm import Session

from app.models.user import User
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
        db.query(User)
        .order_by(User.id.desc())
        .all()
    )


def create_user(db, payload):

    user = User(
        user_name=payload.user_name,
        email=payload.email,
        mobile=payload.mobile,

        password_hash=payload.password,

        user_role=payload.user_role,

        pharmacy_name=payload.pharmacy_name,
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

    user.password_hash = payload.new_password

    db.commit()

    db.refresh(user)

    return user

