"""
Suggestion Service — Purchase Module
======================================

Provides medicine suggestions from available sources.

Current source:    Medicine Master
Future source:     Inventory (purchased/stocked items)

This abstraction lets the frontend call a single purchase-scoped suggest
endpoint. When Inventory is ready, the implementation swaps out without
changing the API contract or the frontend code.
"""

import logging
from typing import List

from sqlalchemy.orm import Session

from app.api.medicinemaster import service as medicine_master_service

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Medicine Master suggestions  (current implementation)
# ---------------------------------------------------------------------------

def suggest_from_medicine_master(
    db: Session,
    q: str,
    limit: int = 8,
) -> list:
    """
    Proxy to Medicine Master's suggest service.

    Returns a list of dicts with:
        id, medicine_name, composition, manufacturer
    matching the partial query string q.

    Returns an empty list when the query is too short (< 2 chars).
    """
    if not q or len(q.strip()) < 2:
        return []

    try:
        results = medicine_master_service.suggest_medicines(
            db, q=q.strip(), limit=limit
        )
        return _to_suggestions(results)
    except Exception:
        logger.exception("Medicine Master suggest failed for q=%r", q)
        return []


# ---------------------------------------------------------------------------
# Inventory suggestions  (placeholder / future implementation)
# ---------------------------------------------------------------------------

def suggest_from_inventory(
    db: Session,
    q: str,
    limit: int = 8,
) -> list:
    """
    Dummy placeholder for future Inventory-based suggestions.

    Currently returns an empty list regardless of input.
    When Inventory is implemented, replace this function body with a
    query against the inventory/purchase-history table that returns
    medicines actually purchased and stocked by this pharmacy.
    """
    # ──────────────────────────────────────────────────────────────────
    # TODO (future):  Replace with Inventory query
    #
    #   SELECT DISTINCT ON (lower(medicine_name))
    #       medicine_id   AS id,
    #       medicine_name,
    #       manufacturer
    #   FROM purchase_details
    #   WHERE pharmacy_id = ?
    #     AND medicine_name ILIKE ?
    #   ORDER BY lower(medicine_name), created_at DESC
    #   LIMIT ?
    #
    # ──────────────────────────────────────────────────────────────────
    return []


# ---------------------------------------------------------------------------
# Combined / best-effort suggestions  (future)
# ---------------------------------------------------------------------------

def suggest_all(
    db: Session,
    q: str,
    limit: int = 8,
) -> list:
    """
    Return suggestions from all available sources.

    Currently only Medicine Master.
    Future: merge Inventory + Medicine Master results, deduplicate by name.
    """
    return suggest_from_medicine_master(db, q=q, limit=limit)


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _to_suggestions(records) -> list:
    """Normalise ORM objects (or dicts) into a consistent shape."""
    results: list = []
    for r in records:
        if hasattr(r, "_mapping"):
            # RowMapping from a raw query
            row = dict(r._mapping)
        elif hasattr(r, "__table__"):
            # SQLAlchemy ORM model instance
            row = {
                "id": r.id,
                "medicine_name": r.medicine_name,
                "composition": getattr(r, "composition", None),
                "manufacturer": getattr(r, "manufacturer", None),
            }
        elif isinstance(r, dict):
            row = r
        else:
            continue

        results.append(
            {
                "id": row.get("id"),
                "medicine_name": row.get("medicine_name", ""),
                "composition": row.get("composition"),
                "manufacturer": row.get("manufacturer"),
                "source": "medicine_master",
            }
        )

    return results
