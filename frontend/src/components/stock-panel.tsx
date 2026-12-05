"use client";

import Link from "next/link";
import { Package, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { stockTone, summarizeShop } from "@/lib/analytics";
import { formatStamp } from "@/lib/format";
import type { InventoryItem } from "@/lib/types";
import { useShop } from "./shop-provider";

type SortKey = "name" | "qty-asc" | "qty-desc";

function meterWidth(item: InventoryItem) {
  const cap = Math.max(item.reorderQty ?? 12, item.quantity, 1);
  return Math.min(100, Math.round((item.quantity / cap) * 100));
}

export function StockPanel() {
  const { inventory, history, loading } = useShop();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("qty-asc");

  const summary = useMemo(() => summarizeShop(inventory, history), [inventory, history]);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    let list = inventory.filter((item) => {
      if (!needle) return true;
      const hay = [item.name, item.supplier, item.unit, ...(item.aliases ?? [])].filter(Boolean).join(" ").toLowerCase();
      return hay.includes(needle);
    });
    list = [...list].sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "qty-desc") return b.quantity - a.quantity;
      return a.quantity - b.quantity;
    });
    return list;
  }, [inventory, query, sort]);

  return (
    <section className="stock-canvas">
      <div className="stock-inner">
        <header className="dash-head">
          <div className="min-w-0">
            <p className="dash-kicker">
              <Package size={14} aria-hidden />
              On the shelf
            </p>
            <h1 className="dash-title">
              {loading ? "Opening stock…" : `${summary.skuCount} live line${summary.skuCount === 1 ? "" : "s"}`}
            </h1>
            <p className="dash-sub">
              <span className={`dash-pill dash-pill-${summary.health}`}>{summary.healthLabel}</span>
              <span>{loading ? "…" : summary.healthDetail}</span>
            </p>
          </div>
        </header>

        <div className="stock-metrics">
          <div className="stock-metric">
            <p className="stock-metric-label">SKUs</p>
            <p className="stock-metric-value">{loading ? "…" : summary.skuCount}</p>
          </div>
          <div className="stock-metric">
            <p className="stock-metric-label">Units</p>
            <p className="stock-metric-value">{loading ? "…" : summary.unitCount.toLocaleString("en-US")}</p>
          </div>
          <div className="stock-metric">
            <p className="stock-metric-label">Thin lines</p>
            <p className="stock-metric-value">{loading ? "…" : summary.lowCount + summary.watchCount}</p>
          </div>
        </div>

        <div className="stock-toolbar">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search stock</span>
            <Search
              size={16}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name or supplier…"
              className="stock-search w-full pl-10 outline-none"
            />
          </label>
          <label className="sr-only" htmlFor="stock-sort">
            Sort shelf
          </label>
          <select
            id="stock-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            className="stock-sort"
          >
            <option value="qty-asc">Low qty first</option>
            <option value="qty-desc">High qty first</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>
      </div>

      <ul className="stock-list">
        {rows.length === 0 && !loading ? (
          <li className="stock-empty">
            <p className="stock-empty-title">{query ? "No matches on the shelf" : "Shelf is empty"}</p>
            <p className="stock-empty-sub">
              {query ? "Try another search or clear the box above." : "Talk a delivery in from Talk — stock shows up here."}
            </p>
            {!query ? (
              <Link
                href="/desk"
                className="mt-4 inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--color-ink)] px-4 text-[13px] font-semibold text-white hover:bg-[#1b3a66]"
              >
                Open Talk
              </Link>
            ) : null}
          </li>
        ) : null}
        {rows.map((item) => {
          const tone = stockTone(item.quantity);
          const accent = item.accent ?? "#16325a";
          return (
            <li key={item.id} className="stock-row">
              <span className="stock-swatch" style={{ background: accent }} aria-hidden>
                <Package size={18} strokeWidth={1.75} />
              </span>
              <div className="stock-row-main">
                <p className="stock-row-name">{item.name}</p>
                <p className="stock-row-meta">
                  {item.supplier ? `${item.supplier} · ` : ""}
                  Updated {formatStamp(item.updatedAt)}
                </p>
              </div>
              <div className="stock-qty">
                <p className={`stock-qty-badge is-${tone}`}>
                  {item.quantity.toLocaleString("en-US")}
                  <span>{item.unit}</span>
                </p>
                <span className="stock-meter" role="presentation">
                  <span
                    className={`stock-meter-fill is-${tone}`}
                    style={{ width: `${meterWidth(item)}%` }}
                  />
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}