import { findItem, parseInventoryCommand } from "../parse-command";
import type {
  AlertsPayload,
  BillDraft,
  BillKind,
  BillLine,
  BillWarning,
  ShopAlert,
  ChatMessage,
  ChatTurnResponse,
  DayEndMark,
  DayEndStatus,
  HistoryEntry,
  InventoryItem,
  ParsedAction,
  ShelfPhotoResult,
} from "../types";
import { getStore, id, mockHistory, upsertStock } from "./mock";

function fingerprintOf(name: string, size: number, kind: BillKind) {
  return `${kind}:${name.toLowerCase()}:${size}`;
}

function lineAfter(before: number, qty: number, kind: BillKind) {
  return kind === "MAAL_AAYA" ? before + qty : before - qty;
}

function rebuildLine(
  inventory: InventoryItem[],
  kind: BillKind,
  line: Omit<BillLine, "matchedId" | "before" | "after" | "unknown"> & Partial<BillLine>,
): BillLine {
  const match = findItem(inventory, line.name);
  const before = match?.quantity ?? 0;
  const qty = Math.max(0, Number(line.quantity) || 0);
  return {
    id: line.id,
    name: line.name,
    quantity: qty,
    unit: line.unit || match?.unit || "pcs",
    supplier: line.supplier,
    matchedId: match?.id,
    before,
    after: lineAfter(before, qty, kind),
    unknown: !match,
  };
}

function warningsFor(kind: BillKind, draft: Pick<BillDraft, "duplicate" | "guessedKind" | "lines">): BillWarning[] {
  const warnings: BillWarning[] = [];
  if (draft.duplicate) {
    warnings.push({ code: "DUPLICATE", message: "This bill looks like one already uploaded." });
  }
  if (draft.guessedKind && draft.guessedKind !== kind) {
    warnings.push({
      code: "WRONG_TYPE",
      message:
        kind === "MAAL_AAYA"
          ? "This scan looks more like a customer bill (Maal Bika)."
          : "This scan looks more like a supplier bill (Maal Aaya).",
    });
  }
  for (const line of draft.lines) {
    if (line.unknown) {
      warnings.push({
        code: "UNKNOWN_ITEM",
        message: `“${line.name}” is not on the shelf yet.`,
        lineId: line.id,
      });
    }
    if (kind === "MAAL_BIKA" && line.after < 0) {
      warnings.push({
        code: "NEGATIVE_STOCK",
        message: `${line.name} would go to ${line.after} (now ${line.before}).`,
        lineId: line.id,
      });
    }
  }
  return warnings;
}

export function mockExtractBill(input: {
  kind: BillKind;
  fileName: string;
  size: number;
}): BillDraft {
  const store = getStore();
  const fingerprint = fingerprintOf(input.fileName, input.size, input.kind);
  const duplicate = store.billFingerprints.includes(fingerprint);
  const looksRetail = /sale|pos|customer|retail|bika/i.test(input.fileName);
  const looksPurchase = /purchase|supplier|grn|aaya|invoice/i.test(input.fileName);
  const guessedKind: BillKind | undefined = looksRetail
    ? "MAAL_BIKA"
    : looksPurchase
      ? "MAAL_AAYA"
      : undefined;

  const templates =
    input.kind === "MAAL_AAYA"
      ? [
          { name: "Pepsi Bottles", quantity: 12, unit: "pcs", supplier: "John Matabl" },
          { name: "Aquafina Bottles", quantity: 24, unit: "pcs", supplier: "Nestle Route" },
          { name: "Red Bull", quantity: 6, unit: "pcs", supplier: "John Matabl" },
        ]
      : [
          { name: "Pepsi Bottles", quantity: 4, unit: "pcs" },
          { name: "Cooking Oil 5L", quantity: 1, unit: "cans" },
          { name: "Aquafina Bottles", quantity: 6, unit: "pcs" },
        ];

  const lines = templates.map((row) =>
    rebuildLine(store.inventory, input.kind, { id: id("line"), ...row }),
  );
  const supplier = input.kind === "MAAL_AAYA" ? "John Matabl" : undefined;
  const draft: BillDraft = {
    id: id("bill"),
    kind: input.kind,
    fileName: input.fileName,
    fingerprint,
    duplicate,
    guessedKind,
    supplier,
    lines,
    warnings: [],
  };
  draft.warnings = warningsFor(input.kind, draft);
  return draft;
}

export function mockPreviewBill(draft: BillDraft): BillDraft {
  const store = getStore();
  const lines = draft.lines.map((line) => rebuildLine(store.inventory, draft.kind, line));
  const next = { ...draft, lines };
  next.warnings = warningsFor(draft.kind, next);
  return next;
}

export function mockConfirmBill(draft: BillDraft) {
  const store = getStore();
  const preview = mockPreviewBill(draft);
  const now = new Date().toISOString();
  const kindIn = preview.kind === "MAAL_AAYA";

  for (const line of preview.lines) {
    if (!line.quantity) continue;
    const delta = kindIn ? line.quantity : -line.quantity;
    upsertStock(line.name, delta, line.supplier || preview.supplier);
  }
  if (!store.billFingerprints.includes(preview.fingerprint)) {
    store.billFingerprints.push(preview.fingerprint);
  }

  const summary = preview.lines
    .filter((line) => line.quantity)
    .map((line) => `${line.quantity} ${line.name}`)
    .join(", ");
  const action: ParsedAction = {
    type: kindIn ? "STOCK_IN" : "STOCK_OUT",
    confidence: 0.9,
    raw: summary,
    supplier: preview.supplier,
  };
  const history: HistoryEntry = {
    id: id("his"),
    createdAt: now,
    source: "bill",
    transcript: `${kindIn ? "Maal Aaya" : "Maal Bika"}: ${preview.fileName}`,
    action,
    result: `${kindIn ? "Added" : "Deducted"} from bill — ${summary}.`,
  };
  store.history.unshift(history);
  return {
    inventory: store.inventory,
    history: mockHistory(),
    bill: preview,
  };
}

export function mockAdjustStock(itemId: string, delta: number) {
  const store = getStore();
  const item = store.inventory.find((row) => row.id === itemId);
  if (!item) {
    throw Object.assign(new Error("Item not on the shelf."), { status: 404 });
  }
  const now = new Date().toISOString();
  item.quantity = Math.max(0, item.quantity + delta);
  item.updatedAt = now;
  const action: ParsedAction = {
    type: delta >= 0 ? "STOCK_IN" : "STOCK_OUT",
    quantity: Math.abs(delta),
    item: item.name,
    confidence: 1,
    raw: `${delta >= 0 ? "+" : ""}${delta} ${item.name}`,
  };
  store.history.unshift({
    id: id("his"),
    createdAt: now,
    source: "tap",
    transcript: `${delta >= 0 ? "+" : "−"}${Math.abs(delta)} ${item.name}`,
    action,
    result: `${item.name} is now ${item.quantity} ${item.unit}.`,
  });
  return { item, inventory: store.inventory, history: mockHistory() };
}

export function mockDayEnd() {
  return getStore().dayEnd;
}

export function mockSetDayEnd(itemId: string, status: DayEndStatus): DayEndMark[] {
  const store = getStore();
  const now = new Date().toISOString();
  const existing = store.dayEnd.find((row) => row.itemId === itemId);
  if (existing) {
    existing.status = status;
    existing.updatedAt = now;
  } else {
    store.dayEnd.push({ itemId, status, updatedAt: now });
  }
  const item = store.inventory.find((row) => row.id === itemId);
  store.history.unshift({
    id: id("his"),
    createdAt: now,
    source: "day-end",
    transcript: `${item?.name ?? itemId}: ${status}`,
    action: { type: "QUERY", item: item?.name, confidence: 1, raw: status },
    result:
      status === "empty"
        ? `${item?.name} marked finished.`
        : status === "low"
          ? `${item?.name} marked low.`
          : `${item?.name} looks fine.`,
  });
  return store.dayEnd;
}

export function mockShelfPhoto(fileName: string): ShelfPhotoResult {
  const store = getStore();
  const thin = [...store.inventory].sort((a, b) => a.quantity - b.quantity).slice(0, 2);
  return {
    summary: `Shelf photo “${fileName}” is a low-stock check only — not an exact count. Gaps look like ${thin.map((row) => row.name).join(" and ")}.`,
    suspects: thin.map((row) => ({
      itemId: row.id,
      name: row.name,
      note: row.quantity <= 5 ? "Looks finished or nearly empty" : "Looks thinner than usual",
    })),
  };
}

export function mockAlerts(): AlertsPayload {
  const store = getStore();
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Karachi" }).format(
      new Date(),
    ),
  );
  const eveningReminder = hour >= 17;
  const alerts: ShopAlert[] = store.inventory.flatMap((item) => {
    if (item.quantity <= 5) {
      return [
        {
          id: `low_${item.id}`,
          tone: "low" as const,
          title: `${item.name} is low`,
          detail: `${item.quantity} ${item.unit} left. Reorder from ${item.supplier ?? "your supplier"}.`,
          itemId: item.id,
        },
      ];
    }
    if (item.quantity <= 12) {
      return [
        {
          id: `watch_${item.id}`,
          tone: "watch" as const,
          title: `Watch ${item.name}`,
          detail: `${item.quantity} ${item.unit} on hand.`,
          itemId: item.id,
        },
      ];
    }
    return [] as ShopAlert[];
  });
  const reorders = store.inventory
    .filter((item) => item.quantity <= 12)
    .map((item) => ({
      itemId: item.id,
      name: item.name,
      onHand: item.quantity,
      suggestQty: item.reorderQty ?? 12,
      supplier: item.supplier,
    }));
  return {
    alerts,
    reorders,
    eveningReminder,
    reminderText: eveningReminder
      ? "Evening reminder: mark low/finished items or snap a shelf photo before you lock up."
      : "After 5pm this card becomes an evening reminder to close the day.",
  };
}

export function mockCustomerAsk(text: string): ChatTurnResponse {
  const store = getStore();
  const parsed = parseInventoryCommand(text);
  const now = new Date().toISOString();
  const userMessage: ChatMessage = {
    id: id("cmsg"),
    role: "user",
    content: text,
    createdAt: now,
    source: "text",
  };

  let reply =
    "I can only say if something is available. Ask like “Aquafina ki kitni bottles bachi hain?”";
  if (parsed.type === "STOCK_IN" || parsed.type === "STOCK_OUT") {
    reply = "I cannot change stock from this chat. Ask if an item is available.";
  } else if (parsed.item) {
    const match = findItem(store.inventory, parsed.item);
    if (!match) reply = `Sorry, we do not carry ${parsed.item} right now.`;
    else if (match.quantity <= 0) reply = `${match.name} is finished today.`;
    else if (match.quantity <= 5) reply = `${match.name} is available, but running low.`;
    else reply = `Yes — ${match.name} is available.`;
  }

  const assistantMessage: ChatMessage = {
    id: id("cmsg"),
    role: "assistant",
    content: reply,
    createdAt: new Date().toISOString(),
  };
  store.customerMessages.push(userMessage, assistantMessage);
  return {
    userMessage,
    assistantMessage,
    parsedAction: parsed,
    inventory: [],
    history: [],
  };
}

export function mockCustomerMessages() {
  return getStore().customerMessages;
}

export function mockLookupBarcode(code: string) {
  const store = getStore();
  const item = store.inventory.find((row) => row.barcode === code.trim());
  if (!item) {
    throw Object.assign(new Error("No item for that barcode."), { status: 404 });
  }
  return { item };
}
