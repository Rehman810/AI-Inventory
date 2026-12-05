import type { HistoryEntry, InventoryItem } from "./types";

export type StockHealth = "healthy" | "watch" | "low";

export type ShopSummary = {
  skuCount: number;
  unitCount: number;
  lowCount: number;
  watchCount: number;
  health: StockHealth;
  healthLabel: string;
  healthDetail: string;
  inToday: number;
  outToday: number;
  movesToday: number;
  voiceToday: number;
  textToday: number;
  unitsInToday: number;
  unitsOutToday: number;
  mix: Array<{
    id: string;
    name: string;
    quantity: number;
    unit: string;
    supplier?: string;
    share: number;
    tone: StockHealth;
  }>;
  recent: HistoryEntry[];
};

const LOW = 5;
const WATCH = 12;

function dayKey(iso: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export function stockTone(qty: number): StockHealth {
  if (qty <= LOW) return "low";
  if (qty <= WATCH) return "watch";
  return "healthy";
}

export function summarizeShop(inventory: InventoryItem[], history: HistoryEntry[]): ShopSummary {
  const today = dayKey(new Date().toISOString());
  const todayLog = history.filter((entry) => dayKey(entry.createdAt) === today);
  const inToday = todayLog.filter((entry) => entry.action.type === "STOCK_IN");
  const outToday = todayLog.filter((entry) => entry.action.type === "STOCK_OUT");
  const unitCount = inventory.reduce((sum, item) => sum + item.quantity, 0);
  const peak = Math.max(...inventory.map((item) => item.quantity), 1);
  const lowCount = inventory.filter((item) => item.quantity <= LOW).length;
  const watchCount = inventory.filter((item) => item.quantity > LOW && item.quantity <= WATCH).length;
  const health: StockHealth = lowCount > 0 ? "low" : watchCount > 0 ? "watch" : "healthy";
  const healthLabel =
    health === "low" ? "Restock needed" : health === "watch" ? "Keep an eye" : "Shelf is steady";
  const healthDetail =
    health === "low"
      ? `${lowCount} line${lowCount === 1 ? "" : "s"} at or under ${LOW} units.`
      : health === "watch"
        ? `${watchCount} line${watchCount === 1 ? "" : "s"} running thin.`
        : "No line is under the restock mark.";

  return {
    skuCount: inventory.length,
    unitCount,
    lowCount,
    watchCount,
    health,
    healthLabel,
    healthDetail,
    inToday: inToday.length,
    outToday: outToday.length,
    movesToday: todayLog.length,
    voiceToday: todayLog.filter((entry) => entry.source === "voice").length,
    textToday: todayLog.filter((entry) => entry.source === "text").length,
    unitsInToday: inToday.reduce((sum, entry) => sum + (entry.action.quantity ?? 0), 0),
    unitsOutToday: outToday.reduce((sum, entry) => sum + (entry.action.quantity ?? 0), 0),
    mix: [...inventory]
      .sort((a, b) => b.quantity - a.quantity)
      .map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        supplier: item.supplier,
        share: Math.round((item.quantity / peak) * 100),
        tone: stockTone(item.quantity),
      })),
    recent: [...history]
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .slice(0, 6),
  };
}
