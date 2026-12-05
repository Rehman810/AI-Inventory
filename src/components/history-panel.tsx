"use client";

import { formatStamp } from "@/lib/format";
import { useShop } from "./shop-provider";

const labels = {
  STOCK_IN: "In",
  STOCK_OUT: "Out",
  QUERY: "Ask",
  UNKNOWN: "—",
};

export function HistoryPanel() {
  const { history, loading } = useShop();

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[linear-gradient(180deg,#fffdf8_0%,#f4f1ea_100%)]">
      <header className="border-b border-[var(--color-border)] bg-white/80 px-4 py-4">
        <h2 className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Day book
        </h2>
        <p className="mt-1 font-display text-[18px] font-semibold text-[var(--color-ink)]">
          Written as you talk
        </p>
      </header>
      <ol className="min-h-0 flex-1 overflow-y-auto p-4">
        {history.length === 0 && !loading ? (
          <li className="rounded-2xl border border-dashed border-[var(--color-rule)] bg-white/70 px-4 py-8 text-center text-[14px] text-slate-500">
            The book is empty. Send a line from Talk.
          </li>
        ) : null}
        {history.map((entry) => (
          <li key={entry.id} className="relative mb-4 border-l-2 border-orange-200 pl-4">
            <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-[var(--color-accent)]" />
            <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-slate-500">
              <span className="rounded-full bg-orange-100 px-2 py-0.5 font-semibold text-[var(--color-accent)]">
                {labels[entry.action.type]}
              </span>
              <span>{entry.source}</span>
              <span>{formatStamp(entry.createdAt)}</span>
            </div>
            <p className="mt-1.5 min-w-0 break-words text-[15px] font-medium text-[var(--color-ink)]">
              {entry.transcript}
            </p>
            <p className="mt-0.5 text-[13px] text-slate-500">{entry.result}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
