import { useEffect, useRef, useState } from "react";
import { clock, shouldSpeakHalfway, shouldWelcome } from "../../lib/presence";
import { call, type Session } from "./client";
import { Mic, Stop } from "./icons";
import Partner from "./Partner";
import { useRecorder } from "./useRecorder";
import type { Voice } from "./useVoice";

type Props = {
  session: Session;
  voice: Voice;
  finishedSessions: number;
  onEnd: () => void;
};

export default function Call({ session, voice, finishedSessions, onEnd }: Props) {
  const { plan, language, source, startedAt, endsAt } = session;
  const [now, setNow] = useState(() => Date.now());
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState("");
  const halfway = useRef(false);
  const spokeAt = useRef(startedAt);
  const { say, hush } = voice;

  const recorder = useRecorder({
    language,
    onStart: () => {
      setError("");
      hush();
    },
    onError: setError,
    onText: async (text) => {
      setThinking(true);
      try {
        const { reply } = await call<{ reply: string }>("/api/doubt", { sealed: plan.sealed, text, language });
        spokeAt.current = Date.now();
        void say(reply, language);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setThinking(false);
      }
    },
  });
  const talking = recorder.state !== "idle" || thinking;

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    document.title = `${clock(endsAt - now)} · Saathi`;
    // Let a doubt finish before ending the session.
    if (now >= endsAt && !talking) {
      onEnd();
      return;
    }
    const progress = (now - startedAt) / (endsAt - startedAt);
    if (!talking && shouldSpeakHalfway(progress, halfway.current, finishedSessions)) {
      halfway.current = true;
      spokeAt.current = now;
      void say(plan.lines.halfway, language, "whisper");
    }
  }, [now, talking, startedAt, endsAt, finishedSessions, plan, language, say, onEnd]);

  useEffect(() => () => void (document.title = "Saathi"), []);

  useEffect(() => {
    let leftAt = 0;
    const onChange = () => {
      const time = Date.now();
      if (document.hidden) {
        leftAt = time;
        return;
      }
      const moment = { source, awayMs: leftAt ? time - leftAt : 0, sinceSpokeMs: time - spokeAt.current };
      if (time < endsAt && shouldWelcome(moment)) {
        spokeAt.current = time;
        void say(plan.lines.welcome, language);
      }
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [source, endsAt, plan, language, say]);

  const status =
    recorder.state === "recording"
      ? `Listening, ${recorder.left} seconds left. Tap to stop.`
      : talking
        ? "One moment…"
        : "Stuck? Tap and ask me.";

  return (
    <main className="call">
      <p className="topic">{session.topic}</p>
      <p className="time" role="timer">
        {clock(endsAt - now)}
      </p>
      <Partner speaking={voice.speaking} line={voice.line} />

      <div className="speak">
        <button
          ref={recorder.button}
          className={recorder.state === "recording" ? "mic live" : "mic"}
          disabled={recorder.state === "writing" || thinking}
          onClick={recorder.toggle}
          aria-label={recorder.state === "recording" ? "Stop recording" : "Ask a doubt"}
        >
          {recorder.state === "recording" ? <Stop /> : <Mic />}
        </button>
        <p role="status">{status}</p>
        <button className="quiet" disabled={talking} onClick={onEnd}>
          I&apos;m ready to explain
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </main>
  );
}
