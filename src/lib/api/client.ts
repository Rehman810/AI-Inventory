import type {
  ChatMessage,
  ChatTurnResponse,
  HistoryEntry,
  InventoryItem,
  User,
} from "../types";

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    ...init,
    headers,
    credentials: "include",
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || "Request failed.");
  }
  return payload as T;
}

export const api = {
  me: () => request<{ user: User }>("/api/auth/me"),
  login: (email: string, password: string) =>
    request<{ user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (input: {
    name: string;
    email: string;
    password: string;
    shopName: string;
  }) =>
    request<{ user: User }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  messages: () => request<{ messages: ChatMessage[] }>("/api/chat/messages"),
  clearMessages: () =>
    request<{ ok: boolean }>("/api/chat/messages", { method: "DELETE" }),
  sendText: (text: string) =>
    request<ChatTurnResponse>("/api/chat/messages", {
      method: "POST",
      body: JSON.stringify({ text }),
    }),
  sendVoice: (audio: Blob | null, mimeType: string, transcript?: string) => {
    const form = new FormData();
    if (audio && audio.size > 0) form.append("audio", audio, "voice.webm");
    form.append("mimeType", mimeType);
    if (transcript) form.append("transcript", transcript);
    return request<ChatTurnResponse>("/api/chat/voice", {
      method: "POST",
      body: form,
    });
  },
  inventory: () => request<{ inventory: InventoryItem[] }>("/api/inventory"),
  history: () => request<{ history: HistoryEntry[] }>("/api/history"),
};
