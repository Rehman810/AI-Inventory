"""FastAPI application and HTTP endpoints for the inventory backend."""

from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from db import get_db_cursor, init_db, reset_demo_db
from guardrails import ingest_inventory, resolve_action
from schemas import IngestRequest, ResolveActionRequest


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title="Inventory Guardrails API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/dashboard/summary")
def dashboard_summary() -> dict[str, Any]:
    with get_db_cursor(commit=False) as cur:
        cur.execute("SELECT COUNT(*) AS total_items FROM inventory_items;")
        total_items = int(cur.fetchone()["total_items"])

        cur.execute(
            """
            SELECT id, name, quantity, unit, unit_price, updated_at
            FROM inventory_items
            WHERE quantity <= 10
            ORDER BY quantity ASC, name ASC;
            """
        )
        low_stock_items = [dict(row) for row in cur.fetchall()]

        cur.execute(
            "SELECT COUNT(*) AS pending_count FROM pending_actions WHERE status = 'pending';"
        )
        pending_approvals_count = int(cur.fetchone()["pending_count"])

        cur.execute(
            """
            SELECT id, item_name, action, qty_delta, unit_price, source, created_at
            FROM inventory_logs
            ORDER BY created_at DESC, id DESC
            LIMIT 10;
            """
        )
        recent_logs = [dict(row) for row in cur.fetchall()]

    return {
        "total_items": total_items,
        "low_stock_items": low_stock_items,
        "pending_approvals_count": pending_approvals_count,
        "recent_logs": recent_logs,
    }


@app.get("/inventory")
def get_inventory() -> dict[str, list[dict[str, Any]]]:
    with get_db_cursor(commit=False) as cur:
        cur.execute(
            """
            SELECT id, name, quantity, unit, unit_price, updated_at
            FROM inventory_items
            ORDER BY name ASC;
            """
        )
        items = [dict(row) for row in cur.fetchall()]
    return {"items": items}


@app.post("/inventory/ingest")
def ingest(payload: IngestRequest) -> dict[str, Any]:
    return ingest_inventory(
        session_id=payload.session_id,
        source=payload.source,
        raw_input=payload.raw_input,
        items=payload.items,
    )


@app.get("/pending-actions")
def get_pending_actions(
    status: str | None = Query(default="pending"),
) -> dict[str, list[dict[str, Any]]]:
    with get_db_cursor(commit=False) as cur:
        if status:
            cur.execute(
                """
                SELECT id, session_id, source, raw_input, extracted_items, reason,
                       status, created_at, resolved_at
                FROM pending_actions
                WHERE status = %s
                ORDER BY created_at DESC, id DESC;
                """,
                (status,),
            )
        else:
            cur.execute(
                """
                SELECT id, session_id, source, raw_input, extracted_items, reason,
                       status, created_at, resolved_at
                FROM pending_actions
                ORDER BY created_at DESC, id DESC;
                """
            )
        rows = [dict(row) for row in cur.fetchall()]
    return {"pending_actions": rows}


@app.post("/pending-actions/{action_id}/resolve")
def resolve_pending_action(
    action_id: int, payload: ResolveActionRequest
) -> dict[str, Any]:
    try:
        result = resolve_action(
            action_id=action_id,
            decision=payload.decision,
            override_items=payload.override_items,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if result is None:
        raise HTTPException(status_code=404, detail=f"Pending action {action_id} not found")

    return result


@app.get("/logs")
def get_logs(limit: int = Query(default=50, ge=1, le=500)) -> dict[str, list[dict[str, Any]]]:
    with get_db_cursor(commit=False) as cur:
        cur.execute(
            """
            SELECT id, item_name, action, qty_delta, unit_price, source, created_at
            FROM inventory_logs
            ORDER BY created_at DESC, id DESC
            LIMIT %s;
            """,
            (limit,),
        )
        logs = [dict(row) for row in cur.fetchall()]
    return {"logs": logs}


@app.post("/demo/reset")
def reset_demo() -> dict[str, str]:
    reset_demo_db()
    return {"status": "reset"}
