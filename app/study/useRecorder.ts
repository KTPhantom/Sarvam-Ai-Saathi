import { useEffect, useRef, useState } from "react";
import type { LanguageId } from "../../lib/languages";
import { call } from "./client";

// The speech-to-text endpoint accepts at most 30 seconds.
const LIMIT_SECONDS = 29;

type Options = {
  language: LanguageId;
  onStart: () => void;
  onText: (text: string) => void;
  onError: (message: string) => void;
};

export function useRecorder({ language, onStart, onText, onError }: Options) {
  const [state, setState] = useState<"idle" | "recording" | "writing">("idle");
  const [left, setLeft] = useState(LIMIT_SECONDS);
  const recorder = useRef<MediaRecorder | null>(null);
  const meter = useRef<HTMLDivElement | null>(null);
  const gone = useRef(false);

  useEffect(() => {
    if (state !== "recording") return;
    const started = Date.now();
    const tick = setInterval(() => {
      const remaining = LIMIT_SECONDS - Math.floor((Date.now() - started) / 1000);
      setLeft(Math.max(0, remaining));
      if (remaining <= 0 && recorder.current?.state === "recording") recorder.current.stop();
    }, 250);
    return () => clearInterval(tick);
  }, [state]);

  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      if (recorder.current?.state === "recording") recorder.current.stop();
    };
  }, []);

  // Drives the ring and bars around the button, so the learner can see they are being heard.
  function listen(stream: MediaStream) {
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    let frame = 0;
    const draw = () => {
      analyser.getByteTimeDomainData(samples);
      const peak = samples.reduce((max, s) => Math.max(max, Math.abs(s - 128)), 0);
      meter.current?.style.setProperty("--level", Math.min(1, peak / 64).toFixed(2));
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      meter.current?.style.removeProperty("--level");
      void context.close();
    };
  }

  async function toggle() {
    if (state === "recording") {
      recorder.current?.stop();
      return;
    }
    if (state !== "idle") return;
    onStart();
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      onError("The microphone is not available. You can type instead.");
      return;
    }
    if (gone.current) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream);
    const stopMeter = listen(stream);
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = async () => {
      stopMeter();
      stream.getTracks().forEach((t) => t.stop());
      if (gone.current) return;
      setState("writing");
      try {
        const form = new FormData();
        form.append("audio", new Blob(chunks, { type: rec.mimeType }));
        form.append("language", language);
        const { transcript } = await call<{ transcript: string }>("/api/stt", form);
        if (gone.current) return;
        if (transcript.trim()) onText(transcript.trim());
        else onError("No words came through. Try again, a little closer to the mic.");
      } catch (e) {
        if (!gone.current) onError((e as Error).message);
      } finally {
        setState("idle");
      }
    };
    recorder.current = rec;
    rec.start();
    setLeft(LIMIT_SECONDS);
    setState("recording");
  }

  return { state, left, toggle, meter };
}
