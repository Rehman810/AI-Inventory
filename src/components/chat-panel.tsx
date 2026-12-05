"use client";

import { ArrowUp, LoaderCircle, Sparkles } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { formatTime } from "@/lib/format";
import { useShop } from "./shop-provider";
import { VoiceButton } from "./voice-button";

const SUGGESTIONS = [
  "5 pepsi bottles from john matabl",
  "sold 2 cooking oil 5l",
  "8 atta 10kg from city mills",
];

export function ChatPanel() {
  const { messages, sendText, sendVoice, sending, error, loading } = useShop();
  const [draft, setDraft] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, sending]);

  async function submitLine(text: string) {
    const line = text.trim();
    if (!line || sending) return;
    setDraft("");
    setHint(null);
    setListening(false);
    composer.current?.style.removeProperty("height");
    await sendText(line);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) {
      setHint("Type a shop line, or tap a suggestion.");
      composer.current?.focus();
      return;
    }
    await submitLine(draft);
  }

  function resize(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-[linear-gradient(180deg,#fffdf8_0%,#f4f1ea_48%)]">
      <div ref={scroller} className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto flex min-h-full w-full min-w-0 max-w-2xl flex-col">
          {loading && messages.length === 0 ? (
            <div className="flex flex-1 flex-col justify-end gap-3 pb-4">
              <div className="h-16 w-3/4 animate-pulse rounded-2xl bg-white/80" />
              <div className="ml-auto h-12 w-1/2 animate-pulse rounded-2xl bg-[var(--color-ink)]/10" />
            </div>
          ) : messages.length === 0 ? (
            <EmptyState onPick={submitLine} />
          ) : (
            <div className="flex flex-col gap-4 py-2">
              {messages.map((message) => {
                const mine = message.role === "user";
                return (
                  <article
                    key={message.id}
                    className={`w-fit max-w-full min-w-0 ${mine ? "self-end" : "self-start"}`}
                  >
                    <div
                      className={`rounded-2xl px-4 py-3 text-[15px] leading-6 shadow-[var(--shadow-sm)] ${
                        mine
                          ? "rounded-br-md bg-[var(--color-ink)] text-white"
                          : "rounded-bl-md border border-[var(--color-border)] bg-white text-[var(--color-foreground)]"
                      }`}
                    >
                      {message.source === "voice" ? (
                        <p
                          className={`mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] ${
                            mine ? "text-orange-200" : "text-[var(--color-accent)]"
                          }`}
                        >
                          Voice
                        </p>
                      ) : null}
                      <p className="whitespace-pre-wrap break-words">{message.content}</p>
                    </div>
                    <p className={`mt-1.5 px-1 text-[11px] text-slate-500 ${mine ? "text-right" : ""}`}>
                      {formatTime(message.createdAt)}
                    </p>
                  </article>
                );
              })}
              {sending ? (
                <p className="flex items-center gap-2 self-start text-[13px] text-slate-500">
                  <LoaderCircle size={14} className="animate-spin" />
                  Writing it in…
                </p>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <form
        onSubmit={onSubmit}
        className="border-t border-[var(--color-border)] bg-white/90 px-3 py-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:px-6"
      >
        {messages.length > 0 ? (
          <div className="mx-auto mb-3 flex max-w-2xl gap-2 overflow-x-auto pb-0.5">
            {SUGGESTIONS.map((line) => (
              <button
                key={line}
                type="button"
                onClick={() => submitLine(line)}
                className="shrink-0 rounded-full border border-[var(--color-border)] bg-white px-3 py-1.5 text-[12px] text-slate-600 transition-colors duration-150 hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
              >
                {line}
              </button>
            ))}
          </div>
        ) : null}
        <div className="mx-auto flex max-w-2xl items-end gap-2">
          <VoiceButton
            disabled={sending}
            onTranscript={(text) => {
              setListening(true);
              setDraft(text);
              setHint(null);
              if (composer.current) resize(composer.current);
            }}
            onCapture={async (audio, mimeType, transcript) => {
              setListening(false);
              const spoken = (transcript || draft).trim();
              if (spoken) {
                await submitLine(spoken);
                return;
              }
              if (audio && audio.size > 0) {
                setDraft("");
                await sendVoice(audio, mimeType);
                return;
              }
              setHint("Nothing was heard. Hold the mic a moment, then tap it again to stop.");
            }}
          />
          <label className="sr-only" htmlFor="composer">
            Inventory message
          </label>
          <textarea
            id="composer"
            ref={composer}
            rows={1}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              setHint(null);
              resize(event.target);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void submitLine(draft);
              }
            }}
            placeholder={listening ? "Listening…" : "Type a shop line…"}
            className="max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-2xl border border-[var(--color-border)] bg-[#fffdf8] px-4 py-3 text-[15px] outline-none transition-[border-color,box-shadow] duration-200 focus:border-[var(--color-primary)] focus:shadow-[0_0_0_3px_rgba(37,99,235,0.15)]"
          />
          <button
            type="submit"
            disabled={sending}
            aria-label="Send message"
            className={`flex h-12 min-w-12 items-center justify-center gap-1.5 rounded-2xl px-3.5 font-display text-[13px] font-semibold text-white shadow-[var(--shadow-sm)] transition-colors duration-150 ${
              draft.trim()
                ? "bg-[var(--color-accent)] hover:bg-[#c24a0a]"
                : "bg-[var(--color-ink)] hover:bg-[#1b3a66]"
            } disabled:opacity-50`}
          >
            {sending ? <LoaderCircle size={16} className="animate-spin" /> : <ArrowUp size={18} />}
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
        <p
          className={`mx-auto mt-2 max-w-2xl text-[12px] ${
            error || hint ? "text-[var(--color-destructive)]" : "text-slate-500"
          }`}
          role={error || hint ? "alert" : undefined}
        >
          {error || hint || "Mic: tap to start, tap again to send. Enter sends text."}
        </p>
      </form>
    </section>
  );
}

function EmptyState({ onPick }: { onPick: (line: string) => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-2 py-8 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--color-ink)] text-white shadow-[var(--shadow-md)]">
        <Sparkles size={22} />
      </span>
      <h2 className="mt-5 font-display text-[22px] font-semibold tracking-tight text-[var(--color-ink)]">
        Talk the stock in
      </h2>
      <p className="mt-2 max-w-sm text-[15px] leading-6 text-slate-600">
        Type or speak what arrived or sold. The shelf and day book update from that line.
      </p>
      <div className="mt-6 flex w-full max-w-md flex-col gap-2">
        {SUGGESTIONS.map((line) => (
          <button
            key={line}
            type="button"
            onClick={() => onPick(line)}
            className="rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 text-left text-[14px] text-[var(--color-ink)] shadow-[var(--shadow-sm)] transition-colors duration-150 hover:border-[var(--color-ink)]"
          >
            {line}
          </button>
        ))}
      </div>
    </div>
  );
}
