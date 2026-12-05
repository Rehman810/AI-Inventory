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
  aliases?: string[];
  barcode?: string;
  popular?: boolean;
  accent?: string;
  reorderQty?: number;
};

export type HistorySource = "text" | "voice" | "bill" | "tap" | "day-end" | "barcode";

export type HistoryEntry = {
  id: string;
  createdAt: string;
  source: HistorySource;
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

export type BillKind = "MAAL_AAYA" | "MAAL_BIKA";

export type BillWarningCode =
  | "WRONG_TYPE"
  | "DUPLICATE"
  | "UNKNOWN_ITEM"
  | "NEGATIVE_STOCK";

export type BillWarning = {
  code: BillWarningCode;
  message: string;
  lineId?: string;
};

export type BillLine = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  supplier?: string;
  matchedId?: string;
  before: number;
  after: number;
  unknown: boolean;
};

export type BillDraft = {
  id: string;
  kind: BillKind;
  fileName: string;
  fingerprint: string;
  duplicate: boolean;
  guessedKind?: BillKind;
  supplier?: string;
  lines: BillLine[];
  warnings: BillWarning[];
};

export type DayEndStatus = "ok" | "low" | "empty";

export type DayEndMark = {
  itemId: string;
  status: DayEndStatus;
  updatedAt: string;
};

export type ShelfPhotoResult = {
  summary: string;
  suspects: Array<{ itemId: string; name: string; note: string }>;
};

export type ShopAlert = {
  id: string;
  tone: "low" | "watch" | "info";
  title: string;
  detail: string;
  itemId?: string;
};

export type ReorderIdea = {
  itemId: string;
  name: string;
  onHand: number;
  suggestQty: number;
  supplier?: string;
};

export type AlertsPayload = {
  alerts: ShopAlert[];
  reorders: ReorderIdea[];
  eveningReminder: boolean;
  reminderText: string;
};

export type ApiErrorBody = {
  error: string;
  code?: string;
  details?: Record<string, string>;
};
