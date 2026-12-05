"""Validation guardrails, inventory application, and pending action workflows."""

from typing import Any

from psycopg2.extras import Json

from db import get_db_cursor
from schemas import InventoryItemInput


def _normalize_name(name: str) -> str:
    return name.strip().lower()


def _fetch_existing_items(names: list[str]) -> dict[str, dict[str, Any]]:
    """Fetch existing inventory rows keyed by lowercase item name."""
    normalized = [n for n in {_normalize_name(name) for name in names} if n]
    if not normalized:
        return {}

    with get_db_cursor(commit=False) as cur:
        cur.execute(
            """
            SELECT id, name, quantity, unit, unit_price, updated_at
            FROM inventory_items
            WHERE LOWER(name) = ANY(%s);
            """,
            (normalized,),
        )
        rows = cur.fetchall()

    return {_normalize_name(row["name"]): dict(row) for row in rows}


def evaluate_items(items: list[InventoryItemInput]) -> list[str]:
    """Return guardrail failure reasons for a list of inventory item inputs."""
    reasons: list[str] = []
    existing_by_name = _fetch_existing_items([item.name for item in items])

    for idx, item in enumerate(items, start=1):
        norm_name = _normalize_name(item.name)
        label = item.name.strip() or f"item #{idx}"

        has_invalid_name = not norm_name
        has_invalid_qty = item.quantity is None or item.quantity <= 0

        if has_invalid_name:
            reasons.append(f"Item #{idx} has a missing or blank name.")
        if has_invalid_qty:
            reasons.append(f"Item '{label}' has missing or non-positive quantity ({item.quantity}).")

        if has_invalid_name or has_invalid_qty:
            continue

        existing = existing_by_name.get(norm_name)
        qty = float(item.quantity)  # guaranteed not None above

        if item.action == "deduct":
            if existing is None:
                reasons.append(
                    f"Cannot deduct {qty:g} of '{label}' because it does not exist in inventory."
                )
            elif float(existing["quantity"]) < qty:
                reasons.append(
                    f"Insufficient stock for '{label}': requested deduct {qty:g}, "
                    f"available {float(existing['quantity']):g}."
                )

        if item.unit_price is not None and existing is not None:
            old_price = float(existing["unit_price"])
            if old_price > 0:
                rel_change = abs(float(item.unit_price) - old_price) / old_price
                if rel_change > 0.25:
                    pct = rel_change * 100
                    reasons.append(
                        f"Price jump detected for '{label}': new price {float(item.unit_price):g} "
                        f"differs by {pct:.1f}% from current price {old_price:g} (>25% threshold)."
                    )

    return reasons


def apply_items_to_db(items: list[InventoryItemInput], source: str) -> list[dict[str, Any]]:
    """Apply inventory updates to inventory_items and record audit entries in inventory_logs."""
    applied: list[dict[str, Any]] = []

    with get_db_cursor() as cur:
        for item in items:
            norm_name = _normalize_name(item.name)
            if not norm_name:
                raise ValueError("Cannot apply an item with a blank name.")
            if item.quantity is None or item.quantity <= 0:
                raise ValueError(f"Cannot apply '{norm_name}' with invalid quantity: {item.quantity}")

            qty = float(item.quantity)

            cur.execute(
                """
                SELECT id, name, quantity, unit, unit_price
                FROM inventory_items
                WHERE LOWER(name) = %s
                FOR UPDATE;
                """,
                (norm_name,),
            )
            existing = cur.fetchone()

            if existing is not None:
                old_qty = float(existing["quantity"])
                old_price = float(existing["unit_price"])
                unit = (
                    item.unit.strip()
                    if item.unit and item.unit.strip() and item.unit.strip() != "unit"
                    else existing["unit"]
                )
                effective_price = float(item.unit_price) if item.unit_price is not None else old_price

                if item.action == "add":
                    new_qty = old_qty + qty
                elif item.action == "deduct":
                    new_qty = max(0.0, old_qty - qty)
                else:  # "set"
                    new_qty = qty

                qty_delta = new_qty - old_qty

                cur.execute(
                    """
                    UPDATE inventory_items
                    SET quantity = %s,
                        unit = %s,
                        unit_price = %s,
                        updated_at = NOW()
                    WHERE id = %s
                    RETURNING id, name, quantity, unit, unit_price, updated_at;
                    """,
                    (new_qty, unit, effective_price, existing["id"]),
                )
                updated_row = dict(cur.fetchone())
            else:
                unit = item.unit.strip() or "unit"
                effective_price = float(item.unit_price) if item.unit_price is not None else 0.0

                if item.action == "add":
                    new_qty = qty
                elif item.action == "deduct":
                    new_qty = 0.0
                else:  # "set"
                    new_qty = qty

                qty_delta = new_qty

                cur.execute(
                    """
                    INSERT INTO inventory_items (name, quantity, unit, unit_price, updated_at)
                    VALUES (%s, %s, %s, %s, NOW())
                    RETURNING id, name, quantity, unit, unit_price, updated_at;
                    """,
                    (norm_name, new_qty, unit, effective_price),
                )
                updated_row = dict(cur.fetchone())

            cur.execute(
                """
                INSERT INTO inventory_logs (item_name, action, qty_delta, unit_price, source)
                VALUES (%s, %s, %s, %s, %s);
                """,
                (updated_row["name"], item.action, qty_delta, effective_price, source),
            )
            applied.append(updated_row)

    return applied


def ingest_inventory(
    session_id: str,
    source: str,
    raw_input: str | None,
    items: list[InventoryItemInput],
) -> dict[str, Any]:
    """Evaluate items against guardrails; either queue for confirmation or apply immediately."""
    reasons = evaluate_items(items)
    serialized_items = [item.model_dump() for item in items]

    if reasons:
        reason_text = "; ".join(reasons)
        with get_db_cursor() as cur:
            cur.execute(
                """
                INSERT INTO pending_actions (session_id, source, raw_input, extracted_items, reason, status)
                VALUES (%s, %s, %s, %s, %s, 'pending')
                RETURNING id;
                """,
                (session_id, source, raw_input, Json(serialized_items), reason_text),
            )
            row = cur.fetchone()
        return {
            "status": "needs_confirmation",
            "pending_id": row["id"],
            "reason": reason_text,
            "items": serialized_items,
        }

    applied = apply_items_to_db(items, source)
    return {
        "status": "applied",
        "pending_id": None,
        "reason": None,
        "items": applied,
    }


def resolve_action(
    action_id: int,
    decision: str,
    override_items: list[InventoryItemInput] | None = None,
) -> dict[str, Any] | None:
    """Approve or reject a pending action by id. Returns None if not found."""
    with get_db_cursor(commit=False) as cur:
        cur.execute(
            """
            SELECT id, extracted_items, status
            FROM pending_actions
            WHERE id = %s;
            """,
            (action_id,),
        )
        row = cur.fetchone()

    if row is None:
        return None

    if row["status"] != "pending":
        raise ValueError(f"Pending action {action_id} is already '{row['status']}'.")

    if decision == "reject":
        with get_db_cursor() as cur:
            cur.execute(
                """
                UPDATE pending_actions
                SET status = 'rejected', resolved_at = NOW()
                WHERE id = %s;
                """,
                (action_id,),
            )
        return {"status": "rejected", "pending_id": action_id}

    items_to_apply = (
        override_items
        if override_items is not None
        else [InventoryItemInput.model_validate(item) for item in row["extracted_items"]]
    )

    applied = apply_items_to_db(items_to_apply, source="approved_override")

    with get_db_cursor() as cur:
        cur.execute(
            """
            UPDATE pending_actions
            SET status = 'approved', resolved_at = NOW()
            WHERE id = %s;
            """,
            (action_id,),
        )

    return {
        "status": "approved",
        "pending_id": action_id,
        "items": applied,
    }
