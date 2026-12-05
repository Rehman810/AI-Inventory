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
  ChatMessage,
  ChatTurnResponse,
  HistoryEntry,
  InventoryItem,
  User,
} from "@/lib/types";

type ShopContextValue = {
  user: User | null;
  loading: boolean;
  messages: ChatMessage[];
  inventory: InventoryItem[];
  history: HistoryEntry[];
  sending: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  sendText: (text: string) => Promise<void>;
  sendVoice: (audio: Blob | null, mimeType: string, transcript?: string) => Promise<void>;
  clearChat: () => Promise<void>;
};

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [me, msgs, stock, log] = await Promise.all([
      api.me(),
      api.messages(),
      api.inventory(),
      api.history(),
    ]);
    setUser(me.user);
    setMessages(msgs.messages);
    setInventory(stock.inventory);
    setHistory(log.history);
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
      } catch (err) {
        setMessages((current) => current.filter((row) => row.id !== optimistic.id));
        setError(err instanceof Error ? err.message : "Could not send voice.");
      } finally {
        setSending(false);
      }
    },
    [],
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      messages,
      inventory,
      history,
      sending,
      error,
      refresh,
      sendText,
      sendVoice,
      clearChat,
    }),
    [user, loading, messages, inventory, history, sending, error, refresh, sendText, sendVoice, clearChat],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop must be used inside ShopProvider");
  return ctx;
}
