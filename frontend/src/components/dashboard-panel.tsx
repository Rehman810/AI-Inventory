"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  LayoutDashboard,
  MessageSquare,
  Mic,
  Package,
  TriangleAlert,
} from "lucide-react";
import { summarizeShop } from "@/lib/analytics";
import { formatStamp } from "@/lib/format";
import { useShop } from "./shop-provider";

const toneClass = {
  healthy: "bg-emerald-50 text-emerald-800",
  watch: "bg-amber-50 text-amber-900",
  low: "bg-red-50 text-red-800",
};

const barClass = {
  healthy: "bg-[var(--color-ink)]",
  watch: "bg-amber-500",
  low: "bg-[var(--color-destructive)]",
};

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
    <section className="min-h-0 flex-1 overflow-y-auto bg-[linear-gradient(180deg,#fffdf8_0%,#f4f1ea_55%)]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Dashboard · {today}
            </p>
            <h1 className="mt-1 font-display text-[26px] font-semibold tracking-tight text-[var(--color-ink)] sm:text-[30px]">
              {loading ? "Opening the book…" : `Hello, ${user?.name || "there"}`}
            </h1>
            <p className="mt-1 max-w-xl text-[14px] text-slate-600">
              Status of {user?.shopName || "the shop"} from stock and the day book.
            </p>
          </div>
          <Link
            href="/desk"
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-[var(--color-accent)] px-4 font-display text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[#c24a0a]"
          >
            <MessageSquare size={16} aria-hidden />
            Talk a line in
          </Link>
        </header>

        <div
          className={`flex flex-wrap items-start gap-3 rounded-2xl border px-4 py-4 ${
            summary.health === "low"
              ? "border-red-200 bg-red-50"
              : summary.health === "watch"
                ? "border-amber-200 bg-amber-50"
                : "border-emerald-200 bg-emerald-50"
          }`}
        >
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white ${
              summary.health === "low"
                ? "text-red-700"
                : summary.health === "watch"
                  ? "text-amber-800"
                  : "text-emerald-700"
            }`}
          >
            {summary.health === "healthy" ? (
              <LayoutDashboard size={18} aria-hidden />
            ) : (
              <TriangleAlert size={18} aria-hidden />
            )}
          </span>
          <div className="min-w-0">
            <p className="font-display text-[16px] font-semibold text-[var(--color-ink)]">
              {summary.healthLabel}
            </p>
            <p className="text-[13px] text-slate-700">{summary.healthDetail}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi label="Live lines" value={loading ? "—" : String(summary.skuCount)} hint="SKUs on the shelf" />
          <Kpi
            label="Units on hand"
            value={loading ? "—" : String(summary.unitCount)}
            hint="Sum across all units"
          />
          <Kpi
            label="In today"
            value={loading ? "—" : String(summary.unitsInToday)}
            hint={`${summary.inToday} delivery line${summary.inToday === 1 ? "" : "s"}`}
            icon={<ArrowDownRight size={16} className="text-emerald-700" aria-hidden />}
          />
          <Kpi
            label="Out today"
            value={loading ? "—" : String(summary.unitsOutToday)}
            hint={`${summary.outToday} sale line${summary.outToday === 1 ? "" : "s"}`}
            icon={<ArrowUpRight size={16} className="text-[var(--color-accent)]" aria-hidden />}
          />
        </div>

        {alerts?.eveningReminder ? (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[14px] text-amber-950">
            {alerts.reminderText}
          </p>
        ) : null}

        {alerts && alerts.alerts.length > 0 ? (
          <article className="rounded-2xl border border-[var(--color-border)] bg-white p-4 shadow-[var(--shadow-sm)] sm:p-5">
            <h2 className="font-display text-[16px] font-semibold text-[var(--color-ink)]">Alerts</h2>
            <ul className="mt-3 flex flex-col gap-3">
              {alerts.alerts.map((alert) => (
                <li key={alert.id} className="border-b border-[var(--color-border)] pb-3 last:border-0 last:pb-0">
                  <p className="font-display text-[14px] font-semibold text-[var(--color-ink)]">{alert.title}</p>
                  <p className="text-[13px] text-slate-600">{alert.detail}</p>
                </li>
              ))}
            </ul>
            {alerts.reorders.length > 0 ? (
              <div className="mt-4 rounded-xl bg-[#fff8ef] px-3 py-3">
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-500">Reorder ideas</p>
                <ul className="mt-2 flex flex-col gap-1 text-[13px] text-slate-700">
                  {alerts.reorders.map((row) => (
                    <li key={row.itemId}>
                      {row.name}: add {row.suggestQty} ({row.onHand} on hand
                      {row.supplier ? ` · ${row.supplier}` : ""})
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </article>
        ) : null}

        <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
          <article className="rounded-2xl border border-[var(--color-border)] bg-white p-4 shadow-[var(--shadow-sm)] sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[16px] font-semibold text-[var(--color-ink)]">
                  Shelf mix
                </h2>
                <p className="text-[12px] text-slate-500">Share of the fullest line. Numbers are units, not color.</p>
              </div>
              <Package size={18} className="text-[var(--color-accent)]" aria-hidden />
            </div>
            {summary.mix.length === 0 && !loading ? (
              <p className="py-8 text-center text-[14px] text-slate-500">No stock yet. Talk a delivery in.</p>
            ) : (
              <ul className="flex flex-col gap-4">
                {summary.mix.map((item) => (
                  <li key={item.id}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-display text-[14px] font-semibold text-[var(--color-ink)]">
                          {item.name}
                        </p>
                        <p className="truncate text-[12px] text-slate-500">{item.supplier || "No supplier"}</p>
                      </div>
                      <p className="shrink-0 font-mono text-[14px] font-semibold text-[var(--color-ink)]">
                        {item.quantity}
                        <span className="ml-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          {item.unit}
                        </span>
                      </p>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#efeae1]">
                      <div
                        className={`h-full rounded-full transition-[width] duration-300 ${barClass[item.tone]}`}
                        style={{ width: `${Math.max(item.share, 6)}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      <span className={`rounded-full px-2 py-0.5 font-semibold ${toneClass[item.tone]}`}>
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
            <article className="rounded-2xl border border-[var(--color-border)] bg-white p-4 shadow-[var(--shadow-sm)] sm:p-5">
              <h2 className="font-display text-[16px] font-semibold text-[var(--color-ink)]">Today’s book</h2>
              <p className="mt-1 text-[12px] text-slate-500">
                {summary.movesToday === 1 ? "1 move logged today" : `${summary.movesToday} moves logged today`}
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-3">
                <Stat label="Voice" value={summary.voiceToday} icon={<Mic size={14} aria-hidden />} />
                <Stat label="Typed" value={summary.textToday} />
                <Stat label="Watch lines" value={summary.watchCount} />
                <Stat label="Low lines" value={summary.lowCount} />
              </dl>
            </article>

            <article className="flex min-h-0 flex-1 flex-col rounded-2xl border border-[var(--color-border)] bg-white p-4 shadow-[var(--shadow-sm)] sm:p-5">
              <div className="mb-3">
                <h2 className="font-display text-[16px] font-semibold text-[var(--color-ink)]">Latest moves</h2>
              </div>
              {summary.recent.length === 0 ? (
                <p className="py-6 text-[14px] text-slate-500">Nothing written yet.</p>
              ) : (
                <ol className="flex flex-col gap-3">
                  {summary.recent.map((entry) => (
                    <li key={entry.id} className="border-b border-[var(--color-border)] pb-3 last:border-0 last:pb-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-slate-500">
                        <span className="rounded-full bg-orange-100 px-2 py-0.5 font-semibold text-[var(--color-accent)]">
                          {labels[entry.action.type]}
                        </span>
                        <span>{entry.source}</span>
                        <span>{formatStamp(entry.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-[13px] font-medium text-[var(--color-ink)]">{entry.transcript}</p>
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

function Kpi({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string;
  hint: string;
  icon?: ReactNode;
}) {
  return (
    <article className="rounded-2xl border border-[var(--color-border)] bg-white px-4 py-4 shadow-[var(--shadow-sm)]">
      <p className="flex items-center justify-between gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-500">
        {label}
        {icon}
      </p>
      <p className="mt-2 font-display text-[28px] font-semibold leading-none text-[var(--color-ink)]">{value}</p>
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
      <p className="mt-1 font-display text-[22px] font-semibold text-[var(--color-ink)]">{value}</p>
    </div>
  );
}
