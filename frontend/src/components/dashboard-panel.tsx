"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  MessageSquare,
  Mic,
  TriangleAlert,
} from "lucide-react";
import { summarizeShop } from "@/lib/analytics";
import { formatStamp } from "@/lib/format";
import { useShop } from "./shop-provider";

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
    <section className="dash min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
        <header className="dash-hero">
          <div className="min-w-0">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#ffb089]">
              {today}
            </p>
            <h1 className="mt-1 font-display text-[28px] font-semibold tracking-tight text-white sm:text-[34px]">
              {loading ? "Opening the book…" : `${user?.shopName || "Ledger AI"} is live`}
            </h1>
            <p className="mt-2 max-w-lg text-[14px] leading-6 text-white/75">
              {summary.healthLabel}. {summary.healthDetail}
            </p>
          </div>
          <Link
            href="/desk"
            className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-[#ffb089] px-5 font-display text-[14px] font-semibold text-[var(--color-ink)] transition-transform duration-200 hover:bg-white active:translate-y-px"
          >
            <MessageSquare size={16} aria-hidden />
            Talk a line in
          </Link>
        </header>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi label="Live lines" value={loading ? 0 : summary.skuCount} hint="SKUs on the shelf" delay={0} />
          <Kpi label="Units on hand" value={loading ? 0 : summary.unitCount} hint="Across every unit" delay={60} />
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
            {alerts.reminderText}
          </p>
        ) : null}

        <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
          <article className="dash-card">
            <div className="mb-5 flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-[18px] font-semibold text-[var(--color-ink)]">Shelf mix</h2>
                <p className="text-[12px] text-slate-500">Bar length is vs the fullest line. Numbers are units.</p>
              </div>
            </div>
            {summary.mix.length === 0 && !loading ? (
              <p className="py-8 text-center text-[14px] text-slate-500">No stock yet. Talk a delivery in.</p>
            ) : (
              <ul className="flex flex-col gap-5">
                {summary.mix.map((item, index) => (
                  <li key={item.id} className="dash-mix" style={{ animationDelay: `${index * 70}ms` }}>
                    <div className="mb-2 flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-display text-[15px] font-semibold text-[var(--color-ink)]">
                          {item.name}
                        </p>
                        <p className="truncate text-[12px] text-slate-500">{item.supplier || "No supplier"}</p>
                      </div>
                      <p className="shrink-0 font-mono text-[16px] font-semibold text-[var(--color-ink)]">
                        {item.quantity}
                        <span className="ml-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          {item.unit}
                        </span>
                      </p>
                    </div>
                    <div className="dash-track">
                      <span
                        className={`dash-fill dash-fill-${item.tone}`}
                        style={{ width: `${Math.max(item.share, 8)}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      <span className={`dash-pill dash-pill-${item.tone}`}>
                        {item.tone === "low" ? "Low" : item.tone === "watch" ? "Watch" : "Steady"}
                      </span>
                      <span className="ml-2">{item.share}% of the fullest line</span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </article>

          <div className="flex flex-col gap-4">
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
                {alerts.reorders.length > 0 ? (
                  <div className="mt-4 rounded-2xl bg-[#fff4ec] px-3 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
                      Reorder
                    </p>
                    <ul className="mt-2 flex flex-col gap-1 text-[13px] text-slate-700">
                      {alerts.reorders.map((row) => (
                        <li key={row.itemId}>
                          {row.name}: +{row.suggestQty}
                          {row.supplier ? ` · ${row.supplier}` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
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
                      <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-slate-500">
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
    </section>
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

  return <span>{n}</span>;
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
    <article className="dash-kpi" style={{ animationDelay: `${delay}ms` }}>
      <p className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
        {label}
        {icon}
      </p>
      <p
        className={`mt-2 font-display text-[32px] font-semibold leading-none ${
          tone === "out" ? "text-[var(--color-accent)]" : "text-[var(--color-ink)]"
        }`}
      >
        <Count value={value} />
      </p>
      <p className="mt-2 text-[12px] text-slate-500">{hint}</p>
    </article>
  );
}

function Stat({ label, value, icon }: { label: string; value: number; icon?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-[#fff8ef] px-3 py-3">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
        {icon}
        {label}
      </p>
      <p className="mt-1 font-display text-[22px] font-semibold text-[var(--color-ink)]">
        <Count value={value} />
      </p>
    </div>
  );
}
