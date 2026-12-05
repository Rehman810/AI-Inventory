"use client";

import { ArrowDownLeft, ArrowUpRight, Camera, LoaderCircle, Package } from "lucide-react";
import { useRef, useState } from "react";
import type { BillDraft, BillKind } from "@/lib/types";
import { useShop } from "./shop-provider";

const KINDS: ReadonlyArray<{ value: BillKind; label: string; hint: string }> = [
  { value: "MAAL_AAYA", label: "Maal Aaya", hint: "Supplier delivery in" },
  { value: "MAAL_BIKA", label: "Maal Bika", hint: "Customer sale out" },
];

function stepState(step: 1 | 2 | 3, hasDraft: boolean) {
  if (step === 1) return "is-done";
  if (step === 2) return hasDraft ? "is-done" : "is-current";
  return hasDraft ? "is-current" : "";
}

export function BillPanel() {
  const { extractBill, previewBill, confirmBill, error } = useShop();
  const [kind, setKind] = useState<BillKind>("MAAL_AAYA");
  const [draft, setDraft] = useState<BillDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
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
      setDragOver(false);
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

  const kindMeta = KINDS.find((row) => row.value === kind)!;

  return (
    <section className="bill-canvas">
      <div className="bill-inner">
        <header className="dash-head">
          <div className="min-w-0">
            <p className="dash-kicker">
              <Package size={14} aria-hidden />
              Bill scan
            </p>
            <h1 className="dash-title">Check the lines, then confirm</h1>
            <p className="dash-sub">
              Pick in or out, upload the bill photo, fix quantities if needed, then write it to stock.
            </p>
          </div>
        </header>

        <div className="bill-steps" aria-label="Bill flow">
          <span className={`bill-step ${stepState(1, Boolean(draft))}`}>
            <span className="bill-step-num">1</span>
            Type
          </span>
          <span className={`bill-step ${stepState(2, Boolean(draft))}`}>
            <span className="bill-step-num">2</span>
            Upload
          </span>
          <span className={`bill-step ${stepState(3, Boolean(draft))}`}>
            <span className="bill-step-num">3</span>
            Confirm
          </span>
        </div>

        <div className="bill-kind" role="tablist" aria-label="Bill type">
          {KINDS.map((row) => {
            const active = kind === row.value;
            const Icon = row.value === "MAAL_AAYA" ? ArrowDownLeft : ArrowUpRight;
            return (
              <button
                key={row.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setKind(row.value);
                  setDraft(null);
                  setDone(null);
                  if (fileRef.current) fileRef.current.value = "";
                }}
                className={`bill-kind-btn ${active ? "is-active" : ""}`}
              >
                <span className="bill-kind-label">
                  <Icon size={16} aria-hidden />
                  {row.label}
                </span>
                <span className="bill-kind-hint">{row.hint}</span>
              </button>
            );
          })}
        </div>

        <label
          className={`bill-drop ${busy ? "is-busy" : ""} ${dragOver ? "border-[var(--color-ink)] bg-white" : ""}`}
          onDragEnter={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            const file = event.dataTransfer.files?.[0];
            if (file) void onFile(file);
          }}
        >
          <span className="bill-drop-icon" aria-hidden>
            {busy ? <LoaderCircle size={22} className="animate-spin" /> : <Camera size={22} />}
          </span>
          <span className="bill-drop-title">{busy ? "Reading bill…" : "Upload bill photo"}</span>
          <span className="bill-drop-sub">
            {busy
              ? "Hang on — pulling lines from the image."
              : `Tap to choose a photo or PDF for ${kindMeta.label.toLowerCase()}.`}
          </span>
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

        <p className="bill-footnote">
          Demo mode reads the filename. Try “invoice” vs “sale” in the name to see a type warning.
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
          <article className="bill-card">
            <div className="bill-card-head">
              <p className="bill-card-file">{draft.fileName}</p>
              <span className="bill-card-tag">{draft.kind === "MAAL_AAYA" ? "Supplier in" : "Sale out"}</span>
            </div>
            {draft.warnings.length > 0 ? (
              <ul className="flex flex-col gap-2 px-4 pt-3">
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
            <ul>
              {draft.lines.map((line) => (
                <li key={line.id} className="bill-line">
                  <div>
                    <p className="font-display text-[14px] font-semibold text-[var(--color-ink)]">{line.name}</p>
                    <p className="text-[12px] text-slate-500">
                      {line.before} → {line.after} {line.unit}
                      {line.unknown ? " · new line" : ""}
                    </p>
                  </div>
                  <label className="bill-line-qty">
                    Qty
                    <input
                      type="number"
                      min={0}
                      value={line.quantity}
                      onChange={(event) => void updateLine(line.id, Number(event.target.value))}
                    />
                  </label>
                </li>
              ))}
            </ul>
            <div className="bill-confirm-wrap">
              <button type="button" disabled={busy} onClick={() => void confirm()} className="bill-confirm">
                {busy ? "Writing…" : `Confirm ${kind === "MAAL_AAYA" ? "Maal Aaya" : "Maal Bika"}`}
              </button>
            </div>
          </article>
        ) : null}
      </div>
    </section>
  );
}