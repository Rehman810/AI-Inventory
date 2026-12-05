"use client";

import { Camera, Minus, Package, Plus, ScanLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { stockTone } from "@/lib/analytics";
import type { InventoryItem } from "@/lib/types";
import { useShop } from "./shop-provider";

const DEMO_CODES: ReadonlyArray<{ label: string; code: string }> = [
  { label: "Pepsi", code: "6281001763204" },
  { label: "Aquafina", code: "90410268" },
  { label: "Atta", code: "8901030865420" },
  { label: "Oil", code: "6281007021458" },
  { label: "Red Bull", code: "90162602" },
];

type Detector = {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
};

export function ScanPanel() {
  const { scanBarcode, adjustItem, inventory } = useShop();
  const [code, setCode] = useState("");
  const [hit, setHit] = useState<InventoryItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [looking, setLooking] = useState(false);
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
    setLooking(true);
    setError(null);
    try {
      const item = await scanBarcode(next);
      setHit(item);
      setCode(next);
    } catch (err) {
      setHit(null);
      setError(err instanceof Error ? err.message : "No match on the shelf.");
    } finally {
      setLooking(false);
    }
  }

  async function startCamera() {
    setError(null);
    const DetectorCtor = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => Detector })
      .BarcodeDetector;
    if (!DetectorCtor) {
      setError("This browser has no barcode camera. Type a code below — try Pepsi’s demo chip.");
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

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOn(false);
  }

  const live = hit ? (inventory.find((row) => row.id === hit.id) ?? hit) : null;
  const tone = live ? stockTone(live.quantity) : null;
  const accent = live?.accent ?? "#16325a";

  return (
    <section className="scan-canvas">
      <div className="scan-inner">
        <header className="dash-head">
          <div className="min-w-0">
            <p className="dash-kicker">
              <ScanLine size={14} aria-hidden />
              Barcode
            </p>
            <h1 className="dash-title">Look up a line, then tap +/−</h1>
            <p className="dash-sub">Type the code on the pack or scan with the camera. Adjust qty without leaving the desk.</p>
          </div>
        </header>

        <form
          className="scan-form"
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
            className="scan-input"
            inputMode="numeric"
            autoComplete="off"
          />
          <button type="submit" disabled={looking} className="scan-find">
            {looking ? "Finding…" : "Find"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => (cameraOn ? stopCamera() : void startCamera())}
          className={`scan-camera ${cameraOn ? "is-live" : ""}`}
        >
          <Camera size={18} aria-hidden />
          {cameraOn ? "Stop camera" : "Open camera"}
        </button>

        <video ref={videoRef} className={`scan-video ${cameraOn ? "is-on" : ""}`} muted playsInline />

        <div className="scan-demos">
          <p className="scan-demos-label">Demo codes</p>
          <div className="scan-demo-chips">
            {DEMO_CODES.map((row) => (
              <button
                key={row.code}
                type="button"
                onClick={() => void lookup(row.code)}
                className="scan-demo-chip"
              >
                <span>{row.label}</span>
                <span className="font-mono text-[11px] text-slate-500">{row.code}</span>
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-800" role="alert">
            {error}
          </p>
        ) : null}

        {live && tone ? (
          <article className="scan-hit">
            <div className="scan-hit-head">
              <span className="stock-swatch" style={{ background: accent }} aria-hidden>
                <Package size={18} strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <p className="font-display text-[17px] font-semibold text-[var(--color-ink)]">{live.name}</p>
                <p className="mt-0.5 font-mono text-[12px] text-slate-500">{live.barcode || code}</p>
              </div>
              <p className={`stock-qty-badge is-${tone}`}>
                {live.quantity.toLocaleString("en-US")}
                <span>{live.unit}</span>
              </p>
            </div>
            <div className="scan-hit-actions">
              <button
                type="button"
                onClick={() => void adjustItem(live.id, -1)}
                className="scan-adjust is-minus"
              >
                <Minus size={18} aria-hidden />
                Minus 1
              </button>
              <button
                type="button"
                onClick={() => void adjustItem(live.id, 1)}
                className="scan-adjust is-plus"
              >
                <Plus size={18} aria-hidden />
                Plus 1
              </button>
            </div>
          </article>
        ) : null}
      </div>
    </section>
  );
}