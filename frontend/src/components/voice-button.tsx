"use client";

import { LoaderCircle, Mic, Square } from "lucide-react";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { normalizeSpeech } from "@/lib/roman-urdu";

type SpeechRec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
};

function getRecorderMime() {
  if (typeof MediaRecorder === "undefined") return "";
  const types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  return types.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

function speechCtor() {
  if (typeof window === "undefined") return undefined;
  return window.SpeechRecognition || window.webkitSpeechRecognition;
}

export type VoiceButtonHandle = {
  stopIfRecording: () => void;
};

export const VoiceButton = forwardRef<
  VoiceButtonHandle,
  {
    disabled?: boolean;
    lang?: string;
    variant?: "solid" | "inline";
    buttonId?: string;
    onTranscript?: (text: string) => void;
    onCapture: (audio: Blob | null, mimeType: string, transcript?: string) => void;
    onLive?: (live: boolean) => void;
  }
>(function VoiceButton(
  {
    disabled,
    lang = "hi-IN",
    variant = "solid",
    buttonId,
    onTranscript,
    onCapture,
    onLive,
  },
  ref,
) {
  const [recording, setRecording] = useState(false);
  const [pending, setPending] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const speechRef = useRef<SpeechRec | null>(null);
  const transcriptRef = useRef("");
  const timerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const captureRef = useRef(onCapture);
  const liveRef = useRef(onTranscript);
  const onLiveRef = useRef(onLive);
  const langRef = useRef(lang);
  const recordingRef = useRef(false);
  const stopRef = useRef<() => void>(() => {});
  captureRef.current = onCapture;
  liveRef.current = onTranscript;
  onLiveRef.current = onLive;
  langRef.current = lang;
  recordingRef.current = recording;

  function setLive(next: boolean) {
    setRecording(next);
    onLiveRef.current?.(next);
  }

  useEffect(() => {
    return () => {
      speechRef.current?.stop();
      stopTracks();
    };
  }, []);

  function stopTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
  }

  function finish(blob: Blob | null, type: string) {
    if (finishedRef.current) return;
    finishedRef.current = true;
    stopTracks();
    setLive(false);
    setPending(false);
    const transcript = transcriptRef.current.trim() || undefined;
    captureRef.current(blob && blob.size > 0 ? blob : null, type, transcript);
  }

  function attachSpeech(language = langRef.current) {
    const Ctor = speechCtor();
    if (!Ctor) return;
    try {
      const rec = new Ctor() as SpeechRec;
      rec.lang = language;
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event) => {
        let text = "";
        for (let i = 0; i < event.results.length; i += 1) {
          const row = event.results[i];
          text += `${row[0]?.transcript ?? ""} `;
        }
        const spoken = normalizeSpeech(text);
        transcriptRef.current = spoken;
        liveRef.current?.(spoken);
      };
      rec.onerror = (event) => {
        if (event.error === "language-not-supported" && language !== "en-US") {
          speechRef.current = null;
          attachSpeech("en-US");
        }
      };
      rec.start();
      speechRef.current = rec;
    } catch {
      /* Chromium STT is optional */
    }
  }

  async function start() {
    if (pending || recording || disabled) return;
    setMicError(null);
    setPending(true);
    transcriptRef.current = "";
    finishedRef.current = false;
    chunksRef.current = [];

    try {
      if (!window.isSecureContext) {
        throw new Error("Microphone needs http://localhost or HTTPS.");
      }

      const stream = await Promise.race([
        navigator.mediaDevices.getUserMedia({ audio: true }),
        new Promise<MediaStream>((_, reject) => {
          window.setTimeout(() => reject(new Error("Microphone timed out.")), 8000);
        }),
      ]);
      streamRef.current = stream;

      if (typeof MediaRecorder !== "undefined") {
        const mimeType = getRecorderMime();
        const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
        recorder.ondataavailable = (event) => {
          if (event.data.size) chunksRef.current.push(event.data);
        };
        recorder.onstop = () => {
          const type = recorder.mimeType || mimeType || "audio/webm";
          finish(new Blob(chunksRef.current, { type }), type);
        };
        mediaRef.current = recorder;
        recorder.start(250);
      }

      attachSpeech();
      setLive(true);
      setSeconds(0);
      timerRef.current = window.setInterval(() => setSeconds((n) => n + 1), 1000);
    } catch (error) {
      stopTracks();
      setLive(false);
      const message =
        error instanceof Error && error.message.includes("localhost")
          ? error.message
          : "Allow the microphone, then tap again. You can also type the line.";
      setMicError(message);
    } finally {
      setPending(false);
    }
  }

  function stop() {
    speechRef.current?.stop();
    speechRef.current = null;
    if (mediaRef.current && mediaRef.current.state === "recording") {
      mediaRef.current.stop();
      mediaRef.current = null;
      return;
    }
    finish(null, "audio/webm");
  }

  stopRef.current = stop;

  useImperativeHandle(ref, () => ({
    stopIfRecording: () => {
      if (recordingRef.current) stopRef.current();
    },
  }));

  return (
    <div className="relative">
      <button
        type="button"
        aria-pressed={recording}
        aria-label={recording ? "Stop recording" : "Record a voice note"}
        disabled={disabled || pending}
        onClick={recording ? stop : start}
        id={buttonId}
        className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-full transition-[background-color,box-shadow,color] duration-200 ${
          recording
            ? "bg-[var(--color-destructive)] text-white shadow-[0_0_0_4px_rgba(220,38,38,0.16)]"
            : variant === "inline"
              ? "bg-transparent text-slate-500 hover:bg-slate-100 hover:text-[var(--color-ink)]"
              : "bg-[#eef3f9] text-[var(--color-ink)] hover:bg-[#dfe8f4]"
        } disabled:opacity-50`}
      >
        {pending ? (
          <LoaderCircle size={18} className="animate-spin" />
        ) : recording ? (
          <Square size={16} fill="currentColor" />
        ) : (
          <Mic size={18} />
        )}
        {recording ? (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full border border-red-200"
            style={{ animation: "pulse-ring 1.1s ease-out infinite" }}
          />
        ) : null}
      </button>
      {recording ? (
        <span className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--color-ink)] px-2 py-0.5 font-mono text-[11px] text-white">
          Listening 0:{String(seconds).padStart(2, "0")}
        </span>
      ) : null}
      {micError ? (
        <p
          className="absolute bottom-14 right-0 z-10 w-56 rounded-xl bg-red-50 px-3 py-2 text-[12px] leading-5 text-red-800 shadow-[var(--shadow-md)]"
          role="alert"
        >
          {micError}
        </p>
      ) : null}
    </div>
  );
});

declare global {
  interface Window {
    SpeechRecognition?: new () => unknown;
    webkitSpeechRecognition?: new () => unknown;
  }
}
