# Khata / AI server (FastAPI)

Inventory guardrails API (PostgreSQL). Runs locally with Uvicorn or on Vercel as a Python serverless function.

## Local

```bash
cd ai-server
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # set DATABASE_URL
uvicorn main:app --reload --port 8000
```

- Health: `GET /health`
- Inventory: `GET /inventory`

## Deploy on Vercel

From this folder (`ai-server`), not the monorepo root:

```bash
npm i -g vercel   # or: npx vercel@latest
vercel login
vercel link       # new project or link existing
vercel env add DATABASE_URL production   # paste Supabase pooler URL
vercel --prod
```

After deploy, open `https://<your-project>.vercel.app/health`.

Set `DATABASE_URL` in the Vercel dashboard (**Settings → Environment Variables**) for Production, Preview, and Development.