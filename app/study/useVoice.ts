import { useCallback, useEffect, useRef, useState } from "react";
import type { LanguageId } from "../../lib/languages";
import { call } from "./client";

export type Mood = "whisper" | "happy" | "plain";

/** Speaks lines and always shows them as a caption, so sound is never required. */
export function useVoice() {
  const [line, setLine] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);
  const turn = useRef(0);
  const mute = useRef(false);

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
        next.onended = () => mine === turn.current && setSpeaking(false);
        await next.play();
        if (mine === turn.current) setSpeaking(true);
      } catch {
        // The caption is already on screen.
      }
    },
    [hush],
  );

  const toggleMute = useCallback(() => {
    mute.current = !mute.current;
    setMuted(mute.current);
    if (mute.current) hush();
  }, [hush]);

  useEffect(() => hush, [hush]);

  return { line, speaking, muted, say, hush, toggleMute };
}

export type Voice = ReturnType<typeof useVoice>;
