# FastAPI inventory tools

This backend exposes read-only Gemini function tools that query the existing Supabase inventory table. It does not create tables or change stock.

Tools:

- `find_stock_item(item_name)` finds a matching product and reports ambiguity.
- `get_item_stock(item_id)` returns the current quantity and unit.
- `search_stock(query, low_stock_only)` searches products or low-stock rows.
- `get_stock_summary()` returns total, low-stock, and out-of-stock counts.

Routes:

- `GET /health` health check.
- `GET /ai/tools` function definitions exposed to Gemini.
- `POST /ai/query` with `{"text":"Aquafina ki kitni bottles bachi hain?"}`.

Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY` in `backend/.env` locally or as backend Vercel environment variables. Set `INVENTORY_TABLE` if the existing table is not named `inventory`. Configure `FRONTEND_URL` for CORS; `http://localhost:3000` is always allowed.

Run locally:

```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

Then open `http://localhost:8000/docs`. The `index.py` entry point supports the Vercel Python runtime when `backend/` is the project root.
