import { useCallback, useEffect, useRef, useState } from "react";
import type { LanguageId } from "../../lib/languages";
import { call } from "./client";

export type Mood = "whisper" | "happy" | "plain";

const STEP = 0.05;

/** Loudness of a clip every 50 ms, so the beak can move with the voice. */
async function loudness(audio: string): Promise<number[]> {
  const data = await fetch(audio).then((r) => r.arrayBuffer());
  const clip = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(data);
  const samples = clip.getChannelData(0);
  const size = Math.floor(clip.sampleRate * STEP);
  return Array.from({ length: Math.ceil(samples.length / size) }, (_, i) => {
    let peak = 0;
    for (let j = i * size; j < Math.min(samples.length, (i + 1) * size); j += 4) peak = Math.max(peak, Math.abs(samples[j]));
    return Math.min(1, peak * 1.6);
  });
}

/** Speaks lines and always shows them as a caption, so sound is never required. */
export function useVoice() {
  const [line, setLine] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);
  const turn = useRef(0);
  const mute = useRef(false);
  const waves = useRef<number[]>([]);

  const hush = useCallback(() => {
    turn.current++;
    player.current?.pause();
    setSpeaking(false);
  }, []);

  const say = useCallback(
    async (text: string, language: LanguageId, mood: Mood = "plain") => {
      hush();
      setLine(text);
      if (!text || mute.current) return;
      const mine = turn.current;
      try {
        const { audio } = await call<{ audio: string }>("/api/tts", { text: text.slice(0, 600), language, mood });
        if (mine !== turn.current) return;
        const next = new Audio(audio);
        player.current = next;
        waves.current = [];
        loudness(audio).then(
          (w) => mine === turn.current && (waves.current = w),
          () => {}, // Only the movement is lost.
        );
        next.onended = () => mine === turn.current && setSpeaking(false);
        await next.play();
        if (mine === turn.current) setSpeaking(true);
      } catch {
        // The caption is already on screen.
      }
    },
    [hush],
  );

  const level = useCallback(() => waves.current[Math.floor((player.current?.currentTime ?? 0) / STEP)] ?? 0, []);

  const toggleMute = useCallback(() => {
    mute.current = !mute.current;
    setMuted(mute.current);
    if (mute.current) hush();
  }, [hush]);

  useEffect(() => hush, [hush]);

  return { line, speaking, muted, level, say, hush, toggleMute };
}

export type Voice = ReturnType<typeof useVoice>;
