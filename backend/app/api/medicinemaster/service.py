from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.medicine_master import MedicineMaster


def _build_filtered_query(db: Session, medicine_name: str = None, composition: str = None):
    query = db.query(MedicineMaster)

    if medicine_name:
        query = query.filter(
            MedicineMaster.medicine_name.ilike(f"%{medicine_name}%")
        )

    if composition:
        query = query.filter(
            MedicineMaster.composition.ilike(f"%{composition}%")
        )

    return query


def search_medicines(
    db: Session,
    medicine_name: str = None,
    composition: str = None,
    page: int = 1,
    page_size: int = 50
):
    """
    Returns (items, total) so the caller can build pagination metadata.
    A partial query like "cr" will still only match, say, 300 rows in the
    DB — but we only ever pull `page_size` of them per request, never the
    whole matching set, no matter how broad the search term is.
    """

    query = _build_filtered_query(db, medicine_name, composition)

    total = query.count()

    items = (
        query
        .order_by(MedicineMaster.medicine_name.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return items, total


def get_medicines(
    db: Session,
    page: int = 1,
    page_size: int = 50
):
    query = db.query(MedicineMaster)

    total = query.count()

    items = (
        query
        .order_by(MedicineMaster.medicine_name.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return items, total


def suggest_medicines(
    db: Session,
    q: str,
    limit: int = 8
):
    """
    Small, fast lookup for autosuggest dropdowns while the user is typing.
    Matches against both medicine_name and composition in one query so a
    single search box can surface either kind of match.
    """

    if not q or len(q.strip()) < 2:
        return []

    term = f"%{q.strip()}%"

    return (
        db.query(MedicineMaster)
        .filter(
            (MedicineMaster.medicine_name.ilike(term)) |
            (MedicineMaster.composition.ilike(term))
        )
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