import type { ParsedAction } from "./types";

function titleCase(value: string) {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Lightweight client/mock parser. The real backend should replace this
 * with STT + NLU. Kept here so the UI can demo "5 pepsi bottles from john".
 */
export function parseInventoryCommand(text: string): ParsedAction {
  const raw = text.trim();
  if (!raw) {
    return { type: "UNKNOWN", confidence: 0, raw };
  }

  const sold = raw.match(
    /^(?:sold|sell|sale|remove|minus|nikalo|bech(?:a|e|i)?)\s+(\d+)\s+(.+)$/i,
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
    /^(?:add|plus|in|stock)?\s*(\d+)\s+(.+?)\s+(?:from|frm|by|via)\s+(.+)$/i,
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

  const add = raw.match(/^(?:add|plus|stock)\s+(\d+)\s+(.+)$/i);
  if (add) {
    return {
      type: "STOCK_IN",
      quantity: Number(add[1]),
      item: titleCase(add[2]),
      confidence: 0.8,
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

  if (/(how many|kitne|stock of|do we have|inventory)/i.test(raw)) {
    const item = titleCase(
      raw.replace(
        /how many|kitne|stock of|do we have|in inventory|\?/gi,
        "",
      ),
    );
    return {
      type: "QUERY",
      item: item || undefined,
      confidence: 0.7,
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
    return action.item
      ? `Looked up stock for ${action.item}.`
      : "Opened current stock.";
  }
  return "I heard that, but I am not sure what to change in inventory yet.";
}
