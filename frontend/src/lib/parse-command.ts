import type { ParsedAction } from "./types";

function titleCase(value: string) {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function stripQueryNoise(value: string) {
  return value
    .replace(
      /\b(how many|kitn[iey]+|stock of|do we have|do you have|have you got|in inventory|bachi hain|bache hain|bachay hain|hai\??|hain\??|bottles?|pcs|available)\b/gi,
      " ",
    )
    .replace(/\bki\b/gi, " ")
    .replace(/[?؟]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Lightweight client/mock parser. Real NLU belongs on the backend.
 */
export function parseInventoryCommand(text: string): ParsedAction {
  const raw = text.trim();
  if (!raw) {
    return { type: "UNKNOWN", confidence: 0, raw };
  }

  const sold = raw.match(
    /^(?:sold|sell|sale|remove|minus|nikalo|bech(?:a|e|i)?|maal bika|bika)\s+(\d+)\s+(.+)$/i,
  );
  if (sold) {
    return {
      type: "STOCK_OUT",
      quantity: Number(sold[1]),
      item: titleCase(sold[2]),
      confidence: 0.86,
      raw,
    };
  }

  const inbound = raw.match(
    /^(?:add|plus|in|stock|maal aaya|aaya)?\s*(\d+)\s+(.+?)\s+(?:from|frm|by|via|se)\s+(.+)$/i,
  );
  if (inbound) {
    return {
      type: "STOCK_IN",
      quantity: Number(inbound[1]),
      item: titleCase(inbound[2]),
      supplier: titleCase(inbound[3]),
      confidence: 0.92,
      raw,
    };
  }

  const add = raw.match(/^(?:add|plus|stock|maal aaya)\s+(\d+)\s+(.+)$/i);
  if (add) {
    return {
      type: "STOCK_IN",
      quantity: Number(add[1]),
      item: titleCase(add[2]),
      confidence: 0.8,
      raw,
    };
  }

  const urduQtyOut = raw.match(/^(\d+)\s+(.+?)\s+(?:bech(?:e|i|a)?|bika|nikalo)$/i);
  if (urduQtyOut) {
    return {
      type: "STOCK_OUT",
      quantity: Number(urduQtyOut[1]),
      item: titleCase(urduQtyOut[2]),
      confidence: 0.84,
      raw,
    };
  }

  const qtyFirst = raw.match(/^(\d+)\s+(.+)$/i);
  if (qtyFirst) {
    return {
      type: "STOCK_IN",
      quantity: Number(qtyFirst[1]),
      item: titleCase(qtyFirst[2]),
      confidence: 0.74,
      raw,
    };
  }

  const urduAsk = raw.match(
    /(.+?)\s+ki\s+kitn[iey]+\b|\bkitn[iey]+\s+(.+?)(?:\s+bachi|\s+bache|\s+hai)?/i,
  );
  if (
    urduAsk ||
    /(how many|kitne|kitni|stock of|do we have|do you have|have you|inventory|bachi hain|available)/i.test(raw)
  ) {
    const fromUrdu = (urduAsk?.[1] || urduAsk?.[2] || "").trim();
    const item = titleCase(stripQueryNoise(fromUrdu || raw));
    return {
      type: "QUERY",
      item: item || undefined,
      confidence: 0.82,
      raw,
    };
  }

  return { type: "UNKNOWN", confidence: 0.2, raw };
}

export function describeAction(action: ParsedAction): string {
  if (action.type === "STOCK_IN" && action.item && action.quantity) {
    const via = action.supplier ? ` from ${action.supplier}` : "";
    return `Added ${action.quantity} × ${action.item}${via} to stock.`;
  }
  if (action.type === "STOCK_OUT" && action.item && action.quantity) {
    return `Removed ${action.quantity} × ${action.item} from stock.`;
  }
  if (action.type === "QUERY") {
    return action.item ? `Looked up stock for ${action.item}.` : "Opened current stock.";
  }
  return "I heard that, but I am not sure what to change in inventory yet.";
}

export function findItem<T extends { id: string; name: string; aliases?: string[] }>(
  inventory: T[],
  name: string,
): T | undefined {
  const key = name.trim().toLowerCase();
  if (!key) return undefined;
  const namesOf = (row: { name: string; aliases?: string[] }) =>
    [row.name, ...(row.aliases ?? [])].map((value) => value.toLowerCase());
  const exact = inventory.find((row) => namesOf(row).includes(key));
  if (exact) return exact;
  return inventory.find((row) => namesOf(row).some((value) => value.includes(key) || key.includes(value)));
}
