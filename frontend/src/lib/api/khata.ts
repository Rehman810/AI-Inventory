import type { AlertsPayload, HistoryEntry, InventoryItem, ParsedAction, ShopAlert } from "../types";
import { ApiError } from "./backend";
import { getKhataBaseUrl } from "./config";

type KhataItem = {
  id: number | string;
  name: string;
  quantity: number;
  unit?: string;
  unit_price?: number | null;
  updated_at?: string;
};

type KhataLog = {
  id: number | string;
  item_name: string;
  action: string;
  qty_delta?: number | null;
  source?: string;
  created_at?: string;
};

type KhataSummary = {
  total_items?: number;
  low_stock_items?: KhataItem[];
  pending_approvals_count?: number;
  recent_logs?: KhataLog[];
};

async function khataFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const base = getKhataBaseUrl();
  if (!base) throw new ApiError("KHATA_API_URL is not set.", 503);

  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  let response: Response;
  try {
    response = await fetch(`${base}${path}`, {
      ...init,
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new ApiError("Khata did not respond. Try again in a moment.", 504);
  }

  const payload = (await response.json().catch(() => ({}))) as { detail?: unknown };
  if (!response.ok) {
    const detail = payload.detail;
    const message = typeof detail === "string" ? detail : "Khata request failed.";
    throw new ApiError(message, response.status);
  }
  return payload as T;
}

function stamp(value?: string) {
  if (!value) return new Date().toISOString();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

export function mapKhataItem(row: KhataItem): InventoryItem {
  return {
    id: String(row.id),
    name: row.name,
    quantity: Number(row.quantity) || 0,
    unit: row.unit || "unit",
    updatedAt: stamp(row.updated_at),
    reorderQty: 10,
  };
}

function mapAction(log: KhataLog): ParsedAction {
  const qty = Math.abs(Number(log.qty_delta) || 0);
  const type =
    log.action === "deduct" ? "STOCK_OUT" : log.action === "add" || log.action === "set" ? "STOCK_IN" : "UNKNOWN";
  return {
    type,
    quantity: qty,
    item: log.item_name,
    confidence: 1,
    raw: `${log.action} ${qty} ${log.item_name}`,
  };
}

export function mapKhataLog(log: KhataLog): HistoryEntry {
  const action = mapAction(log);
  const source =
    log.source === "audio" ? "voice" : log.source === "image" ? "bill" : log.source === "api" ? "tap" : "text";
  return {
    id: String(log.id),
    createdAt: stamp(log.created_at),
    source,
    transcript: action.raw,
    action,
    result: `${log.item_name}: ${log.action} ${Math.abs(Number(log.qty_delta) || 0)}`,
  };
}

export async function fetchKhataInventory() {
  const payload = await khataFetch<{ items?: KhataItem[] }>("/inventory");
  return (payload.items ?? []).map(mapKhataItem);
}

export async function fetchKhataHistory(limit = 50) {
  const payload = await khataFetch<{ logs?: KhataLog[] }>(`/logs?limit=${limit}`);
  return (payload.logs ?? []).map(mapKhataLog);
}

export async function fetchKhataAlerts(): Promise<AlertsPayload> {
  const summary = await khataFetch<KhataSummary>("/dashboard/summary");
  const low = summary.low_stock_items ?? [];
  const alerts: ShopAlert[] = low.map((item) => ({
    id: `low_${item.id}`,
    tone: Number(item.quantity) <= 5 ? "low" : "watch",
    title: Number(item.quantity) <= 5 ? `${item.name} is low` : `Watch ${item.name}`,
    detail: `${item.quantity} ${item.unit || "unit"} on hand.`,
    itemId: String(item.id),
  }));
  const pending = Number(summary.pending_approvals_count) || 0;
  if (pending > 0) {
    alerts.unshift({
      id: "pending",
      tone: "info",
      title: `${pending} pending approval${pending === 1 ? "" : "s"}`,
      detail: "A stock change is waiting to be approved in Khata.",
    });
  }
  return {
    alerts,
    reorders: low.map((item) => ({
      itemId: String(item.id),
      name: item.name,
      onHand: Number(item.quantity) || 0,
      suggestQty: Math.max(10 - (Number(item.quantity) || 0), 1),
    })),
    eveningReminder: false,
    reminderText: "",
  };
}

export async function adjustKhataStock(itemId: string, delta: number) {
  const inventory = await fetchKhataInventory();
  const item = inventory.find((row) => row.id === itemId);
  if (!item) throw new ApiError("Item not on the shelf.", 404);
  await khataFetch("/inventory/ingest", {
    method: "POST",
    body: JSON.stringify({
      session_id: "ledger-desk",
      source: "api",
      raw_input: `${delta >= 0 ? "+" : ""}${delta} ${item.name}`,
      items: [
        {
          name: item.name,
          action: delta >= 0 ? "add" : "deduct",
          quantity: Math.abs(delta),
          unit: item.unit,
        },
      ],
    }),
  });
  const [nextInventory, history] = await Promise.all([fetchKhataInventory(), fetchKhataHistory()]);
  const next = nextInventory.find((row) => row.id === itemId) ?? item;
  return { item: next, inventory: nextInventory, history };
}

export async function lookupKhataItem(code: string) {
  const inventory = await fetchKhataInventory();
  const needle = code.trim().toLowerCase();
  const item = inventory.find(
    (row) => row.id === code.trim() || row.barcode === code.trim() || row.name.toLowerCase() === needle,
  );
  if (!item) throw new ApiError("No shelf line matches that code.", 404);
  return item;
}
