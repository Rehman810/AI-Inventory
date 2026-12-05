from typing import Any
import psycopg2
from psycopg2.extras import RealDictCursor
from app.config import get_settings


def get_db_connection():
    settings = get_settings()
    if not settings.database_url:
        return None
    try:
        return psycopg2.connect(settings.database_url)
    except Exception as e:
        print('Postgres connection error:', e)
        return None


def inventory_rows(db: Any = None) -> list[dict[str, Any]]:
    settings = get_settings()
    conn = get_db_connection()
    if conn:
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(f"SELECT id, name, quantity, unit, unit_price, updated_at FROM {settings.inventory_table} ORDER BY name ASC;")
                rows = cur.fetchall()
                return [dict(r) for r in rows]
        except Exception as e:
            print("DB query error:", e)
        finally:
            conn.close()

    return [
        {"id": 1, "name": "sugar 1kg", "quantity": 60.0, "unit": "kg", "unit_price": 140.0, "reorder_level": 10},
        {"id": 2, "name": "tea 500g", "quantity": 20.0, "unit": "pack", "unit_price": 650.0, "reorder_level": 5},
        {"id": 3, "name": "dalda ghee", "quantity": 25.0, "unit": "pack", "unit_price": 510.0, "reorder_level": 5},
        {"id": 4, "name": "rice 5kg", "quantity": 15.0, "unit": "bag", "unit_price": 1450.0, "reorder_level": 5},
    ]


def _summary(row: dict[str, Any]) -> dict[str, Any]:
    settings = get_settings()
    return {
        "id": str(row.get("id", "")),
        "name": row.get("name", ""),
        "quantity": float(row.get("quantity") or 0),
        "unit": row.get("unit") or "units",
        "unit_price": row.get("unit_price"),
        "updated_at": str(row.get("updated_at") or ""),
        "reorder_level": row.get("reorder_level") or settings.low_stock_threshold,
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
    settings = get_settings()
    if needle:
        rows = [row for row in rows if needle in str(row.get("name", "")).casefold()]
    if low_stock_only:
        threshold = settings.low_stock_threshold
        rows = [row for row in rows if float(row.get("quantity") or 0) <= float(row.get("reorder_level") or threshold)]
    rows.sort(key=lambda row: str(row.get("name", "")).casefold())
    return {"items": [_summary(row) for row in rows[:100]], "count": len(rows)}


def get_stock_summary(db: Any) -> dict[str, Any]:
    """Count total products, low-stock products, and out-of-stock products."""
    rows = inventory_rows(db)
    settings = get_settings()
    threshold = settings.low_stock_threshold
    low = [row for row in rows if float(row.get("quantity") or 0) <= float(row.get("reorder_level") or threshold)]
    out = [row for row in rows if float(row.get("quantity") or 0) <= 0]
    return {"item_count": len(rows), "low_stock_count": len(low), "out_of_stock_count": len(out)}


def adjust_stock(item_name: str, quantity_delta: float, reason: str = "sale") -> dict[str, Any]:
    """
    Adjust item stock by delta (positive to add stock, negative to deduct sale).
    Updates inventory_items in Supabase and inserts an audit record in inventory_logs.
    """
    conn = get_db_connection()
    if not conn:
        return {"error": "Database not connected"}
    settings = get_settings()
    needle = item_name.casefold().strip()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            # 1. Find the item
            cur.execute(f"SELECT id, name, quantity, unit, unit_price FROM {settings.inventory_table} WHERE LOWER(name) LIKE %s LIMIT 1;", (f"%{needle}%",))
            row = cur.fetchone()
            if not row:
                return {"success": False, "message": f"Product '{item_name}' not found in inventory."}

            old_qty = float(row["quantity"] or 0)
            new_qty = max(0.0, old_qty + float(quantity_delta))

            # 2. Update inventory_items
            cur.execute(
                f"UPDATE {settings.inventory_table} SET quantity = %s, updated_at = NOW() WHERE id = %s RETURNING id, name, quantity, unit, unit_price;",
                (new_qty, row["id"])
            )
            updated = cur.fetchone()

            # 3. Log to inventory_logs
            try:
                cur.execute(
                    "INSERT INTO inventory_logs (item_name, action, qty_delta, unit_price, source, created_at) VALUES (%s, %s, %s, %s, %s, NOW());",
                    (row["name"], "deduct" if quantity_delta < 0 else "add", quantity_delta, row.get("unit_price") or 0.0, reason)
                )
            except Exception as log_err:
                print("Logging error:", log_err)

            conn.commit()
            return {
                "success": True,
                "item_name": updated["name"],
                "previous_quantity": old_qty,
                "new_quantity": float(updated["quantity"]),
                "delta": quantity_delta,
                "unit": updated["unit"]
            }
    except Exception as e:
        conn.rollback()
        return {"error": str(e)}
    finally:
        conn.close()


def set_stock_quantity(item_name: str, new_quantity: float) -> dict[str, Any]:
    """Explicitly set the stock quantity of a product to a specific number."""
    conn = get_db_connection()
    if not conn:
        return {"error": "Database not connected"}
    settings = get_settings()
    needle = item_name.casefold().strip()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(f"SELECT id, name, quantity, unit FROM {settings.inventory_table} WHERE LOWER(name) LIKE %s LIMIT 1;", (f"%{needle}%",))
            row = cur.fetchone()
            if not row:
                return {"success": False, "message": f"Product '{item_name}' not found."}

            old_qty = float(row["quantity"] or 0)
            cur.execute(
                f"UPDATE {settings.inventory_table} SET quantity = %s, updated_at = NOW() WHERE id = %s RETURNING id, name, quantity, unit;",
                (new_quantity, row["id"])
            )
            updated = cur.fetchone()
            conn.commit()
            return {
                "success": True,
                "item_name": updated["name"],
                "previous_quantity": old_qty,
                "new_quantity": float(updated["quantity"]),
                "unit": updated["unit"]
            }
    except Exception as e:
        conn.rollback()
        return {"error": str(e)}
    finally:
        conn.close()
