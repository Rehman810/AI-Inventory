# Ledger

Next.js frontend for conversational inventory. Open the app and type or speak a shop line. Stock and the day book update from the same turn. Auth screens are not in the UI yet.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Connect a backend

Leave `API_BASE_URL` empty to use the in-app mock. When the API is ready, set it in `.env.local`:

```
API_BASE_URL=http://localhost:8000
```

The browser talks only to same-origin `/api/*`.

Expected routes:

| Method | Path | Body |
| --- | --- | --- |
| POST | `/chat/messages` | `{ text }` |
| POST | `/chat/voice` | `multipart`: `audio`, `mimeType`, optional `transcript` |
| GET | `/chat/messages` | |
| GET | `/inventory` | |
| GET | `/history` | |

Chat JSON: `{ userMessage, assistantMessage, parsedAction, inventory, history }` matching `src/lib/types.ts`.
# AI-Inventory
