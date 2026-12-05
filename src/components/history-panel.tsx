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
  const { history } = useShop();

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <header className="border-b border-[var(--color-border)] px-4 py-3">
        <h2 className="font-display text-[13px] font-semibold uppercase tracking-[0.18em] text-[var(--color-ink)]">
          Day book
        </h2>
        <p className="text-[12px] text-slate-500">Written as you talk</p>
      </header>
      <ol className="min-h-0 flex-1 overflow-y-auto p-3">
        {history.map((entry) => (
          <li
            key={entry.id}
            className="mb-3 border-l-2 border-[var(--color-accent)] pl-3"
          >
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-slate-500">
              <span className="rounded-sm bg-orange-100 px-1.5 py-0.5 font-semibold text-[var(--color-accent)]">
                {labels[entry.action.type]}
              </span>
              <span>{entry.source}</span>
              <span>{formatStamp(entry.createdAt)}</span>
            </div>
            <p className="mt-1 min-w-0 break-words text-[14px] text-[var(--color-ink)]">
              {entry.transcript}
            </p>
            <p className="mt-0.5 text-[12px] text-slate-500">{entry.result}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
