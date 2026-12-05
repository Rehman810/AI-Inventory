# Ledger frontend

Next.js UI for conversational inventory. Type or speak a shop line. Stock and the day book update from the same turn.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). From the repo root you can also run `npm run dev`.

## Connect a backend

Talk sends each line to the shop agent at `AGENT_CHAT_URL` (default `https://ai-inventory-pied.vercel.app/chat`) and shows `reply` in the thread. Set `AGENT_CHAT_URL=` empty to use the local mock replies instead.

Leave `API_BASE_URL` empty to use the in-app mock for the rest of the desk. When the API in `../backend` is ready, set it in `.env.local`:

```
API_BASE_URL=http://localhost:8000
```

The browser talks only to same-origin `/api/*`.

Expected routes:

| Method | Path | Body |
| --- | --- | --- |
| POST | `/chat/messages` | `{ text }` |
| DELETE | `/chat/messages` | |
| POST | `/chat/voice` | `multipart`: `audio`, `mimeType`, optional `transcript` |
| GET | `/chat/messages` | |
| GET | `/inventory` | |
| GET | `/history` | |

Chat JSON: `{ userMessage, assistantMessage, parsedAction, inventory, history }` matching `src/lib/types.ts`.
