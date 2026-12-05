"use client";

import Link from "next/link";
import { ArrowDownUp, Check, ChevronDown, Package, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { stockTone, summarizeShop } from "@/lib/analytics";
import { formatStamp } from "@/lib/format";
import type { InventoryItem } from "@/lib/types";
import { useShop } from "./shop-provider";

type SortKey = "name" | "qty-asc" | "qty-desc";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "qty-asc", label: "Low qty first" },
  { value: "qty-desc", label: "High qty first" },
  { value: "name", label: "Name A–Z" },
];

function meterWidth(item: InventoryItem) {
  const cap = Math.max(item.reorderQty ?? 12, item.quantity, 1);
  return Math.min(100, Math.round((item.quantity / cap) * 100));
}

export function StockPanel() {
  const { inventory, history, loading } = useShop();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("qty-asc");
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  const sortLabel = SORT_OPTIONS.find((row) => row.value === sort)?.label ?? "Sort";

  useEffect(() => {
    if (!sortOpen) return;
    function onPointer(event: MouseEvent | TouchEvent) {
      if (!sortRef.current?.contains(event.target as Node)) setSortOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setSortOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [sortOpen]);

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
          <label className="stock-search-wrap">
            <span className="sr-only">Search stock</span>
            <Search size={16} className="stock-search-icon" aria-hidden />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name or supplier…"
              className="stock-search"
              autoComplete="off"
            />
          </label>
          <div className="stock-sort-wrap" ref={sortRef}>
            <button
              type="button"
              id="stock-sort"
              className="stock-sort-trigger"
              aria-haspopup="listbox"
              aria-expanded={sortOpen}
              aria-label={`Sort shelf: ${sortLabel}`}
              onClick={() => setSortOpen((open) => !open)}
            >
              <ArrowDownUp size={15} className="stock-sort-icon" aria-hidden />
              <span className="stock-sort-label">{sortLabel}</span>
              <ChevronDown size={16} className={`stock-sort-chevron${sortOpen ? " is-open" : ""}`} aria-hidden />
            </button>
            {sortOpen ? (
              <ul className="stock-sort-menu" role="listbox" aria-labelledby="stock-sort">
                {SORT_OPTIONS.map((option) => {
                  const active = sort === option.value;
                  return (
                    <li key={option.value} role="none">
                      <button
                        type="button"
                        role="option"
                        aria-selected={active}
                        className={`stock-sort-option${active ? " is-active" : ""}`}
                        onClick={() => {
                          setSort(option.value);
                          setSortOpen(false);
                        }}
                      >
                        <span>{option.label}</span>
                        {active ? <Check size={15} strokeWidth={2.25} aria-hidden /> : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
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