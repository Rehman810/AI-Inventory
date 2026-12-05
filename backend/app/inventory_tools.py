from typing import Any

from fastapi import HTTPException

from app.config import get_settings

# Local mock dataset so the AI tools work immediately out of the box when Supabase is not connected
DEFAULT_LOCAL_INVENTORY = [
    {
        "id": "item-001",
        "name": "Aquafina Water 1.5L",
        "aliases": ["Aquafina", "pani", "water bottle", "aquafina 1.5l"],
        "quantity": 18,
        "unit": "bottles",
        "supplier": "PepsiCo Pakistan",
        "reorder_level": 5,
        "updated_at": "2026-12-05T12:00:00Z"
    },
    {
        "id": "item-002",
        "name": "Tapal Danedar Tea 450g",
        "aliases": ["Tapal", "danedar", "chaye", "chai", "tapal tea"],
        "quantity": 8,
        "unit": "packs",
        "supplier": "Tapal Tea",
        "reorder_level": 4,
        "updated_at": "2026-12-05T12:00:00Z"
    },
    {
        "id": "item-003",
        "name": "Dalda Cooking Oil 1L",
        "aliases": ["Dalda", "oil", "cooking oil", "tail"],
        "quantity": 3,
        "unit": "pouches",
        "supplier": "Dalda Foods",
        "reorder_level": 5,
        "updated_at": "2026-12-05T12:00:00Z"
    },
    {
        "id": "item-004",
        "name": "Lay's Masala Chips",
        "aliases": ["Lays", "chips", "crisps", "masala lays"],
        "quantity": 25,
        "unit": "packets",
        "supplier": "PepsiCo Pakistan",
        "reorder_level": 10,
        "updated_at": "2026-12-05T12:00:00Z"
    }
]


def inventory_rows(db: Any) -> list[dict[str, Any]]:
    if db is None:
        # Fall back to local mock data for zero-config hackathon testing
        return DEFAULT_LOCAL_INVENTORY
    settings = get_settings()
    try:
        data = db.table(settings.inventory_table).select("*").limit(1000).execute().data
        return data if data is not None else DEFAULT_LOCAL_INVENTORY
    except Exception:
        return DEFAULT_LOCAL_INVENTORY


def _summary(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(row.get("id", "")),
        "name": row.get("name", ""),
        "quantity": row.get("quantity", 0),
        "unit": row.get("unit") or "units",
        "supplier": row.get("supplier"),
        "updated_at": row.get("updated_at"),
        "reorder_level": row.get("reorder_level"),
    }


def find_stock_item(db: Any, item_name: str) -> dict[str, Any]:
    """Find exact, partial, or alias matches for a spoken item name."""
    rows = inventory_rows(db)
    needle = item_name.casefold().strip()
    exact = [row for row in rows if str(row.get("name", "")).casefold().strip() == needle]
    matches = exact or [
        row for row in rows
        if needle in str(row.get("name", "")).casefold()
        or str(row.get("name", "")).casefold() in needle
        or any(needle == str(alias).casefold() for alias in (row.get("aliases") or []))
    ]
    return {"matches": [_summary(row) for row in matches[:10]], "ambiguous": len(matches) > 1}


def get_item_stock(db: Any, item_id: str) -> dict[str, Any]:
    """Return current stock for a known product ID."""
    rows = inventory_rows(db)
    row = next((item for item in rows if str(item.get("id")) == item_id), None)
    return {"item": _summary(row) if row else None}


def search_stock(db: Any, query: str = "", low_stock_only: bool = False) -> dict[str, Any]:
    """Search inventory or list products at/below their reorder level."""
    rows = inventory_rows(db)
    needle = query.casefold().strip()
    if needle:
        rows = [row for row in rows if needle in str(row.get("name", "")).casefold()]
    if low_stock_only:
        rows = [row for row in rows if row.get("reorder_level") is not None and float(row.get("quantity") or 0) <= float(row["reorder_level"])]
    rows.sort(key=lambda row: str(row.get("name", "")).casefold())
    return {"items": [_summary(row) for row in rows[:100]], "count": len(rows)}


def get_stock_summary(db: Any) -> dict[str, Any]:
    """Count total products, low-stock products, and out-of-stock products."""
    rows = inventory_rows(db)
    low = [row for row in rows if row.get("reorder_level") is not None and float(row.get("quantity") or 0) <= float(row["reorder_level"])]
    out = [row for row in rows if float(row.get("quantity") or 0) <= 0]
    return {"item_count": len(rows), "low_stock_count": len(low), "out_of_stock_count": len(out)}
