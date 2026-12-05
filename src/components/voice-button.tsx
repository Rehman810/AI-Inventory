"use client";

import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type SpeechRec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  start: () => void;
  stop: () => void;
};

function getRecorderMime() {
  const types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  return types.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

export function VoiceButton({
  disabled,
  onCapture,
}: {
  disabled?: boolean;
  onCapture: (audio: Blob, mimeType: string, transcript?: string) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const speechRef = useRef<SpeechRec | null>(null);
  const transcriptRef = useRef("");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => stopTracks();
  }, []);

  function stopTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (timerRef.current) window.clearInterval(timerRef.current);
  }

  async function start() {
    setMicError(null);
    transcriptRef.current = "";
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = getRecorderMime();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const type = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        onCapture(blob, type, transcriptRef.current.trim() || undefined);
        stopTracks();
      };
      mediaRef.current = recorder;
      recorder.start();
      setRecording(true);
      setSeconds(0);
      timerRef.current = window.setInterval(() => setSeconds((n) => n + 1), 1000);

      const SpeechCtor =
        typeof window !== "undefined"
          ? window.SpeechRecognition || window.webkitSpeechRecognition
          : undefined;
      if (SpeechCtor) {
        const rec = new SpeechCtor() as SpeechRec;
        rec.lang = "en-US";
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (event) => {
          const last = event.results[event.results.length - 1];
          transcriptRef.current = last[0]?.transcript ?? "";
        };
        rec.start();
        speechRef.current = rec;
      }
    } catch {
      setMicError("Microphone permission is needed to send voice notes.");
    }
  }

  function stop() {
    speechRef.current?.stop();
    speechRef.current = null;
    if (mediaRef.current?.state === "recording") mediaRef.current.stop();
    setRecording(false);
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-pressed={recording}
        aria-label={recording ? "Stop recording" : "Record a voice note"}
        disabled={disabled}
        onClick={recording ? stop : start}
        className={`relative grid h-12 w-12 place-items-center rounded-sm transition-colors duration-200 ${
          recording
            ? "bg-[var(--color-destructive)] text-white"
            : "bg-[var(--color-ink)] text-white hover:bg-[#1b3a66]"
        } disabled:opacity-50`}
      >
        {recording ? <Square size={16} /> : <Mic size={18} />}
        {recording ? (
          <span
            aria-hidden
            className="absolute inset-0 rounded-sm border border-red-300"
            style={{ animation: "pulse-ring 1.1s ease-out infinite" }}
          />
        ) : null}
      </button>
      {recording ? (
        <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-sm bg-[var(--color-ink)] px-2 py-0.5 font-mono text-[11px] text-white">
          0:{String(seconds).padStart(2, "0")}
        </span>
      ) : null}
      {micError ? (
        <p className="absolute bottom-14 right-0 w-52 rounded-sm bg-red-50 px-2 py-1 text-[12px] text-red-800" role="alert">
          {micError}
        </p>
      ) : null}
    </div>
  );
}

declare global {
  interface Window {
    SpeechRecognition?: new () => unknown;
    webkitSpeechRecognition?: new () => unknown;
  }
}
