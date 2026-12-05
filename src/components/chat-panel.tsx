"use client";

import { ArrowUp } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { formatTime } from "@/lib/format";
import { useShop } from "./shop-provider";
import { VoiceButton } from "./voice-button";

export function ChatPanel() {
  const { messages, sendText, sendVoice, sending, error } = useShop();
  const [draft, setDraft] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setDraft("");
    await sendText(text);
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto flex max-w-2xl flex-col gap-4">
          {messages.map((message) => {
            const mine = message.role === "user";
            return (
              <article
                key={message.id}
                className={`max-w-[min(100%,36rem)] min-w-0 break-words ${
                  mine ? "self-end" : "self-start"
                }`}
              >
                <div
                  className={`rounded-sm px-3.5 py-2.5 text-[15px] leading-6 shadow-[var(--shadow-sm)] ${
                    mine
                      ? "bg-[var(--color-ink)] text-white"
                      : "border border-[var(--color-border)] bg-[var(--color-card)]"
                  }`}
                >
                  {message.source === "voice" ? (
                    <p className={`mb-1 text-[11px] uppercase tracking-[0.16em] ${mine ? "text-orange-200" : "text-[var(--color-accent)]"}`}>
                      Voice
                    </p>
                  ) : null}
                  <p className="whitespace-pre-wrap">{message.content}</p>
                </div>
                <p className={`mt-1 text-[11px] text-slate-500 ${mine ? "text-right" : ""}`}>
                  {formatTime(message.createdAt)}
                </p>
              </article>
            );
          })}
        </div>
      </div>

      <form
        onSubmit={onSubmit}
        className="border-t border-[var(--color-border)] bg-[var(--color-card)]/90 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-6"
      >
        <div className="mx-auto flex max-w-2xl items-end gap-2">
          <label className="sr-only" htmlFor="composer">
            Inventory message
          </label>
          <textarea
            id="composer"
            rows={1}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="5 pepsi bottles from john matabl"
            className="max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-sm border border-[var(--color-border)] bg-white px-3 py-3 text-[15px] outline-none focus:border-[var(--color-primary)]"
          />
          <VoiceButton disabled={sending} onCapture={sendVoice} />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Send message"
            className="grid h-12 w-12 place-items-center rounded-sm bg-[var(--color-accent)] text-[var(--color-on-accent)] transition-transform duration-150 hover:brightness-95 active:translate-y-px disabled:opacity-50"
          >
            <ArrowUp size={18} />
          </button>
        </div>
        {error ? (
          <p className="mx-auto mt-2 max-w-2xl text-[13px] text-[var(--color-destructive)]" role="alert">
            {error}
          </p>
        ) : (
          <p className="mx-auto mt-2 max-w-2xl text-[12px] text-slate-500">
            Tap the mic, speak the line, tap again to send. Enter sends text.
          </p>
        )}
      </form>
    </section>
  );
}
