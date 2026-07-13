from pydantic import BaseModel
from typing import Optional


class SupplierCreate(BaseModel):
    supplier_name: str
    gst_no: Optional[str] = None
    dl_no: Optional[str] = None
    mobile: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None


class SupplierUpdate(BaseModel):
    supplier_name: str
    gst_no: Optional[str] = None
    dl_no: Optional[str] = None
    mobile: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None


class SupplierResponse(BaseModel):
    id: int
    supplier_name: str
    gst_no: Optional[str] = None
    dl_no: Optional[str] = None
    mobile: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    is_active: bool

    class Config:
        from_attributes = True