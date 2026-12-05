"use client";

import { ArrowUp, LoaderCircle, RotateCcw } from "lucide-react";
import { FormEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { formatTime } from "@/lib/format";
import { Logo } from "./logo";
import { useShop } from "./shop-provider";
import { VoiceButton } from "./voice-button";

const SUGGESTIONS = [
  "5 pepsi bottles from john matabl",
  "sold 2 cooking oil 5l",
  "8 atta 10kg from city mills",
];

export function ChatPanel() {
  const { messages, sendText, sendVoice, sending, error, clearChat } = useShop();
  const [draft, setDraft] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const firstBox = useRef<DOMRect | null>(null);

  const thread = useMemo(() => {
    const firstUser = messages.findIndex((message) => message.role === "user");
    return firstUser === -1 ? [] : messages.slice(firstUser);
  }, [messages]);
  const started = thread.length > 0;

  useEffect(() => {
    composer.current?.focus();
  }, []);

  useEffect(() => {
    if (!started) return;
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [thread.length, sending, started]);

  useLayoutEffect(() => {
    const el = dock.current;
    const from = firstBox.current;
    if (!started || !el || !from) return;
    firstBox.current = null;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = el.getBoundingClientRect();
    const dy = from.top - to.top;
    if (Math.abs(dy) < 6) return;
    el.animate([{ transform: `translateY(${dy}px)` }, { transform: "translateY(0)" }], {
      duration: 560,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    });
  }, [started]);

  function markDock() {
    if (!started) firstBox.current = dock.current?.getBoundingClientRect() ?? null;
  }

  async function submitLine(text: string) {
    const line = text.trim();
    if (!line || sending) return;
    markDock();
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

  const composerFields = (
    <>
      <div className="mx-auto flex w-full max-w-2xl items-end gap-2">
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
              markDock();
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
          placeholder={listening ? "Listening…" : "5 pepsi bottles from john matabl"}
          className="max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 text-[15px] shadow-[var(--shadow-sm)] outline-none transition-[border-color,box-shadow] duration-200 focus:border-[var(--color-primary)] focus:shadow-[0_0_0_4px_rgba(37,99,235,0.12)]"
        />
        <button
          type="submit"
          disabled={sending}
          aria-label="Send message"
          className={`flex h-12 min-w-12 items-center justify-center gap-1.5 rounded-2xl px-3.5 font-display text-[13px] font-semibold text-white shadow-[var(--shadow-md)] transition-[background-color,transform] duration-150 active:translate-y-px ${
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
        {error || hint || "Tap the mic to speak, or type and press Send."}
      </p>
    </>
  );

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-[linear-gradient(180deg,#fffdf8_0%,#f4f1ea_42%)]">
      <div className={`talk-stage ${started ? "is-chat" : ""}`}>
        <div className="talk-hero talk-hero-in px-4 pb-6 text-center sm:px-6">
          <div className="mx-auto flex max-w-lg flex-col items-center">
            <Logo large />
            <h1 className="mt-5 font-display text-[28px] font-semibold tracking-tight text-[var(--color-ink)] sm:text-[34px]">
              Talk the stock in
            </h1>
            <p className="mt-2 max-w-md text-[15px] leading-6 text-slate-600">
              Say what came in or sold. One line updates the shelf and the day book — type it or speak it.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((line) => (
                <button
                  key={line}
                  type="button"
                  onClick={() => submitLine(line)}
                  className="rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-[13px] text-slate-600 shadow-[var(--shadow-sm)] transition-colors duration-150 hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
                >
                  {line}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div ref={scroller} className="talk-thread overflow-x-hidden overflow-y-auto px-4 py-5 sm:px-6">
          <div className="mx-auto mb-3 flex w-full min-w-0 max-w-2xl justify-end">
            <button
              type="button"
              onClick={() => void clearChat()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-white px-3 text-[12px] font-semibold text-slate-600 transition-colors duration-150 hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
            >
              <RotateCcw size={13} aria-hidden />
              New talk
            </button>
          </div>
          <div className="mx-auto flex w-full min-w-0 max-w-2xl flex-col gap-4">
            {thread.map((message, index) => {
              const mine = message.role === "user";
              const fresh = index >= thread.length - 2;
              return (
                <article
                  key={message.id}
                  className={`w-fit max-w-full min-w-0 ${mine ? "self-end" : "self-start"} ${fresh ? "talk-bubble" : ""}`}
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
              <p className="talk-bubble flex items-center gap-2 self-start text-[13px] text-slate-500">
                <LoaderCircle size={14} className="animate-spin" />
                Writing it in…
              </p>
            ) : null}
          </div>
        </div>

        <div
          ref={dock}
          className={`talk-composer px-3 sm:px-6 ${
            started
              ? "border-t border-[var(--color-border)] bg-white/90 py-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] backdrop-blur-md"
              : "px-4 pb-2"
          }`}
        >
          <form onSubmit={onSubmit}>{composerFields}</form>
        </div>
      </div>
    </section>
  );
}
