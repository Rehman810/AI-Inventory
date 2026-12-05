from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from supabase import Client, create_client

from app.ai import TOOL_DECLARATIONS, answer_stock_question
from app.config import Settings, get_settings
from app.schemas import ChatRequest, ChatResponse, StockQuestion


app = FastAPI(title="AI Inventory Assistant API", version="0.4.0")
settings = get_settings()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


def get_db(settings: Settings = Depends(get_settings)) -> Client:
    if not settings.supabase_url or not settings.supabase_service_role_key:
        return None
    try:
        return create_client(settings.supabase_url, settings.supabase_service_role_key)
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Could not connect to Supabase.") from exc


@app.get("/")
@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "AI Inventory Assistant API"}


@app.get("/ai/tools")
def list_ai_tools() -> dict[str, list[dict]]:
    """Expose the read-only Gemini function declarations for frontend inspection."""
    return {"tools": TOOL_DECLARATIONS}


@app.post("/chat", response_model=ChatResponse)
@app.post("/api/chat", response_model=ChatResponse)
def chat_endpoint(request: ChatRequest, db=Depends(get_db), config: Settings = Depends(get_settings)) -> ChatResponse:
    """
    Main Chat API for frontend WhatsApp-like chat and voice-to-text queries.
    Accepts either {"message": "..."} or {"text": "..."}.
    Returns clean natural reply and list of tools used.
    """
    try:
        text = request.query_text
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    result = answer_stock_question(text, db, config)
    tools_used = [tr.get("tool") for tr in result.get("tool_results", []) if tr.get("tool")]

    return ChatResponse(
        reply=result["answer"],
        status="success",
        tools_used=tools_used,
        tool_results=result.get("tool_results", []),
    )


@app.post("/ai/query")
def legacy_query_inventory(question: StockQuestion, db=Depends(get_db), config: Settings = Depends(get_settings)) -> dict:
    result = answer_stock_question(question.text, db, config)
    return {"answer": result["answer"], "tool_results": result["tool_results"]}
