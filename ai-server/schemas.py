"""Pydantic request/input schemas for the inventory backend."""

from typing import Literal

from pydantic import BaseModel, Field


class InventoryItemInput(BaseModel):
    name: str
    action: Literal["add", "deduct", "set"] = "add"
    quantity: float | None = None
    unit: str = "unit"
    unit_price: float | None = None


class IngestRequest(BaseModel):
    session_id: str = "shop-1"
    source: Literal["text", "audio", "image", "api"] = "text"
    raw_input: str | None = None
    items: list[InventoryItemInput] = Field(default_factory=list)


class ResolveActionRequest(BaseModel):
    decision: Literal["approve", "reject"]
    override_items: list[InventoryItemInput] | None = None
