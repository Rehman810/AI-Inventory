import type {
  AlertsPayload,
  AuthPayload,
  BillDraft,
  BillKind,
  ChatTurnResponse,
  DayEndStatus,
  User,
} from "../types";
import { agentChatTurn } from "./agent-chat";
import { backendFetch } from "./backend";
import { getAgentChatUrl, isKhataLive, isLiveBackend } from "./config";
import {
  adjustKhataStock,
  fetchKhataAlerts,
  fetchKhataHistory,
  fetchKhataInventory,
  lookupKhataItem,
} from "./khata";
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
import {
  mockAdjustStock,
  mockAlerts,
  mockConfirmBill,
  mockCustomerAsk,
  mockCustomerMessages,
  mockDayEnd,
  mockExtractBill,
  mockLookupBarcode,
  mockPreviewBill,
  mockSetDayEnd,
  mockShelfPhoto,
} from "./shop-mock";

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

async function withKhataShelf(turn: ChatTurnResponse): Promise<ChatTurnResponse> {
  if (!isKhataLive()) return turn;
  const [inventory, history] = await Promise.all([fetchKhataInventory(), fetchKhataHistory()]);
  return { ...turn, inventory, history };
}

export async function sendChatMessage(
  text: string,
  token?: string | null,
): Promise<ChatTurnResponse> {
  if (getAgentChatUrl()) return withKhataShelf(await agentChatTurn(text, "text"));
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
  const spoken = transcript?.trim() ?? "";
  if (getAgentChatUrl()) {
    if (!spoken) {
      throw new Error("The mic did not catch any words. Try again, or type the line.");
    }
    return withKhataShelf(await agentChatTurn(spoken, "voice"));
  }
  if (!isLiveBackend()) {
    return mockChatTurn(
      spoken || "(voice clip stored — backend STT will transcribe this)",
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
  if (isKhataLive()) return fetchKhataInventory();
  if (!isLiveBackend()) return mockInventory();
  return backendFetch("/inventory", {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}

export async function fetchHistory(token?: string | null) {
  if (isKhataLive()) return fetchKhataHistory();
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

export async function extractBill(kind: BillKind, fileName: string, size: number) {
  if (!isLiveBackend()) return mockExtractBill({ kind, fileName, size });
  return backendFetch("/bills/extract", {
    method: "POST",
    body: JSON.stringify({ kind, fileName, size }),
  });
}

export async function previewBill(draft: BillDraft) {
  if (!isLiveBackend()) return mockPreviewBill(draft);
  return backendFetch("/bills/preview", { method: "POST", body: JSON.stringify(draft) });
}

export async function confirmBill(draft: BillDraft) {
  if (!isLiveBackend()) return mockConfirmBill(draft);
  return backendFetch("/bills/confirm", { method: "POST", body: JSON.stringify(draft) });
}

export async function adjustStock(itemId: string, delta: number) {
  if (isKhataLive()) return adjustKhataStock(itemId, delta);
  if (!isLiveBackend()) return mockAdjustStock(itemId, delta);
  return backendFetch("/stock/adjust", {
    method: "POST",
    body: JSON.stringify({ itemId, delta }),
  });
}

export async function fetchDayEnd() {
  if (!isLiveBackend()) return mockDayEnd();
  return backendFetch("/day-end");
}

export async function setDayEndMark(itemId: string, status: DayEndStatus) {
  if (!isLiveBackend()) return mockSetDayEnd(itemId, status);
  return backendFetch("/day-end", { method: "POST", body: JSON.stringify({ itemId, status }) });
}

export async function checkShelfPhoto(fileName: string) {
  if (!isLiveBackend()) return mockShelfPhoto(fileName);
  return backendFetch("/day-end/photo", { method: "POST", body: JSON.stringify({ fileName }) });
}

export async function fetchAlerts(): Promise<AlertsPayload> {
  if (isKhataLive()) return fetchKhataAlerts();
  if (!isLiveBackend()) return mockAlerts();
  return backendFetch("/alerts");
}

export async function customerAsk(text: string) {
  if (!isLiveBackend()) return mockCustomerAsk(text);
  return backendFetch("/customer/ask", { method: "POST", body: JSON.stringify({ text }) });
}

export async function fetchCustomerMessages() {
  if (!isLiveBackend()) return mockCustomerMessages();
  return backendFetch("/customer/messages");
}

export async function lookupBarcode(code: string) {
  if (isKhataLive()) return lookupKhataItem(code);
  if (!isLiveBackend()) return mockLookupBarcode(code);
  return backendFetch("/barcode/lookup", { method: "POST", body: JSON.stringify({ code }) });
}
