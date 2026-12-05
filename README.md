# AI-Inventory

Conversational inventory. The Next.js UI lives in `frontend/`. The API will live in `backend/`.

```
ai-inventory/
  frontend/   Next.js app (Talk, Board, Stock, Book)
  backend/    API — add this later
```


## Run the frontend

```bash
npm run dev
```

Or from the app folder:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

When the backend is ready, set `API_BASE_URL` in `frontend/.env.local`. Leave it empty to keep using the in-app mock.
