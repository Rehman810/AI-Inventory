from typing import Any
from fastapi import HTTPException
from google import genai
from google.genai import types

from app.config import Settings
from app.inventory_tools import (
    find_stock_item,
    get_item_stock,
    get_stock_summary,
    search_stock,
    adjust_stock,
    set_stock_quantity
)

TOOL_DECLARATIONS = [
    {
        "name": "find_stock_item",
        "description": "Find products matching a name or alias. Use for item-specific queries.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "item_name": {"type": "STRING", "description": "Product name as said or typed"}
            },
            "required": ["item_name"]
        }
    },
    {
        "name": "get_item_stock",
        "description": "Get current quantity for a known product ID.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "item_id": {"type": "STRING"}
            },
            "required": ["item_id"]
        }
    },
    {
        "name": "search_stock",
        "description": "Search products, or list items at or below reorder level.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "query": {"type": "STRING"},
                "low_stock_only": {"type": "BOOLEAN"}
            }
        }
    },
    {
        "name": "get_stock_summary",
        "description": "Count total, low-stock, and out-of-stock products.",
        "parameters": {"type": "OBJECT", "properties": {}}
    },
    {
        "name": "adjust_stock",
        "description": "Add or deduct stock for an item. Use negative quantity_delta for sales/deductions (e.g. -5 for 5 sold) and positive for restock/received goods (e.g. +10 for 10 arrived).",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "item_name": {"type": "STRING", "description": "Name of the product to adjust"},
                "quantity_delta": {"type": "NUMBER", "description": "Positive number to add, negative number to deduct"},
                "reason": {"type": "STRING", "description": "Reason such as 'sale', 'maal aaya', 'maal bika', 'manual adjust'"}
            },
            "required": ["item_name", "quantity_delta"]
        }
    },
    {
        "name": "set_stock_quantity",
        "description": "Explicitly set the total count of an item when the owner does an exact count or inventory reset.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "item_name": {"type": "STRING", "description": "Name of the product"},
                "new_quantity": {"type": "NUMBER", "description": "New exact quantity"}
            },
            "required": ["item_name", "new_quantity"]
        }
    }
]


def _execute_tool(name: str, args: dict[str, Any], db: Any) -> dict[str, Any]:
    tools = {
        "find_stock_item": lambda: find_stock_item(db, str(args.get("item_name", ""))),
        "get_item_stock": lambda: get_item_stock(db, str(args.get("item_id", ""))),
        "search_stock": lambda: search_stock(db, str(args.get("query", "")), bool(args.get("low_stock_only", False))),
        "get_stock_summary": lambda: get_stock_summary(db),
        "adjust_stock": lambda: adjust_stock(
            item_name=str(args.get("item_name", "")),
            quantity_delta=float(args.get("quantity_delta", 0)),
            reason=str(args.get("reason", "sale"))
        ),
        "set_stock_quantity": lambda: set_stock_quantity(
            item_name=str(args.get("item_name", "")),
            new_quantity=float(args.get("new_quantity", 0))
        )
    }
    if name not in tools:
        raise HTTPException(status_code=400, detail="The AI requested an unsupported inventory tool.")
    return tools[name]()


def answer_stock_question(text: str, db: Any, settings: Settings) -> dict[str, Any]:
    if not settings.gemini_api_key:
        raise HTTPException(status_code=503, detail="Set GEMINI_API_KEY in backend environment variables.")
    model = genai.Client(api_key=settings.gemini_api_key)
    conversation: list[Any] = [text]
    config = types.GenerateContentConfig(
        system_instruction=(
            "You are an active AI shop inventory assistant. Understand English, Urdu, and Roman Urdu. "
            "You can both ANSWER questions about stock and UPDATE/ADJUST stock in the shop database. "
            "When the user mentions sales, items sold, or stock deduction (e.g. '5 sugar bech di', 'sold 2 tea', 'maal bika'), "
            "call adjust_stock with a negative quantity_delta. "
            "When the user mentions goods received or new stock (e.g. '10 chai aayi', 'restocked 20 oil', 'maal aaya'), "
            "call adjust_stock with a positive quantity_delta. "
            "When the user asks for stock count, call find_stock_item or search_stock. "
            "Always respond in the user's language (Urdu, Roman Urdu, or English) confirming the action clearly with new remaining quantities."
        ),
        tools=[types.Tool(function_declarations=TOOL_DECLARATIONS)],
        temperature=0.1,
    )
    tool_results: list[dict[str, Any]] = []
    try:
        response = model.models.generate_content(model=settings.gemini_model, contents=conversation, config=config)
        for _ in range(4):
            candidate = response.candidates[0].content if response.candidates else None
            calls = [part.function_call for part in (candidate.parts if candidate else []) if part.function_call]
            if not calls:
                return {"answer": response.text or "Done.", "tool_results": tool_results}
            conversation.append(candidate)
            function_responses = []
            for call in calls:
                name = call.name or ""
                result = _execute_tool(name, dict(call.args or {}), db)
                tool_results.append({"tool": name, "result": result})
                function_responses.append(types.Part.from_function_response(name=name, response={"result": result}))
            conversation.append(types.Content(role="user", parts=function_responses))
            response = model.models.generate_content(model=settings.gemini_model, contents=conversation, config=config)
        return {"answer": response.text or "Action processed.", "tool_results": tool_results}
    except HTTPException:
        raise
    except Exception as exc:
        status = getattr(exc, "status_code", None) or getattr(exc, "code", None)
        reason = f" (provider status {status})" if isinstance(status, int) else ""
        raise HTTPException(status_code=502, detail=f"Gemini inventory query failed{reason}. Check the API key and try again.") from exc
