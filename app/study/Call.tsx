import { type CSSProperties, useEffect, useRef, useState } from "react";
import { htmlLang } from "../../lib/languages";
import { clock, shouldSpeakHalfway, shouldWelcome } from "../../lib/presence";
import Caption from "./Caption";
import { call, type Session } from "./client";
import Speak from "./Speak";
import { useRecorder } from "./useRecorder";
import type { Voice } from "./useVoice";

type Props = {
  session: Session;
  voice: Voice;
  finishedSessions: number;
  onListening: (on: boolean) => void;
  onEnd: () => void;
};

export default function Call({ session, voice, finishedSessions, onListening, onEnd }: Props) {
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
  const listening = recorder.state === "recording";
  useEffect(() => onListening(listening), [listening, onListening]);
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

  const status = listening
    ? `Listening, ${recorder.left} seconds left. Tap to stop.`
    : talking
      ? "One moment…"
      : "Stuck? Tap and ask me.";
  const left = clock(endsAt - now);
  const [min, sec] = left.split(":");
  const passed = Math.min(1, Math.max(0, (now - startedAt) / (endsAt - startedAt)));

  return (
    <main className="call" style={{ "--passed": passed } as CSSProperties}>
      <p className="topic">{session.topic}</p>
      <p className="time sr" role="timer">
        {left}
      </p>
      {/* The parrot sits where the colon would be. */}
      <div className="clock" aria-hidden="true">
        <i className="sun" />
        <Digits value={min.padStart(2, "0")} />
        <div className="stage" data-stage="" />
        <Digits value={sec} />
      </div>
      <div className="desk">
        <Caption line={voice.line} lang={htmlLang(language)} />
        <Speak recorder={recorder} label="Ask a doubt" busy={thinking}>
          {status}
        </Speak>
        <button className="ready" disabled={talking} onClick={onEnd}>
          I&apos;m ready to explain
        </button>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}

/** Each digit has its own fixed box, so the clock does not wobble. */
function Digits({ value }: { value: string }) {
  return (
    <span className="digits">
      {[...value].map((d, i) => (
        <b key={i}>{d}</b>
      ))}
    </span>
  );
}
