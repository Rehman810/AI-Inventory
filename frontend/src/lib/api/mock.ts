import { BRAND_NAME } from "@/lib/brand";
import { describeAction, findItem, parseInventoryCommand } from "../parse-command";
import type {
  AuthPayload,
  ChatMessage,
  ChatTurnResponse,
  DayEndMark,
  HistoryEntry,
  InventoryItem,
  User,
} from "../types";

type Store = {
  users: Array<User & { password: string }>;
  sessions: Map<string, string>;
  inventory: InventoryItem[];
  history: HistoryEntry[];
  messages: ChatMessage[];
  customerMessages: ChatMessage[];
  billFingerprints: string[];
  dayEnd: DayEndMark[];
};

const globalStore = globalThis as typeof globalThis & { __ledgerStoreV7?: Store };

function seedInventory(): InventoryItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: "inv_pepsi",
      name: "Pepsi Bottles",
      quantity: 24,
      unit: "pcs",
      supplier: "John Matabl",
      updatedAt: now,
      aliases: ["pepsi", "pepsi bottle"],
      barcode: "6281001763204",
      popular: true,
      accent: "#16325a",
      reorderQty: 24,
    },
    {
      id: "inv_aqua",
      name: "Aquafina Bottles",
      quantity: 18,
      unit: "pcs",
      supplier: "Nestle Route",
      updatedAt: now,
      aliases: ["aquafina", "aqua", "water"],
      barcode: "90410268",
      popular: true,
      accent: "#2563eb",
      reorderQty: 24,
    },
    {
      id: "inv_atta",
      name: "Atta 10kg",
      quantity: 8,
      unit: "bags",
      supplier: "City Mills",
      updatedAt: now,
      aliases: ["atta", "flour"],
      barcode: "8901030865420",
      popular: true,
      accent: "#c4a35a",
      reorderQty: 10,
    },
    {
      id: "inv_oil",
      name: "Cooking Oil 5L",
      quantity: 11,
      unit: "cans",
      supplier: "Rafiq Traders",
      updatedAt: now,
      aliases: ["oil", "cooking oil"],
      barcode: "6281007021458",
      popular: true,
      accent: "#ea580c",
      reorderQty: 8,
    },
    {
      id: "inv_redbull",
      name: "Red Bull",
      quantity: 4,
      unit: "pcs",
      supplier: "John Matabl",
      updatedAt: now,
      aliases: ["red bull", "redbull"],
      barcode: "90162602",
      popular: true,
      accent: "#16325a",
      reorderQty: 12,
    },
  ];
}

export function getStore(): Store {
  if (!globalStore.__ledgerStoreV7) {
    globalStore.__ledgerStoreV7 = {
      users: [
        {
          id: "usr_demo",
          name: "Ayesha",
          email: "ayesha@shop.test",
          shopName: BRAND_NAME,
          password: "ledger123",
        },
      ],
      sessions: new Map(),
      inventory: seedInventory(),
      history: [
        {
          id: "his_seed",
          createdAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
          source: "text",
          transcript: "8 atta 10kg from city mills",
          action: parseInventoryCommand("8 atta 10kg from city mills"),
          result: "Added 8 × Atta 10kg from City Mills to stock.",
        },
      ],
      messages: [],
      customerMessages: [],
      billFingerprints: [],
      dayEnd: [],
    };
  }
  return globalStore.__ledgerStoreV7;
}

export function id(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function publicUser(user: User & { password: string }): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    shopName: user.shopName,
  };
}

export function upsertStock(itemName: string, delta: number, supplier?: string) {
  const store = getStore();
  const existing = findItem(store.inventory, itemName);
  const now = new Date().toISOString();
  if (existing) {
    existing.quantity = Math.max(0, existing.quantity + delta);
    existing.updatedAt = now;
    if (supplier) existing.supplier = supplier;
    return existing;
  }
  const created: InventoryItem = {
    id: id("inv"),
    name: itemName,
    quantity: Math.max(0, delta),
    unit: "pcs",
    supplier,
    updatedAt: now,
  };
  store.inventory.unshift(created);
  return created;
}

export function mockRegister(input: {
  name: string;
  email: string;
  password: string;
  shopName: string;
}): AuthPayload {
  const store = getStore();
  if (store.users.some((user) => user.email === input.email.toLowerCase())) {
    throw Object.assign(new Error("An account with that email already exists."), {
      status: 409,
    });
  }
  const user = {
    id: id("usr"),
    name: input.name,
    email: input.email.toLowerCase(),
    shopName: input.shopName,
    password: input.password,
  };
  store.users.push(user);
  const token = id("tok");
  store.sessions.set(token, user.id);
  return {
    user: publicUser(user),
    tokens: { accessToken: token, refreshToken: id("ref"), expiresIn: 60 * 60 * 24 * 7 },
  };
}

export function mockLogin(input: { email: string; password: string }): AuthPayload {
  const store = getStore();
  const user = store.users.find(
    (row) => row.email === input.email.toLowerCase() && row.password === input.password,
  );
  if (!user) {
    throw Object.assign(new Error("Email or password is incorrect."), { status: 401 });
  }
  const token = id("tok");
  store.sessions.set(token, user.id);
  return {
    user: publicUser(user),
    tokens: { accessToken: token, refreshToken: id("ref"), expiresIn: 60 * 60 * 24 * 7 },
  };
}

export function mockMe(token?: string | null): User {
  const store = getStore();
  if (token) {
    const userId = store.sessions.get(token);
    const sessionUser = store.users.find((row) => row.id === userId);
    if (sessionUser) return publicUser(sessionUser);
  }
  return publicUser(store.users[0]);
}

export function mockLogout(token?: string | null) {
  if (token) getStore().sessions.delete(token);
}

export function mockInventory() {
  return getStore().inventory;
}

export function mockHistory() {
  return [...getStore().history].sort(
    (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
  );
}

export function mockMessages() {
  return getStore().messages;
}

export function mockClearMessages() {
  getStore().messages = [];
  return { ok: true as const };
}

/** Keep the agent's reply in this session without changing the local shelf. */
export function rememberAgentTurn(
  text: string,
  reply: string,
  source: "text" | "voice" = "text",
): ChatTurnResponse {
  const store = getStore();
  const now = new Date().toISOString();
  const parsed = {
    type: "QUERY" as const,
    raw: text,
    confidence: 1,
  };
  const history: HistoryEntry = {
    id: id("his"),
    createdAt: now,
    source,
    transcript: text,
    action: parsed,
    result: reply,
  };
  store.history.unshift(history);

  const userMessage: ChatMessage = {
    id: id("msg"),
    role: "user",
    content: text,
    createdAt: now,
    source,
    transcript: source === "voice" ? text : undefined,
    historyId: history.id,
  };
  const assistantMessage: ChatMessage = {
    id: id("msg"),
    role: "assistant",
    content: reply,
    createdAt: new Date().toISOString(),
    historyId: history.id,
  };
  store.messages.push(userMessage, assistantMessage);

  return {
    userMessage,
    assistantMessage,
    parsedAction: parsed,
    inventory: store.inventory,
    history: mockHistory(),
  };
}

export function mockChatTurn(
  text: string,
  source: "text" | "voice" = "text",
): ChatTurnResponse {
  const store = getStore();
  const parsed = parseInventoryCommand(text);
  const now = new Date().toISOString();

  if (parsed.type === "STOCK_IN" && parsed.item && parsed.quantity) {
    upsertStock(parsed.item, parsed.quantity, parsed.supplier);
  }
  if (parsed.type === "STOCK_OUT" && parsed.item && parsed.quantity) {
    upsertStock(parsed.item, -parsed.quantity);
  }

  const result = describeAction(parsed);
  const history: HistoryEntry = {
    id: id("his"),
    createdAt: now,
    source,
    transcript: text,
    action: parsed,
    result,
  };
  store.history.unshift(history);

  const userMessage: ChatMessage = {
    id: id("msg"),
    role: "user",
    content: text,
    createdAt: now,
    source,
    transcript: source === "voice" ? text : undefined,
    action: parsed,
    historyId: history.id,
  };

  const match = parsed.item ? findItem(store.inventory, parsed.item) : undefined;

  let assistantText = result;
  if (parsed.type === "QUERY") {
    assistantText = match
      ? /kitn|bachi|hai/i.test(text)
        ? `${match.name} ki ${match.quantity} ${match.unit} bachi hain.`
        : `${match.name}: ${match.quantity} ${match.unit} on the shelf.`
      : parsed.item
        ? `I do not have ${parsed.item} on the books yet.`
        : "Ask me about a specific item.";
  } else if (parsed.type === "UNKNOWN") {
    assistantText =
      "Try a shop line like “5 pepsi bottles from john matabl” or “sold 2 atta 10kg”.";
  } else if (match) {
    assistantText = `${result} Now ${match.quantity} ${match.unit} on hand.`;
  }

  const assistantMessage: ChatMessage = {
    id: id("msg"),
    role: "assistant",
    content: assistantText,
    createdAt: new Date().toISOString(),
    action: parsed,
    historyId: history.id,
  };

  store.messages.push(userMessage, assistantMessage);

  return {
    userMessage,
    assistantMessage,
    parsedAction: parsed,
    inventory: store.inventory,
    history: mockHistory(),
  };
}
