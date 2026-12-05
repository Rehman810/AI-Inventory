"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useRef, useState, ViewTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownRight,
  ArrowUp,
  ArrowUpRight,
  Bell,
  Boxes,
  MessageSquare,
  Mic,
  Package,
  TriangleAlert,
} from "lucide-react";
import { summarizeShop, type ShopSummary } from "@/lib/analytics";
import { BRAND_NAME } from "@/lib/brand";
import { formatStamp } from "@/lib/format";
import { useShop } from "./shop-provider";
import { VoiceButton, type VoiceButtonHandle } from "./voice-button";

const labels = {
  STOCK_IN: "In",
  STOCK_OUT: "Out",
  QUERY: "Ask",
  UNKNOWN: "—",
};

export function DashboardPanel() {
  const { user, inventory, history, loading, alerts } = useShop();
  const summary = summarizeShop(inventory, history);
  const today = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Karachi",
  }).format(new Date());

  return (
    <section className="dash relative flex min-h-0 flex-1 flex-col">
      <ViewTransition
        enter={{ "board-chat": "board-fade", default: "none" }}
        exit={{ "board-chat": "board-fade", default: "none" }}
        default="none"
      >
      <div className="min-h-0 flex-1 overflow-y-auto pb-28">
      <div className="flex w-full flex-col gap-3 px-3 py-4 sm:px-4 lg:px-5">
        <header className="dash-head">
          <div className="min-w-0">
            <p className="dash-kicker">{today}</p>
            <h1 className="dash-title">
              {loading ? "Opening the book…" : `${user?.shopName || BRAND_NAME} board`}
            </h1>
            {loading ? null : (
              <p className="dash-sub">
                <span className={`dash-pill dash-pill-${summary.health}`}>{summary.healthLabel}</span>
                <span>{summary.healthDetail}</span>
              </p>
            )}
          </div>
          <Link href="/desk" className="dash-cta">
            <MessageSquare size={16} aria-hidden />
            Talk a line in
          </Link>
        </header>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi
            label="Live lines"
            value={loading ? 0 : summary.skuCount}
            hint="SKUs on the shelf"
            icon={<Package size={16} aria-hidden />}
            delay={0}
          />
          <Kpi
            label="On hand"
            value={loading ? 0 : summary.unitCount}
            hint="Units across the shelf"
            icon={<Boxes size={16} aria-hidden />}
            delay={60}
          />
          <Kpi
            label="In today"
            value={loading ? 0 : summary.unitsInToday}
            hint={`${summary.inToday} delivery line${summary.inToday === 1 ? "" : "s"}`}
            icon={<ArrowDownRight size={16} aria-hidden />}
            delay={120}
            tone="in"
          />
          <Kpi
            label="Out today"
            value={loading ? 0 : summary.unitsOutToday}
            hint={`${summary.outToday} sale line${summary.outToday === 1 ? "" : "s"}`}
            icon={<ArrowUpRight size={16} aria-hidden />}
            delay={180}
            tone="out"
          />
        </div>

        {alerts?.eveningReminder ? (
          <p className="dash-nudge" role="status">
            <Bell size={16} aria-hidden />
            <span>{alerts.reminderText}</span>
          </p>
        ) : null}

        <div className="grid items-start gap-3 lg:grid-cols-12">
          <article className="dash-card lg:col-span-7">
            <h2 className="font-display text-[18px] font-semibold text-[var(--color-ink)]">Shelf chart</h2>
            <p className="mt-1 text-[13px] text-slate-600">Units on each line, longest bar is the fullest shelf.</p>
            <ShelfChart mix={summary.mix} loading={loading} />
          </article>

          <article className="dash-card lg:col-span-5">
            <h2 className="font-display text-[18px] font-semibold text-[var(--color-ink)]">Share of units</h2>
            <p className="mt-1 text-[13px] text-slate-600">How the units on hand split across lines.</p>
            <ShareChart mix={summary.mix} loading={loading} />
            <h3 className="mt-5 font-display text-[15px] font-semibold text-[var(--color-ink)]">In and out today</h3>
            <FlowChart unitsIn={summary.unitsInToday} unitsOut={summary.unitsOutToday} />
          </article>

          <div className="grid gap-3 lg:col-span-12 lg:grid-cols-2 xl:grid-cols-4">
            {alerts && alerts.alerts.length > 0 ? (
              <article className="dash-card">
                <h2 className="flex items-center gap-2 font-display text-[18px] font-semibold text-[var(--color-ink)]">
                  <TriangleAlert size={16} className="text-[var(--color-accent)]" aria-hidden />
                  Alerts
                </h2>
                <ul className="mt-4 flex flex-col gap-2">
                  {alerts.alerts.map((alert, index) => (
                    <li
                      key={alert.id}
                      className={`dash-alert dash-alert-${alert.tone}`}
                      style={{ animationDelay: `${index * 80}ms` }}
                    >
                      <p className="font-display text-[14px] font-semibold text-[var(--color-ink)]">{alert.title}</p>
                      <p className="text-[13px] text-slate-600">{alert.detail}</p>
                    </li>
                  ))}
                </ul>
              </article>
            ) : null}

            {alerts && alerts.reorders.length > 0 ? (
              <article className="dash-card">
                <h2 className="font-display text-[18px] font-semibold text-[var(--color-ink)]">Reorder</h2>
                <ul className="mt-3 flex flex-col gap-2">
                  {alerts.reorders.map((row) => (
                    <li key={row.itemId} className="dash-reorder">
                      <span className="min-w-0">
                        <span className="block truncate font-display text-[14px] font-semibold text-[var(--color-ink)]">
                          {row.name}
                        </span>
                        <span className="block truncate text-[13px] text-slate-500">{row.supplier || "No supplier"}</span>
                      </span>
                      <span className="dash-qty">+{row.suggestQty.toLocaleString("en-US")}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ) : null}

            <article className="dash-card">
              <h2 className="font-display text-[18px] font-semibold text-[var(--color-ink)]">Today</h2>
              <p className="mt-1 text-[12px] text-slate-500">
                {summary.movesToday === 1 ? "1 move" : `${summary.movesToday} moves`}
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-2">
                <Stat label="Voice" value={summary.voiceToday} icon={<Mic size={14} aria-hidden />} />
                <Stat label="Typed" value={summary.textToday} />
                <Stat label="Watch" value={summary.watchCount} />
                <Stat label="Low" value={summary.lowCount} />
              </dl>
            </article>

            <article className="dash-card min-h-0 flex-1">
              <h2 className="font-display text-[18px] font-semibold text-[var(--color-ink)]">Latest</h2>
              {summary.recent.length === 0 ? (
                <p className="py-6 text-[14px] text-slate-500">Nothing written yet.</p>
              ) : (
                <ol className="dash-feed mt-4">
                  {summary.recent.map((entry) => (
                    <li key={entry.id}>
                      <div className="flex flex-wrap items-center gap-2 text-[12px] uppercase tracking-[0.08em] text-slate-500">
                        <span className="rounded-full bg-[#fff4ec] px-2 py-0.5 font-semibold text-[var(--color-accent)]">
                          {labels[entry.action.type]}
                        </span>
                        <span>{entry.source}</span>
                        <span>{formatStamp(entry.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-[14px] font-medium text-[var(--color-ink)]">{entry.transcript}</p>
                    </li>
                  ))}
                </ol>
              )}
            </article>
          </div>
        </div>
      </div>
      </div>
      </ViewTransition>
      <BoardComposer />
    </section>
  );
}

function BoardComposer() {
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const voiceRef = useRef<VoiceButtonHandle>(null);

  function resize(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }

  function go(text: string) {
    voiceRef.current?.stopIfRecording();
    const line = text.trim();
    if (!line) {
      setHint("Type a shop line, then send.");
      field.current?.focus();
      return;
    }
    document.cookie = `ledger_handoff=${encodeURIComponent(JSON.stringify({ id: Date.now(), line }))}; Path=/; Max-Age=20; SameSite=Lax`;
    setListening(false);
    router.push("/desk", { transitionTypes: ["board-chat"] });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    go(draft);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-transparent px-3 pb-3 sm:px-4"
    >
      <ViewTransition name="shop-composer" share="composer" default="none">
      <div className={`composer-bar pointer-events-auto mx-auto w-full max-w-2xl ${listening ? "is-listening" : ""}`}>
        <VoiceButton
          ref={voiceRef}
          onTranscript={(text) => {
            setListening(true);
            setDraft(text);
            setHint(null);
            if (field.current) resize(field.current);
          }}
          onCapture={(_audio, _mime, transcript) => {
            setListening(false);
            const spoken = (transcript || draft).trim();
            if (spoken) {
              setDraft(spoken);
              setHint(null);
              if (field.current) resize(field.current);
              field.current?.focus();
              return;
            }
            setHint("Nothing was heard. Hold the mic a moment, then tap it again to stop.");
          }}
        />
        <label className="sr-only" htmlFor="board-composer">
          Shop line
        </label>
        <textarea
          id="board-composer"
          ref={field}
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
              go(draft);
            }
          }}
          placeholder={listening ? "Listening…" : "Type a shop line…"}
          className="max-h-32 min-h-11 min-w-0 flex-1 resize-none border-0 bg-transparent px-1 py-2.5 text-[15px] outline-none"
        />
        <button
          type="submit"
          aria-label="Send message"
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-white transition-[background-color,transform,box-shadow] duration-200 active:translate-y-px ${
            draft.trim()
              ? "bg-[var(--color-accent)] shadow-[0_8px_18px_rgba(234,88,12,0.28)] hover:bg-[#c24a0a]"
              : "bg-[var(--color-ink)] hover:bg-[#1b3a66]"
          }`}
        >
          <ArrowUp size={18} aria-hidden />
        </button>
      </div>
      </ViewTransition>
      {hint ? (
        <p className="pointer-events-auto mx-auto mt-2 max-w-3xl text-center text-[12px] text-[var(--color-destructive)]" role="alert">
          {hint}
        </p>
      ) : null}
    </form>
  );
}

function Count({ value }: { value: number }) {
  const [n, setN] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 720);
      const eased = 1 - (1 - t) ** 3;
      setN(Math.round(value * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span>{n.toLocaleString("en-US")}</span>;
}

function Kpi({
  label,
  value,
  hint,
  icon,
  delay = 0,
  tone,
}: {
  label: string;
  value: number;
  hint: string;
  icon?: ReactNode;
  delay?: number;
  tone?: "in" | "out";
}) {
  return (
    <article className={`dash-kpi ${tone ? `is-${tone}` : ""}`} style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center gap-2">
        <span className="dash-kpi-icon">{icon}</span>
        <p className="dash-kicker">{label}</p>
      </div>
      <p className="dash-kpi-value">
        <Count value={value} />
      </p>
      <p className="text-[13px] text-slate-600">{hint}</p>
    </article>
  );
}

const SLICES = ["#16325a", "#2563eb", "#0f766e", "#c2410c", "#7c3aed", "#b45309"];

function toneFill(tone: ShopSummary["mix"][number]["tone"]) {
  if (tone === "low") return "#ea580c";
  if (tone === "watch") return "#d97706";
  return "#16325a";
}

function toneLabel(tone: ShopSummary["mix"][number]["tone"]) {
  if (tone === "low") return "Low";
  if (tone === "watch") return "Watch";
  return "Steady";
}

function ShelfChart({ mix, loading }: { mix: ShopSummary["mix"]; loading: boolean }) {
  if (mix.length === 0) {
    return (
      <p className="py-8 text-center text-[14px] text-slate-500">
        {loading ? "Reading the shelf…" : "No stock yet. Talk a delivery in."}
      </p>
    );
  }

  const max = Math.max(...mix.map((item) => item.quantity), 1);
  const width = 640;
  const row = 44;
  const labelW = 128;
  const valueW = 188;
  const height = mix.length * row + 4;
  const barMax = width - labelW - valueW;

  return (
    <div className="mt-4">
      <svg
        className="dash-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Shelf quantities, longest bar is the fullest line"
      >
        {mix.map((item, index) => {
          const y = index * row;
          const bar = Math.max(6, (item.quantity / max) * barMax);
          const name = item.name.length > 16 ? `${item.name.slice(0, 15)}…` : item.name;
          return (
            <g key={item.id}>
              <text x={0} y={y + 26} className="dash-chart-label">
                <title>{item.name}</title>
                {name}
              </text>
              <rect x={labelW} y={y + 12} width={barMax} height={16} rx={8} className="dash-chart-track" />
              <rect x={labelW} y={y + 12} width={bar} height={16} rx={8} fill={toneFill(item.tone)} />
              <text x={width} y={y + 26} textAnchor="end" className="dash-chart-value">
                {item.quantity.toLocaleString("en-US")} {item.unit} · {toneLabel(item.tone)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function ShareChart({ mix, loading }: { mix: ShopSummary["mix"]; loading: boolean }) {
  const total = mix.reduce((sum, item) => sum + item.quantity, 0);
  if (total === 0) {
    return (
      <p className="py-8 text-center text-[14px] text-slate-500">
        {loading ? "Reading the shelf…" : "No units to split yet."}
      </p>
    );
  }

  const r = 58;
  const c = 2 * Math.PI * r;
  let cursor = 0;

  return (
    <div className="mt-4 flex flex-col gap-3">
      <svg className="dash-donut mx-auto" viewBox="0 0 160 160" role="img" aria-label={`Unit share across ${mix.length} lines`}>
        <g transform="rotate(-90 80 80)">
          {mix.map((item, index) => {
            const length = (item.quantity / total) * c;
            const gap = mix.length > 1 ? 2 : 0;
            const dash = Math.max(length - gap, 0);
            const node = (
              <circle
                key={item.id}
                cx="80"
                cy="80"
                r={r}
                fill="none"
                stroke={SLICES[index % SLICES.length]}
                strokeWidth="18"
                strokeDasharray={`${dash} ${c - dash}`}
                strokeDashoffset={-cursor}
                strokeLinecap="butt"
              >
                <title>
                  {item.name}: {item.quantity} {item.unit}, {Math.round((item.quantity / total) * 100)}%
                </title>
              </circle>
            );
            cursor += length;
            return node;
          })}
        </g>
        <text x="80" y="76" textAnchor="middle" className="dash-chart-value">
          {total.toLocaleString("en-US")}
        </text>
        <text x="80" y="96" textAnchor="middle" className="dash-chart-label">
          units
        </text>
      </svg>
      <ul className="min-w-0 flex-1">
        {mix.map((item, index) => (
          <li key={item.id} className="flex items-center justify-between gap-3 border-b border-[var(--color-border)] py-1.5 last:border-0">
            <span className="flex min-w-0 items-center gap-2 text-[13px] text-[var(--color-ink)]">
              <span
                aria-hidden
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: SLICES[index % SLICES.length] }}
              />
              <span className="min-w-0 truncate">{item.name}</span>
            </span>
            <span className="shrink-0 text-[13px] font-semibold tabular-nums text-[var(--color-ink)]">
              {Math.round((item.quantity / total) * 100)}% · {item.quantity.toLocaleString("en-US")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FlowChart({ unitsIn, unitsOut }: { unitsIn: number; unitsOut: number }) {
  const max = Math.max(unitsIn, unitsOut, 1);
  const rows = [
    { label: "In", value: unitsIn, fill: "#16325a" },
    { label: "Out", value: unitsOut, fill: "#c2410c" },
  ];
  return (
    <div className="mt-3 grid grid-cols-2 gap-4" role="img" aria-label={`${unitsIn} units in and ${unitsOut} units out today`}>
      {rows.map((row) => (
        <div key={row.label} className="dash-col">
          <p className="font-display text-[20px] font-semibold tabular-nums text-[var(--color-ink)]">
            {row.value.toLocaleString("en-US")}
          </p>
          <div className="dash-col-track" aria-hidden>
            <span
              className="dash-col-fill"
              style={{ background: row.fill, transform: `scaleY(${Math.max(row.value / max, 0.08)})` }}
            />
          </div>
          <p className="text-[13px] font-semibold text-slate-600">{row.label}</p>
        </div>
      ))}
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: number; icon?: ReactNode }) {
  return (
    <div className="dash-stat">
      <p className="dash-kicker">
        {icon}
        {label}
      </p>
      <p className="mt-1 font-display text-[22px] font-semibold leading-none text-[var(--color-ink)] tabular-nums">
        <Count value={value} />
      </p>
    </div>
  );
}
