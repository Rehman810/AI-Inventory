"""PostgreSQL database connection, schema initialization, and demo reset helpers."""

from contextlib import contextmanager
import os
from typing import Iterator

from dotenv import load_dotenv
import psycopg2
from psycopg2.extensions import connection as PgConnection
from psycopg2.extras import RealDictCursor

load_dotenv()

SEED_ITEMS: tuple[tuple[str, float, str, float], ...] = (
    ("sugar 1kg", 50.0, "kg", 140.0),
    ("tea 500g", 20.0, "pack", 650.0),
    ("dalda ghee", 25.0, "pack", 510.0),
    ("rice 5kg", 15.0, "bag", 1450.0),
)

_SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS inventory_items (
    id SERIAL PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
    unit TEXT NOT NULL DEFAULT 'unit',
    unit_price DOUBLE PRECISION NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pending_actions (
    id SERIAL PRIMARY KEY,
    session_id TEXT NOT NULL DEFAULT 'shop-1',
    source TEXT NOT NULL DEFAULT 'text',
    raw_input TEXT,
    extracted_items JSONB NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS inventory_logs (
    id SERIAL PRIMARY KEY,
    item_name TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('add', 'deduct', 'set')),
    qty_delta DOUBLE PRECISION NOT NULL,
    unit_price DOUBLE PRECISION NOT NULL DEFAULT 0,
    source TEXT NOT NULL DEFAULT 'text',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
"""

_INSERT_SEED_SQL = """
INSERT INTO inventory_items (name, quantity, unit, unit_price)
VALUES (%s, %s, %s, %s);
"""


def get_database_url() -> str:
    """Return DATABASE_URL from environment variables or raise a clear error."""
    database_url = os.getenv("DATABASE_URL", "").strip()
    if not database_url:
        raise RuntimeError("DATABASE_URL environment variable is not set")
    return database_url


def get_connection() -> PgConnection:
    """Open a new PostgreSQL connection configured with RealDictCursor."""
    return psycopg2.connect(get_database_url(), cursor_factory=RealDictCursor)


@contextmanager
def get_db_cursor(commit: bool = True) -> Iterator[RealDictCursor]:
    """Yield a RealDictCursor within a managed transaction and close afterward."""
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            yield cur
        if commit:
            conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def _seed_inventory(cur: RealDictCursor) -> None:
    """Insert the initial demo inventory items."""
    cur.executemany(_INSERT_SEED_SQL, SEED_ITEMS)


def init_db() -> None:
    """Create tables if needed and seed inventory_items when empty."""
    with get_db_cursor() as cur:
        cur.execute(_SCHEMA_SQL)
        cur.execute("SELECT EXISTS (SELECT 1 FROM inventory_items) AS has_rows;")
        row = cur.fetchone()
        if not row or not row["has_rows"]:
            _seed_inventory(cur)


def reset_demo_db() -> None:
    """Reset inventory_items to seed data and clear pending_actions and inventory_logs."""
    with get_db_cursor() as cur:
        cur.execute(_SCHEMA_SQL)
        cur.execute(
            "TRUNCATE TABLE inventory_items, pending_actions, inventory_logs RESTART IDENTITY CASCADE;"
        )
        _seed_inventory(cur)


if __name__ == "__main__":
    init_db()
    print("Database initialized.")
