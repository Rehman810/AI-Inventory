import type { AuthPayload, ChatTurnResponse, User } from "../types";
import { backendFetch } from "./backend";
import { isLiveBackend } from "./config";
import {
  mockChatTurn,
  mockClearMessages,
  mockHistory,
  mockInventory,
  mockLogin,
  mockLogout,
  mockMe,
  mockMessages,
  mockRegister,
} from "./mock";

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  shopName: string;
}): Promise<AuthPayload> {
  if (!isLiveBackend()) return mockRegister(input);
  return backendFetch("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthPayload> {
  if (!isLiveBackend()) return mockLogin(input);
  return backendFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function currentUser(token?: string | null): Promise<User> {
  if (!isLiveBackend()) return mockMe(token);
  return backendFetch("/auth/me", {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}

export async function logoutUser(token?: string | null) {
  if (!isLiveBackend()) {
    mockLogout(token);
    return { ok: true };
  }
  return backendFetch("/auth/logout", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}

export async function sendChatMessage(
  text: string,
  token?: string | null,
): Promise<ChatTurnResponse> {
  if (!isLiveBackend()) return mockChatTurn(text, "text");
  return backendFetch("/chat/messages", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: JSON.stringify({ text }),
  });
}

export async function sendChatVoice(
  audio: Blob,
  mimeType: string,
  token?: string | null,
  transcript?: string,
): Promise<ChatTurnResponse> {
  if (!isLiveBackend()) {
    return mockChatTurn(
      transcript?.trim() ||
        "(voice clip stored — backend STT will transcribe this)",
      "voice",
    );
  }
  const form = new FormData();
  form.append("audio", audio, mimeType.includes("mp4") ? "voice.mp4" : "voice.webm");
  form.append("mimeType", mimeType);
  if (transcript) form.append("transcript", transcript);
  return backendFetch("/chat/voice", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: form,
  });
}

export async function fetchInventory(token?: string | null) {
  if (!isLiveBackend()) return mockInventory();
  return backendFetch("/inventory", {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}

export async function fetchHistory(token?: string | null) {
  if (!isLiveBackend()) return mockHistory();
  return backendFetch("/history", {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}

export async function fetchMessages(token?: string | null) {
  if (!isLiveBackend()) return mockMessages();
  return backendFetch("/chat/messages", {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}

export async function clearChatMessages(token?: string | null) {
  if (!isLiveBackend()) return mockClearMessages();
  return backendFetch("/chat/messages", {
    method: "DELETE",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}
