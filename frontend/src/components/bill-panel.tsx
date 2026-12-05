"use client";

import { useRef, useState } from "react";
import type { BillDraft, BillKind } from "@/lib/types";
import { useShop } from "./shop-provider";

export function BillPanel() {
  const { extractBill, previewBill, confirmBill, error } = useShop();
  const [kind, setKind] = useState<BillKind>("MAAL_AAYA");
  const [draft, setDraft] = useState<BillDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(file: File) {
    setBusy(true);
    setDone(null);
    setLocalError(null);
    try {
      const next = await extractBill(kind, file.name, file.size);
      setDraft(next);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Could not read the bill.");
    } finally {
      setBusy(false);
    }
  }

  async function updateLine(lineId: string, quantity: number) {
    if (!draft) return;
    const next = {
      ...draft,
      lines: draft.lines.map((line) => (line.id === lineId ? { ...line, quantity } : line)),
    };
    setDraft(await previewBill(next));
  }

  async function confirm() {
    if (!draft) return;
    setBusy(true);
    setLocalError(null);
    try {
      await confirmBill(draft);
      setDone(
        draft.kind === "MAAL_AAYA"
          ? "Maal Aaya written into stock."
          : "Maal Bika deducted from stock.",
      );
      setDraft(null);
      if (fileRef.current) fileRef.current.value = "";
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Could not confirm.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="min-h-0 flex-1 overflow-y-auto bg-[linear-gradient(180deg,#fffdf8_0%,#f4f1ea_100%)]">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-5">
        <header>
          <h2 className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Bill scan
          </h2>
          <p className="mt-1 font-display text-[22px] font-semibold text-[var(--color-ink)]">
            Check the lines, then confirm
          </p>
        </header>

        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["MAAL_AAYA", "Maal Aaya", "Supplier in"],
              ["MAAL_BIKA", "Maal Bika", "Customer out"],
            ] as const
          ).map(([value, label, hint]) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setKind(value);
                setDraft(null);
                setDone(null);
              }}
              className={`min-h-14 rounded-2xl border px-3 py-2 text-left transition-colors ${
                kind === value
                  ? "border-[var(--color-ink)] bg-[var(--color-ink)] text-white"
                  : "border-[var(--color-border)] bg-white text-slate-700"
              }`}
            >
              <span className="block font-display text-[15px] font-semibold">{label}</span>
              <span className={`text-[12px] ${kind === value ? "text-white/70" : "text-slate-500"}`}>{hint}</span>
            </button>
          ))}
        </div>

        <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-2xl border border-dashed border-[var(--color-rule)] bg-white px-4 text-[14px] font-semibold text-[var(--color-ink)]">
          {busy ? "Reading bill…" : "Upload a bill photo"}
          <input
            ref={fileRef}
            type="file"
            accept="image/*,.pdf"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void onFile(file);
            }}
          />
        </label>
        <p className="text-[12px] text-slate-500">
          Mock extract uses the filename. Try names with “invoice” vs “sale” to see the wrong-type warning.
        </p>

        {error || localError ? (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-800" role="alert">
            {localError || error}
          </p>
        ) : null}
        {done ? (
          <p className="rounded-xl bg-emerald-50 px-3 py-2 text-[13px] text-emerald-800" role="status">
            {done}
          </p>
        ) : null}

        {draft ? (
          <article className="rounded-2xl border border-[var(--color-border)] bg-white p-4 shadow-[var(--shadow-sm)]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-500">{draft.fileName}</p>
            {draft.warnings.length > 0 ? (
              <ul className="mt-3 flex flex-col gap-2">
                {draft.warnings.map((warning) => (
                  <li
                    key={`${warning.code}-${warning.lineId ?? warning.message}`}
                    className="rounded-xl bg-amber-50 px-3 py-2 text-[13px] text-amber-950"
                  >
                    {warning.message}
                  </li>
                ))}
              </ul>
            ) : null}
            <ul className="mt-4 flex flex-col gap-3">
              {draft.lines.map((line) => (
                <li key={line.id} className="grid grid-cols-[1fr_5.5rem] items-center gap-3 border-b border-[var(--color-border)] pb-3 last:border-0">
                  <div>
                    <p className="font-display text-[14px] font-semibold text-[var(--color-ink)]">{line.name}</p>
                    <p className="text-[12px] text-slate-500">
                      {line.before} → {line.after} {line.unit}
                      {line.unknown ? " · new line" : ""}
                    </p>
                  </div>
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Qty
                    <input
                      type="number"
                      min={0}
                      value={line.quantity}
                      onChange={(event) => void updateLine(line.id, Number(event.target.value))}
                      className="mt-1 h-11 w-full rounded-xl border border-[var(--color-border)] px-2 font-mono text-[15px] text-[var(--color-ink)]"
                    />
                  </label>
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={busy}
              onClick={() => void confirm()}
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-[var(--color-accent)] px-4 font-display text-[14px] font-semibold text-white hover:bg-[#c24a0a] disabled:opacity-50"
            >
              Confirm {kind === "MAAL_AAYA" ? "Maal Aaya" : "Maal Bika"}
            </button>
          </article>
        ) : null}
      </div>
    </section>
  );
}
