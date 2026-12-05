/**
 * Backend contract
 * ----------------
 * Point API_BASE_URL at your API. The Next.js BFF (app/api/*) proxies
 * browser calls, attaches the session cookie, and never exposes tokens
 * to client JS.
 *
 * POST /auth/register  { name, email, password, shopName }
 * POST /auth/login     { email, password }
 * POST /auth/logout
 * GET  /auth/me
 * POST /auth/refresh   { refreshToken }            optional
 *
 * POST /chat/messages  { text, conversationId? }
 * POST /chat/voice     multipart/form-data: audio, mimeType, conversationId?
 * GET  /chat/messages  ?conversationId=
 *
 * GET  /inventory
 * GET  /history
 *
 * Auth responses should look like:
 * { user, tokens: { accessToken, refreshToken?, expiresIn? } }
 *
 * Chat responses should look like ChatTurnResponse in src/lib/types.ts
 */

export const ACCESS_COOKIE = "ledger_access";
export const REFRESH_COOKIE = "ledger_refresh";

export function getApiBaseUrl() {
  return process.env.API_BASE_URL?.replace(/\/$/, "") ?? "";
}

const DEFAULT_AGENT_CHAT_URL = "https://ai-inventory-pied.vercel.app/chat";
const DEFAULT_KHATA_URL = "https://khata-khaki.vercel.app";

/** Inventory guardrails API (dashboard, shelf, logs, ingest). Empty disables it. */
export function getKhataBaseUrl() {
  if (process.env.KHATA_API_URL === "") return "";
  return (process.env.KHATA_API_URL ?? DEFAULT_KHATA_URL).replace(/\/$/, "");
}

export function isKhataLive() {
  return getKhataBaseUrl().length > 0;
}

/** Shop chat agent. An empty AGENT_CHAT_URL keeps the local mock replies. */
export function getAgentChatUrl() {
  if (process.env.AGENT_CHAT_URL === "") return "";
  return (process.env.AGENT_CHAT_URL ?? DEFAULT_AGENT_CHAT_URL).replace(/\/$/, "");
}

export function isLiveBackend() {
  return getApiBaseUrl().length > 0;
}
