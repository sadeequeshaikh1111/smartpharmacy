from fastapi import APIRouter
from fastapi import Depends
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.api.auth.dependency import get_current_user, require_role
from app.models.user import User

from app.db.database import get_db

from app.api.usermgt import service
from app.api.usermgt.scheema import (
    UserCreate,
    UserUpdate,
    UserResponse,
    PasswordReset
)


router = APIRouter(
    prefix="/users",
    tags=["Users"]
)


@router.get(
    "/",
    response_model=list[UserResponse]
)
def get_all_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    return service.get_users(db)


@router.post(
    "/",
    response_model=UserResponse
)
def create_user_smartpharmacy(
    payload: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN", "OWNER"))
):

    return service.create_user(
        db,
        payload
    )


@router.get(
    "/{user_id}",
    response_model=UserResponse
)
def get_user_by_id(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    user = service.get_user_by_id(
        db,
        user_id
    )

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return user


@router.put(
    "/{user_id}",
    response_model=UserResponse
)
def update_user(
    user_id: int,
    payload: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN", "OWNER"))
):

    user = service.update_user(
        db,
        user_id,
        payload
    )

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return user


@router.patch(
    "/{user_id}/reset-password"
)
def reset_password(
    user_id: int,
    payload: PasswordReset,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN", "OWNER"))
):

    user = service.reset_password(
        db,
        user_id,
        payload
    )

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return {
        "message": "Password reset successfully"
    }


@router.delete(
    "/{user_id}"
)
def disable_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN", "OWNER"))
):

    result = service.disable_user(
        db,
        user_id
    )

    if not result:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    if result == "OWNER":
        raise HTTPException(
            status_code=400,
            detail="Cannot disable OWNER user"
        )

    return {
        "message": "User disabled successfully"
    }