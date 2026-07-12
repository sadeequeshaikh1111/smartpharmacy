from pydantic import BaseModel


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: int
    user_name: str
    email: str
    user_role: str
    pharmacy_id: int

    class Config:
        from_attributes = True  # allows creating from SQLAlchemy model


class LoginResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserOut