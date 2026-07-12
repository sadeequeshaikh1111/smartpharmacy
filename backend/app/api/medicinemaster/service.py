from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.medicine_master import MedicineMaster


def search_medicines(
    db: Session,
    medicine_name: str = None,
    composition: str = None,
    limit: int = 50
):

    query = db.query(MedicineMaster)

    if medicine_name:
        query = query.filter(
            MedicineMaster.medicine_name.ilike(f"%{medicine_name}%")
        )

    if composition:
        query = query.filter(
            MedicineMaster.composition.ilike(f"%{composition}%")
        )

    return (
        query
        .order_by(MedicineMaster.medicine_name.asc())
        .limit(limit)
        .all()
    )


def get_medicine_by_id(
    db: Session,
    medicine_id: int
):

    return (
        db.query(MedicineMaster)
        .filter(MedicineMaster.id == medicine_id)
        .first()
    )


def get_alternatives(
    db: Session,
    medicine_id: int,
    limit: int = 50
):
    """
    Returns (medicine, alternatives).

    Alternatives = other medicine_master rows sharing the same
    composition (trimmed, case-insensitive match) but a different
    id (i.e. a different brand/manufacturer for the same formula).

    NOTE: this is an exact-composition match after trimming
    whitespace/case. Real-world composition strings vary a lot in
    formatting ("Paracetamol 500mg" vs "Paracetamol 500 mg" vs
    "Paracetamol IP 500mg"), so this will miss true alternatives
    that are worded differently. If that turns out to matter,
    the next step is normalizing composition into structured
    (salt, strength) pairs rather than matching raw text.
    """

    medicine = get_medicine_by_id(db, medicine_id)

    if not medicine:
        return None, []

    normalized_composition = medicine.composition.strip()

    alternatives = (
        db.query(MedicineMaster)
        .filter(
            func.lower(func.trim(MedicineMaster.composition))
            == normalized_composition.lower(),
            MedicineMaster.id != medicine.id
        )
        .order_by(MedicineMaster.manufacturer.asc())
        .limit(limit)
        .all()
    )

    return medicine, alternatives