export type User = {
  id: string;
  name: string;
  email: string;
  shopName: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
};

export type AuthPayload = {
  user: User;
  tokens: AuthTokens;
};

export type InventoryActionType =
  | "STOCK_IN"
  | "STOCK_OUT"
  | "QUERY"
  | "UNKNOWN";

export type ParsedAction = {
  type: InventoryActionType;
  quantity?: number;
  item?: string;
  supplier?: string;
  unit?: string;
  confidence: number;
  raw: string;
};

export type InventoryItem = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  supplier?: string;
  updatedAt: string;
};

export type HistoryEntry = {
  id: string;
  createdAt: string;
  source: "text" | "voice";
  transcript: string;
  action: ParsedAction;
  result: string;
};

export type ChatRole = "user" | "assistant" | "system";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  source?: "text" | "voice";
  transcript?: string;
  action?: ParsedAction;
  historyId?: string;
};

export type ChatTurnResponse = {
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
  parsedAction: ParsedAction;
  inventory: InventoryItem[];
  history: HistoryEntry[];
};

export type ApiErrorBody = {
  error: string;
  code?: string;
  details?: Record<string, string>;
};
