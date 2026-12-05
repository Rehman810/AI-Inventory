"use client";

import { Package } from "lucide-react";
import { formatStamp } from "@/lib/format";
import { useShop } from "./shop-provider";

export function StockPanel() {
  const { inventory, loading } = useShop();

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[linear-gradient(180deg,#fffdf8_0%,#f4f1ea_100%)]">
      <header className="border-b border-[var(--color-border)] bg-white/80 px-4 py-4">
        <h2 className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          On the shelf
        </h2>
        <p className="mt-1 font-display text-[18px] font-semibold text-[var(--color-ink)]">
          {loading ? "…" : `${inventory.length} live line${inventory.length === 1 ? "" : "s"}`}
        </p>
      </header>
      <ul className="min-h-0 flex-1 overflow-y-auto p-3">
        {inventory.length === 0 && !loading ? (
          <li className="rounded-2xl border border-dashed border-[var(--color-rule)] bg-white/70 px-4 py-8 text-center text-[14px] text-slate-500">
            Nothing on the shelf yet. Talk a delivery in from Talk.
          </li>
        ) : null}
        {inventory.map((item) => (
          <li
            key={item.id}
            className="mb-2 rounded-2xl border border-[var(--color-border)] bg-white px-4 py-3 shadow-[var(--shadow-sm)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 font-display text-[15px] font-semibold text-[var(--color-ink)]">
                  <Package size={14} className="shrink-0 text-[var(--color-accent)]" aria-hidden />
                  <span className="min-w-0 break-words">{item.name}</span>
                </p>
                <p className="mt-1 text-[12px] text-slate-500">
                  {item.supplier ? `${item.supplier} · ` : ""}
                  {formatStamp(item.updatedAt)}
                </p>
              </div>
              <p className="shrink-0 rounded-full bg-[#fff4ec] px-2.5 py-1 font-mono text-[16px] font-semibold text-[var(--color-ink)]">
                {item.quantity}
                <span className="ml-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {item.unit}
                </span>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
