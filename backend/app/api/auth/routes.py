from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.auth import service
from app.api.auth.schema import LoginRequest, LoginResponse
from app.db.database import get_db

router = APIRouter()


@router.post("/login", response_model=LoginResponse)
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db)
):
    return service.login(db, payload.email, payload.password)