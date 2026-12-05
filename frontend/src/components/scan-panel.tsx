"use client";

import { useEffect, useRef, useState } from "react";
import type { InventoryItem } from "@/lib/types";
import { useShop } from "./shop-provider";

type Detector = {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
};

export function ScanPanel() {
  const { scanBarcode, adjustItem, inventory } = useShop();
  const [code, setCode] = useState("");
  const [hit, setHit] = useState<InventoryItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function lookup(value: string) {
    const next = value.trim();
    if (!next) return;
    setError(null);
    try {
      const item = await scanBarcode(next);
      setHit(item);
    } catch (err) {
      setHit(null);
      setError(err instanceof Error ? err.message : "No match.");
    }
  }

  async function startCamera() {
    setError(null);
    const DetectorCtor = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => Detector })
      .BarcodeDetector;
    if (!DetectorCtor) {
      setError("This browser has no barcode camera. Type a code instead — try 6281001763204.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraOn(true);
      const detector = new DetectorCtor({ formats: ["ean_13", "ean_8", "code_128", "upc_a"] });
      const tick = async () => {
        if (!videoRef.current || !streamRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          const raw = codes[0]?.rawValue;
          if (raw) {
            setCode(raw);
            await lookup(raw);
            stream.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
            setCameraOn(false);
            return;
          }
        } catch {
          /* keep scanning */
        }
        requestAnimationFrame(() => void tick());
      };
      requestAnimationFrame(() => void tick());
    } catch {
      setError("Camera blocked. Type the barcode instead.");
    }
  }

  const live = hit ? inventory.find((row) => row.id === hit.id) ?? hit : null;

  return (
    <section className="min-h-0 flex-1 overflow-y-auto bg-[linear-gradient(180deg,#fffdf8_0%,#f4f1ea_100%)]">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-5">
        <header>
          <h2 className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Barcode
          </h2>
          <p className="mt-1 font-display text-[22px] font-semibold text-[var(--color-ink)]">
            Look up a line, then tap +/−
          </p>
        </header>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void lookup(code);
          }}
        >
          <label className="sr-only" htmlFor="barcode">
            Barcode
          </label>
          <input
            id="barcode"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="6281001763204"
            className="h-12 min-w-0 flex-1 rounded-2xl border border-[var(--color-border)] bg-white px-4 font-mono text-[15px]"
          />
          <button
            type="submit"
            className="h-12 rounded-2xl bg-[var(--color-ink)] px-4 font-display text-[14px] font-semibold text-white"
          >
            Find
          </button>
        </form>
        <button
          type="button"
          onClick={() => void startCamera()}
          className="min-h-12 rounded-2xl border border-[var(--color-border)] bg-white font-semibold text-[var(--color-ink)]"
        >
          {cameraOn ? "Scanning…" : "Open camera"}
        </button>
        <video ref={videoRef} className={`w-full rounded-2xl ${cameraOn ? "block" : "hidden"}`} muted playsInline />
        {error ? (
          <p className="text-[13px] text-red-700" role="alert">
            {error}
          </p>
        ) : null}
        <p className="text-[12px] text-slate-500">
          Demo codes: Pepsi 6281001763204 · Aquafina 90410268 · Atta 8901030865420 · Oil 6281007021458 · Red Bull 90162602
        </p>
        {live ? (
          <article className="rounded-2xl border border-[var(--color-border)] bg-white p-4 shadow-[var(--shadow-sm)]">
            <p className="font-display text-[18px] font-semibold text-[var(--color-ink)]">{live.name}</p>
            <p className="mt-1 font-mono text-[28px] font-semibold">
              {live.quantity}
              <span className="ml-2 text-[12px] uppercase tracking-wider text-slate-500">{live.unit}</span>
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void adjustItem(live.id, -1)}
                className="min-h-12 rounded-xl bg-[#fff4ec] font-semibold text-[var(--color-accent)]"
              >
                Minus
              </button>
              <button
                type="button"
                onClick={() => void adjustItem(live.id, 1)}
                className="min-h-12 rounded-xl bg-[var(--color-ink)] font-semibold text-white"
              >
                Plus
              </button>
            </div>
          </article>
        ) : null}
      </div>
    </section>
  );
}
