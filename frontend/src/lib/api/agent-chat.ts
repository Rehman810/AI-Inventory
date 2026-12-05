import type { ChatTurnResponse } from "../types";
import { ApiError } from "./backend";
import { getAgentChatUrl } from "./config";
import { mockChatTurn, rememberAgentTurn } from "./mock";

type AgentPayload = {
  reply?: unknown;
  status?: unknown;
  detail?: unknown;
  error?: unknown;
};

function plainReply(text: string) {
  return text.replace(/\*\*(.*?)\*\*/g, "$1").replace(/__(.*?)__/g, "$1").trim();
}

function agentErrorMessage(payload: AgentPayload, fallback: string) {
  if (typeof payload.reply === "string" && payload.reply.trim()) return plainReply(payload.reply);
  if (typeof payload.error === "string" && payload.error.trim()) return payload.error;
  const detail = payload.detail;
  if (typeof detail === "string" && detail.trim()) return detail;
  if (Array.isArray(detail) && detail[0] && typeof detail[0] === "object" && "msg" in detail[0]) {
    return String(detail[0].msg);
  }
  return fallback;
}

export async function agentChatTurn(
  text: string,
  source: "text" | "voice" = "text",
): Promise<ChatTurnResponse> {
  const url = getAgentChatUrl();
  if (!url) return mockChatTurn(text, source);

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text }),
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new ApiError("The shop agent did not respond. Try that line again.", 504);
  }

  const payload = (await response.json().catch(() => ({}))) as AgentPayload;
  if (!response.ok || payload.status === "error") {
    throw new ApiError(
      agentErrorMessage(payload, "The shop agent could not answer that."),
      response.ok ? 502 : response.status,
    );
  }

  const reply = plainReply(typeof payload.reply === "string" ? payload.reply : "");
  if (!reply) {
    throw new ApiError("The shop agent sent an empty reply.", 502);
  }

  return rememberAgentTurn(text, reply, source);
}
