"use client";

import { ArrowUp, LoaderCircle } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { formatTime } from "@/lib/format";
import { useShop } from "./shop-provider";
import { VoiceButton, type VoiceButtonHandle } from "./voice-button";

const SUGGESTIONS = [
  "Aquafina ki kitni bottles bachi hain?",
  "Do you have Red Bull?",
  "Cooking oil available?",
];

export function AskPanel() {
  const { customerMessages, askCustomer, sending, error } = useShop();
  const [draft, setDraft] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const voiceRef = useRef<VoiceButtonHandle>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [customerMessages.length, sending]);

  async function submit(text: string) {
    voiceRef.current?.stopIfRecording();
    const line = text.trim();
    if (!line || sending) return;
    setDraft("");
    await askCustomer(line);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void submit(draft);
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col bg-[linear-gradient(180deg,#fffdf8_0%,#f4f1ea_100%)]">
      <header className="border-b border-[var(--color-border)] bg-white/80 px-4 py-4">
        <h2 className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Customer ask
        </h2>
        <p className="mt-1 font-display text-[18px] font-semibold text-[var(--color-ink)]">
          Availability only — no counts, no suppliers
        </p>
      </header>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
          {customerMessages.length === 0 ? (
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((line) => (
                <button key={line} type="button" className="chip" onClick={() => void submit(line)}>
                  {line}
                </button>
              ))}
            </div>
          ) : null}
          {customerMessages.map((message) => {
            const mine = message.role === "user";
            return (
              <article
                key={message.id}
                className={`w-fit max-w-[min(100%,34rem)] ${mine ? "self-end" : "self-start"}`}
              >
                <div
                  className={`rounded-[22px] px-4 py-3 text-[15px] leading-6 ${
                    mine
                      ? "rounded-br-md bg-[var(--color-ink)] text-white"
                      : "rounded-bl-md border border-[var(--color-border)] bg-white"
                  }`}
                >
                  {message.content}
                </div>
                <p className={`mt-1 px-1 text-[11px] text-slate-500 ${mine ? "text-right" : ""}`}>
                  {formatTime(message.createdAt)}
                </p>
              </article>
            );
          })}
          {sending ? <p className="text-[13px] text-slate-500">Checking the shelf…</p> : null}
        </div>
      </div>
      <form
        onSubmit={onSubmit}
        className="border-t border-[var(--color-border)] bg-white/80 px-4 py-3 pb-[max(0.9rem,env(safe-area-inset-bottom))]"
      >
        <div className="composer-bar mx-auto w-full max-w-2xl">
          <VoiceButton
            ref={voiceRef}
            disabled={sending}
            onTranscript={(text) => setDraft(text)}
            onCapture={(_audio, _mime, transcript) => {
              const spoken = (transcript || draft).trim();
              if (spoken) setDraft(spoken);
            }}
          />
          <label className="sr-only" htmlFor="ask-line">
            Ask if an item is available
          </label>
          <input
            id="ask-line"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Is Aquafina available?"
            className="min-h-11 min-w-0 flex-1 bg-transparent px-1 text-[15px] outline-none"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Send question"
            className="grid h-11 w-11 place-items-center rounded-full bg-[var(--color-accent)] text-white disabled:opacity-50"
          >
            {sending ? <LoaderCircle size={16} className="animate-spin" /> : <ArrowUp size={18} />}
          </button>
        </div>
        {error ? (
          <p className="mx-auto mt-2 max-w-2xl text-center text-[12px] text-red-700" role="alert">
            {error}
          </p>
        ) : (
          <p className="mx-auto mt-2 max-w-2xl text-center text-[12px] text-slate-500">
            This chat never shows supplier names or exact quantities.
          </p>
        )}
      </form>
    </section>
  );
}
