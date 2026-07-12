from pydantic import BaseModel


class UserCreate(BaseModel):

    user_name: str
    email: str
    mobile: str

    password: str

    user_role: str

    pharmacy_name: str
    pharmacy_id: int
    city: str
    country: str


class UserResponse(BaseModel):

    id: int

    user_name: str
    email: str
    mobile: str

    user_role: str

    pharmacy_name: str
    city: str
    country: str

    is_active: bool

    class Config:
        from_attributes = True
        
class UserUpdate(BaseModel):

    user_name: str
    email: str
    mobile: str

    user_role: str

    pharmacy_name: str
    city: str
    country: str
    
class PasswordReset(BaseModel):

    new_password: str
    

class DeleteUserResponse(BaseModel):
    message: str