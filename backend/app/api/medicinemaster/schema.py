from pydantic import BaseModel


class MedicineMasterResponse(BaseModel):

    id: int

    medicine_name: str
    composition: str
    manufacturer: str
    dosage_form: str

    class Config:
        from_attributes = True