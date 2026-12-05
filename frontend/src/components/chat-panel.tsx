"use client";

import { ArrowUp, LoaderCircle, Mic, RotateCcw } from "lucide-react";
import { FormEvent, useEffect, useLayoutEffect, useMemo, useRef, useState, ViewTransition } from "react";
import { formatTime } from "@/lib/format";
import { useShop } from "./shop-provider";
import { VoiceButton, type VoiceButtonHandle } from "./voice-button";

const SUGGESTIONS = [
  "Aquafina ki kitni bottles bachi hain?",
  "5 pepsi bottles from john matabl",
  "sold 2 cooking oil 5l",
];

const sentHandoffs = new Set<string>();

export function ChatPanel({
  initialLine = null,
  handoffId = null,
}: {
  initialLine?: string | null;
  handoffId?: string | null;
}) {
  const { messages, sendText, sending, error, clearChat } = useShop();
  const [draft, setDraft] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [micLive, setMicLive] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const voiceRef = useRef<VoiceButtonHandle>(null);
  const dock = useRef<HTMLDivElement>(null);
  const firstBox = useRef<DOMRect | null>(null);

  const thread = useMemo(() => {
    const firstUser = messages.findIndex((message) => message.role === "user");
    return firstUser === -1 ? [] : messages.slice(firstUser);
  }, [messages]);
  const fromBoard = Boolean(initialLine);
  const started = thread.length > 0 || fromBoard;
  const handoffVisible =
    Boolean(initialLine) && !thread.some((message) => message.role === "user" && message.content === initialLine);

  useEffect(() => {
    if (!initialLine) {
      composer.current?.focus({ preventScroll: true });
      return;
    }
    const key = handoffId || initialLine;
    if (sentHandoffs.has(key)) return;
    sentHandoffs.add(key);
    document.cookie = "ledger_handoff=; Path=/; Max-Age=0; SameSite=Lax";
    void submitLine(initialLine, false);
    // Send the board line once, without the hero-to-dock slide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handoffId, initialLine]);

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
      duration: 620,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    });
  }, [started]);

  function markDock() {
    if (!started) firstBox.current = dock.current?.getBoundingClientRect() ?? null;
  }

  async function submitLine(text: string, moveDock = true) {
    voiceRef.current?.stopIfRecording();
    const line = text.trim();
    if (!line || sending) return;
    if (moveDock) markDock();
    setDraft("");
    setHint(null);
    setListening(false);
    setMicLive(false);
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
      <div className={`composer-bar talk-bar mx-auto w-full max-w-xl ${listening ? "is-listening" : ""}`}>
        <VoiceButton
          ref={voiceRef}
          buttonId="talk-mic"
          variant="inline"
          disabled={sending}
          onLive={setMicLive}
          onTranscript={(text) => {
            setListening(true);
            setDraft(text);
            setHint(null);
            if (composer.current) resize(composer.current);
          }}
          onCapture={(_audio, _mimeType, transcript) => {
            setListening(false);
            const spoken = (transcript || draft).trim();
            if (spoken) {
              setDraft(spoken);
              setHint(null);
              if (composer.current) resize(composer.current);
              composer.current?.focus();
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
          className="max-h-32 min-h-10 min-w-0 flex-1 resize-none border-0 bg-transparent px-1 py-2 text-[15px] text-[var(--color-ink)] outline-none placeholder:text-slate-400"
        />
        <button
          type="submit"
          disabled={sending}
          aria-label="Send message"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--color-ink)] text-white transition-[background-color,transform] duration-200 hover:bg-[#1b3a66] active:translate-y-px disabled:opacity-50"
        >
          {sending ? <LoaderCircle size={16} className="animate-spin" /> : <ArrowUp size={18} />}
        </button>
      </div>
      <p
        className={`mx-auto mt-2.5 max-w-xl text-center text-[12px] ${
          error || hint ? "text-[var(--color-destructive)]" : "text-slate-400"
        }`}
        role={error || hint ? "alert" : undefined}
      >
        {error || hint || "Tap the mic to speak, or press Enter to send"}
      </p>
    </>
  );

  return (
    <section className="talk-canvas flex min-h-0 min-w-0 flex-1 flex-col">
      <ViewTransition
        enter={{ "board-chat": "board-fade", default: "none" }}
        exit={{ "board-chat": "board-fade", default: "none" }}
        default="none"
      >
      <div className={`talk-stage ${started ? "is-chat" : ""}`}>
        <div className="talk-hero px-4 text-center sm:px-6">
          <div className="mx-auto my-auto flex w-full max-w-xl flex-col items-center">
            <button
              type="button"
              disabled={sending}
              aria-pressed={micLive}
              aria-label={micLive ? "Stop recording" : "Record a voice note"}
              onClick={() => document.getElementById("talk-mic")?.click()}
              className={`talk-rise d1 talk-orb ${micLive ? "is-live" : ""}`}
            >
              <Mic size={26} strokeWidth={1.75} aria-hidden />
            </button>
            <h1 className="talk-rise d2 mt-6 font-display text-[32px] font-bold tracking-tight text-[var(--color-ink)] sm:text-[42px]">
              Talk the stock in
            </h1>
            <p className="talk-rise d3 mt-3 max-w-md text-[15px] leading-6 text-slate-500 sm:text-[16px] sm:leading-7">
              Say what arrived or sold. Ledger AI updates the shelf and writes the day book for you.
            </p>
            <div className="mt-7 flex max-w-lg flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((line, index) => (
                <button
                  key={line}
                  type="button"
                  onClick={() => submitLine(line)}
                  className={`talk-rise talk-chip d${index + 4}`}
                >
                  {line}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div ref={scroller} className="talk-thread overflow-x-hidden overflow-y-auto px-4 py-5 sm:px-6">
          <div className="mx-auto flex w-full min-w-0 max-w-2xl flex-col gap-4">
            {handoffVisible ? (
              <article className="talk-bubble-out w-fit max-w-[min(100%,34rem)] min-w-0 self-end">
                <div className="rounded-[22px] rounded-br-md bg-[var(--color-ink)] px-4 py-3 text-[15px] leading-6 text-white shadow-[0_10px_24px_rgba(22,50,90,0.18)]">
                  <p className="whitespace-pre-wrap break-words">{initialLine}</p>
                </div>
              </article>
            ) : null}
            {thread.map((message, index) => {
              const mine = message.role === "user";
              const fresh = index >= thread.length - 2;
              return (
                <article
                  key={message.id}
                  className={`w-fit max-w-[min(100%,34rem)] min-w-0 ${mine ? "self-end" : "self-start"} ${
                    fresh ? (mine ? "talk-bubble-out" : "talk-bubble") : ""
                  }`}
                >
                  <div
                    className={`rounded-[22px] px-4 py-3 text-[15px] leading-6 ${
                      mine
                        ? "rounded-br-md bg-[var(--color-ink)] text-white shadow-[0_10px_24px_rgba(22,50,90,0.18)]"
                        : "rounded-bl-md border border-[var(--color-border)] bg-white/90 text-[var(--color-foreground)] shadow-[var(--shadow-sm)]"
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
              <p className="talk-bubble flex items-center gap-2 self-start rounded-[22px] border border-[var(--color-border)] bg-white px-4 py-3 text-[13px] text-slate-500">
                <span className="talk-dots" aria-hidden>
                  <i />
                  <i />
                  <i />
                </span>
                Writing it in
              </p>
            ) : null}
          </div>
        </div>

        <div
          ref={dock}
          className={`talk-composer px-4 sm:px-6 ${
            started
              ? "bg-transparent py-3 pb-[max(0.9rem,env(safe-area-inset-bottom))]"
              : fromBoard
                ? "pb-3"
                : "talk-rise d8 pb-3"
          }`}
        >
          {started ? (
            <div className="mx-auto mb-2 flex w-full max-w-xl justify-end">
              <button
                type="button"
                onClick={() => void clearChat()}
                className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-[12px] font-medium text-slate-500 transition-colors duration-200 hover:bg-slate-100/80 hover:text-[var(--color-ink)]"
              >
                <RotateCcw size={12} aria-hidden />
                New talk
              </button>
            </div>
          ) : null}
          <ViewTransition name="shop-composer" share="composer" default="none">
            <form onSubmit={onSubmit}>{composerFields}</form>
          </ViewTransition>
        </div>
      </div>
      </ViewTransition>
    </section>
  );
}
