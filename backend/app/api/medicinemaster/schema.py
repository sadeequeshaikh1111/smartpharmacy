from pydantic import BaseModel
from typing import List


class MedicineMasterResponse(BaseModel):

    id: int

    medicine_name: str
    composition: str
    manufacturer: str
    dosage_form: str

    class Config:
        from_attributes = True


class MedicineSuggestResponse(BaseModel):
    """Lightweight shape for autosuggest dropdowns — keeps the payload small
    so typeahead stays fast while the user is still typing."""

    id: int
    medicine_name: str
    composition: str

    class Config:
        from_attributes = True


class PaginatedMedicineResponse(BaseModel):
    items: List[MedicineMasterResponse]
    total: int
    page: int
    page_size: int