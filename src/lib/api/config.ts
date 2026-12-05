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

export function isLiveBackend() {
  return getApiBaseUrl().length > 0;
}
