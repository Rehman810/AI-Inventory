"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api } from "@/lib/api/client";
import type {
  AlertsPayload,
  BillDraft,
  BillKind,
  ChatMessage,
  ChatTurnResponse,
  DayEndMark,
  DayEndStatus,
  HistoryEntry,
  InventoryItem,
  ShelfPhotoResult,
  User,
} from "@/lib/types";

type ShopContextValue = {
  user: User | null;
  loading: boolean;
  messages: ChatMessage[];
  customerMessages: ChatMessage[];
  inventory: InventoryItem[];
  history: HistoryEntry[];
  alerts: AlertsPayload | null;
  dayEndMarks: DayEndMark[];
  sending: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  sendText: (text: string) => Promise<void>;
  sendVoice: (audio: Blob | null, mimeType: string, transcript?: string) => Promise<void>;
  clearChat: () => Promise<void>;
  adjustItem: (itemId: string, delta: number) => Promise<void>;
  extractBill: (kind: BillKind, fileName: string, size: number) => Promise<BillDraft>;
  previewBill: (draft: BillDraft) => Promise<BillDraft>;
  confirmBill: (draft: BillDraft) => Promise<void>;
  markDayEnd: (itemId: string, status: DayEndStatus) => Promise<void>;
  checkShelf: (fileName: string) => Promise<ShelfPhotoResult>;
  askCustomer: (text: string) => Promise<void>;
  scanBarcode: (code: string) => Promise<InventoryItem>;
};

const emptyAlerts: AlertsPayload = {
  alerts: [],
  reorders: [],
  eveningReminder: false,
  reminderText: "",
};

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [customerMessages, setCustomerMessages] = useState<ChatMessage[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [alerts, setAlerts] = useState<AlertsPayload | null>(null);
  const [dayEndMarks, setDayEndMarks] = useState<DayEndMark[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [me, msgs, stock, log, alertPack, day, customer] = await Promise.all([
      api.me(),
      api.messages(),
      api.inventory(),
      api.history(),
      api.alerts(),
      api.dayEnd(),
      api.customerMessages(),
    ]);
    setUser(me.user);
    setMessages(msgs.messages);
    setInventory(stock.inventory);
    setHistory(log.history);
    setAlerts(alertPack);
    setDayEndMarks(day.marks);
    setCustomerMessages(customer.messages);
  }, []);

  useEffect(() => {
    refresh()
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [refresh]);

  const applyTurn = (turn: ChatTurnResponse) => {
    setMessages((current) => {
      const withoutTemp = current.filter((row) => !row.id.startsWith("temp_"));
      const merged = [...withoutTemp];
      for (const msg of [turn.userMessage, turn.assistantMessage]) {
        if (!merged.some((row) => row.id === msg.id)) merged.push(msg);
      }
      return merged;
    });
    setInventory(turn.inventory);
    setHistory(turn.history);
  };

  const sendText = useCallback(async (text: string) => {
    setSending(true);
    setError(null);
    const optimistic: ChatMessage = {
      id: `temp_${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
      source: "text",
    };
    setMessages((current) => [...current, optimistic]);
    try {
      const turn = await api.sendText(text);
      applyTurn(turn);
      const pack = await api.alerts();
      setAlerts(pack);
    } catch (err) {
      setMessages((current) => current.filter((row) => row.id !== optimistic.id));
      setError(err instanceof Error ? err.message : "Could not send.");
    } finally {
      setSending(false);
    }
  }, []);

  const clearChat = useCallback(async () => {
    setError(null);
    await api.clearMessages();
    setMessages([]);
  }, []);

  const sendVoice = useCallback(
    async (audio: Blob | null, mimeType: string, transcript?: string) => {
      setSending(true);
      setError(null);
      const optimistic: ChatMessage = {
        id: `temp_voice_${Date.now()}`,
        role: "user",
        content: transcript || "Voice note",
        createdAt: new Date().toISOString(),
        source: "voice",
        transcript,
      };
      setMessages((current) => [...current, optimistic]);
      try {
        const turn = await api.sendVoice(audio, mimeType, transcript);
        applyTurn(turn);
        const pack = await api.alerts();
        setAlerts(pack);
      } catch (err) {
        setMessages((current) => current.filter((row) => row.id !== optimistic.id));
        setError(err instanceof Error ? err.message : "Could not send voice.");
      } finally {
        setSending(false);
      }
    },
    [],
  );

  const adjustItem = useCallback(async (itemId: string, delta: number) => {
    setError(null);
    const result = await api.adjustStock(itemId, delta);
    setInventory(result.inventory);
    setHistory(result.history);
    setAlerts(await api.alerts());
  }, []);

  const extractBill = useCallback(async (kind: BillKind, fileName: string, size: number) => {
    setError(null);
    return api.extractBill(kind, fileName, size);
  }, []);

  const previewBill = useCallback(async (draft: BillDraft) => {
    setError(null);
    return api.previewBill(draft);
  }, []);

  const confirmBill = useCallback(async (draft: BillDraft) => {
    setError(null);
    const result = await api.confirmBill(draft);
    setInventory(result.inventory);
    setHistory(result.history);
    setAlerts(await api.alerts());
  }, []);

  const markDayEnd = useCallback(async (itemId: string, status: DayEndStatus) => {
    setError(null);
    const result = await api.setDayEnd(itemId, status);
    setDayEndMarks(result.marks);
    const log = await api.history();
    setHistory(log.history);
  }, []);

  const checkShelf = useCallback(async (fileName: string) => {
    setError(null);
    return api.shelfPhoto(fileName);
  }, []);

  const askCustomer = useCallback(async (text: string) => {
    setSending(true);
    setError(null);
    const optimistic: ChatMessage = {
      id: `temp_ask_${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
      source: "text",
    };
    setCustomerMessages((current) => [...current, optimistic]);
    try {
      const turn = await api.customerAsk(text);
      setCustomerMessages((current) => {
        const withoutTemp = current.filter((row) => row.id !== optimistic.id);
        return [...withoutTemp, turn.userMessage, turn.assistantMessage];
      });
    } catch (err) {
      setCustomerMessages((current) => current.filter((row) => row.id !== optimistic.id));
      setError(err instanceof Error ? err.message : "Could not ask.");
    } finally {
      setSending(false);
    }
  }, []);

  const scanBarcode = useCallback(async (code: string) => {
    setError(null);
    const result = await api.lookupBarcode(code);
    return result.item;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      messages,
      customerMessages,
      inventory,
      history,
      alerts: alerts ?? emptyAlerts,
      dayEndMarks,
      sending,
      error,
      refresh,
      sendText,
      sendVoice,
      clearChat,
      adjustItem,
      extractBill,
      previewBill,
      confirmBill,
      markDayEnd,
      checkShelf,
      askCustomer,
      scanBarcode,
    }),
    [
      user,
      loading,
      messages,
      customerMessages,
      inventory,
      history,
      alerts,
      dayEndMarks,
      sending,
      error,
      refresh,
      sendText,
      sendVoice,
      clearChat,
      adjustItem,
      extractBill,
      previewBill,
      confirmBill,
      markDayEnd,
      checkShelf,
      askCustomer,
      scanBarcode,
    ],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop must be used inside ShopProvider");
  return ctx;
}
