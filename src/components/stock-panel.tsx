"use client";

import { formatStamp } from "@/lib/format";
import { useShop } from "./shop-provider";

export function StockPanel() {
  const { inventory } = useShop();

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <header className="border-b border-[var(--color-border)] px-4 py-3">
        <h2 className="font-display text-[13px] font-semibold uppercase tracking-[0.18em] text-[var(--color-ink)]">
          On the shelf
        </h2>
        <p className="text-[12px] text-slate-500">{inventory.length} lines live</p>
      </header>
      <ul className="min-h-0 flex-1 overflow-y-auto p-3">
        {inventory.map((item) => (
          <li
            key={item.id}
            className="mb-2 rounded-sm border border-dashed border-[var(--color-rule)] bg-[var(--color-card)] px-3 py-3"
          >
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 break-words font-display text-[15px] font-medium text-[var(--color-ink)]">
                {item.name}
              </p>
              <p className="shrink-0 font-mono text-[18px] font-semibold text-[var(--color-ink)]">
                {item.quantity}
                <span className="ml-1 text-[11px] font-normal uppercase tracking-wider text-slate-500">
                  {item.unit}
                </span>
              </p>
            </div>
            <p className="mt-1 text-[12px] text-slate-500">
              {item.supplier ? `${item.supplier} · ` : ""}
              {formatStamp(item.updatedAt)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
