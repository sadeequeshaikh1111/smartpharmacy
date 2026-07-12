from fastapi import APIRouter
from fastapi import Depends
from fastapi import HTTPException
from fastapi import Query

from sqlalchemy.orm import Session

from typing import Optional
from typing import List

from app.db.database import get_db

from app.api.auth.dependency import get_current_user
from app.models.user import User

from app.api.medicinemaster import service
from app.api.medicinemaster.schema import MedicineMasterResponse


router = APIRouter(
    prefix="/medicine-master",
    tags=["Medicine Master"]
)


@router.get(
    "/",
    response_model=List[MedicineMasterResponse]
)
def get_all_medicines(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    return service.get_medicines(db)


# IMPORTANT: /search must be declared before /{medicine_id}
# otherwise FastAPI tries to parse "search" as an int path param
# and returns a 422 instead of routing here.
@router.get(
    "/search",
    response_model=List[MedicineMasterResponse]
)
def search_medicines(
    medicine_name: Optional[str] = Query(
        None,
        description="Partial match on brand/medicine name"
    ),
    composition: Optional[str] = Query(
        None,
        description="Partial match on composition"
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    return service.search_medicines(
        db,
        medicine_name=medicine_name,
        composition=composition
    )


@router.get(
    "/{medicine_id}",
    response_model=MedicineMasterResponse
)
def get_medicine(
    medicine_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    medicine = service.get_medicine_by_id(db, medicine_id)

    if not medicine:
        raise HTTPException(
            status_code=404,
            detail="Medicine not found"
        )

    return medicine


@router.get(
    "/{medicine_id}/alternatives",
    response_model=List[MedicineMasterResponse]
)
def get_alternatives(
    medicine_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    medicine, alternatives = service.get_alternatives(
        db,
        medicine_id
    )

    if not medicine:
        raise HTTPException(
            status_code=404,
            detail="Medicine not found"
        )

    return alternatives