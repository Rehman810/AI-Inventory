from typing import Any

from fastapi import HTTPException
from google import genai
from google.genai import types

from app.config import Settings
from app.inventory_tools import find_stock_item, get_item_stock, get_stock_summary, search_stock


TOOL_DECLARATIONS = [
    {"name": "find_stock_item", "description": "Find products matching a name or alias. Use for item-specific questions.", "parameters": {"type": "OBJECT", "properties": {"item_name": {"type": "STRING", "description": "Product name as the user said or typed it"}}, "required": ["item_name"]}},
    {"name": "get_item_stock", "description": "Get current quantity for one known product ID after finding a unique product.", "parameters": {"type": "OBJECT", "properties": {"item_id": {"type": "STRING"}}, "required": ["item_id"]}},
    {"name": "search_stock", "description": "Search products, optionally showing only items at or below their reorder level.", "parameters": {"type": "OBJECT", "properties": {"query": {"type": "STRING"}, "low_stock_only": {"type": "BOOLEAN"}}}},
    {"name": "get_stock_summary", "description": "Count total, low-stock, and out-of-stock products.", "parameters": {"type": "OBJECT", "properties": {}}},
]


def _execute_tool(name: str, args: dict[str, Any], db: Any) -> dict[str, Any]:
    tools = {
        "find_stock_item": lambda: find_stock_item(db, str(args.get("item_name", ""))),
        "get_item_stock": lambda: get_item_stock(db, str(args.get("item_id", ""))),
        "search_stock": lambda: search_stock(db, str(args.get("query", "")), bool(args.get("low_stock_only", False))),
        "get_stock_summary": lambda: get_stock_summary(db),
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
            "You are a read-only shop inventory assistant. Understand English, Urdu, and Roman Urdu. "
            "Only answer inventory questions. Use tools for all stock facts; never guess quantities. "
            "Never change stock. If there are multiple matches, ask which product the shopkeeper means. "
            "If no item matches, say you could not find it. Answer briefly in the user's language."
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
                return {"answer": response.text or "I couldn't answer that stock question.", "tool_results": tool_results}
            conversation.append(candidate)
            function_responses = []
            for call in calls:
                name = call.name or ""
                result = _execute_tool(name, dict(call.args or {}), db)
                tool_results.append({"tool": name, "result": result})
                function_responses.append(types.Part.from_function_response(name=name, response={"result": result}))
            conversation.append(types.Content(role="user", parts=function_responses))
            response = model.models.generate_content(model=settings.gemini_model, contents=conversation, config=config)
        raise HTTPException(status_code=502, detail="The AI requested too many inventory lookups.")
    except HTTPException:
        raise
    except Exception as exc:
        status = getattr(exc, "status_code", None) or getattr(exc, "code", None)
        reason = f" (provider status {status})" if isinstance(status, int) else ""
        raise HTTPException(status_code=502, detail=f"Gemini inventory query failed{reason}. Check the API key and try again.") from exc
