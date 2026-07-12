from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.user import User
from app.core.security import verify_password
from app.api.auth.security import create_access_token


def authenticate_user(db: Session, email: str, password: str) -> User:
    user = db.query(User).filter(User.email == email).first()

    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not verify_password(password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="User is inactive")

    return user


def login(db: Session, email: str, password: str) -> dict:
    user = authenticate_user(db, email, password)

    token = create_access_token({
        "sub": str(user.id),
        "role": user.user_role
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user
    }