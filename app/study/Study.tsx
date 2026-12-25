"use client";

import { MotionConfig, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { due, type Entry, load, save } from "../../lib/history";
import { type LanguageId, languages } from "../../lib/languages";
import Call from "./Call";
import { call, type Plan, type Session } from "./client";
import { Speaker } from "./icons";
import Saathi from "./Saathi";
import Setup, { type Choice } from "./Setup";
import TeachBack from "./TeachBack";
import { useVoice } from "./useVoice";

type Phase = "setup" | "call" | "explain";
const RESUME = "saathi.session";

export default function Study() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [session, setSession] = useState<Session | null>(null);
  const [language, setLanguage] = useState<LanguageId>("hinglish");
  const [history, setHistory] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [earned, setEarned] = useState(0);
  const [listening, setListening] = useState(false);
  const voice = useVoice();
  const { say, hush } = voice;

  // Storage is only readable in the browser, so this runs after the first render.
  useEffect(() => {
    setHistory(load());
    try {
      const saved: Session | null = JSON.parse(sessionStorage.getItem(RESUME) ?? "null");
      if (!saved) return;
      setSession(saved);
      setLanguage(saved.language);
      setPhase(Date.now() < saved.endsAt ? "call" : "explain");
    } catch {
      sessionStorage.removeItem(RESUME);
    }
  }, []);

  async function start({ topic, notes, minutes, source }: Choice) {
    setBusy(true);
    setError("");
    try {
      const plan = await call<Plan>("/api/plan", { topic, notes, language });
      const startedAt = Date.now();
      const next: Session = {
        topic: topic.trim(),
        language,
        source,
        minutes,
        plan,
        startedAt,
        endsAt: startedAt + minutes * 60_000,
      };
      try {
        sessionStorage.setItem(RESUME, JSON.stringify(next));
      } catch {
        // Without storage a refresh loses the session, but everything else works.
      }
      setSession(next);
      setEarned(0);
      setPhase(minutes ? "call" : "explain");
      window.scrollTo(0, 0);
      if (minutes) void say(plan.lines.start, language, "whisper");
      else void say(plan.question, language);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const endCall = useCallback(() => {
    if (!session) return;
    // Remember the time actually spent, also when ending early.
    const ended = { ...session, endsAt: Math.min(session.endsAt, Date.now()) };
    setSession(ended);
    try {
      sessionStorage.setItem(RESUME, JSON.stringify(ended));
    } catch {
      // See start().
    }
    setPhase("explain");
    void say(session.plan.lines.finish, session.language);
  }, [session, say]);

  function record(explained: number) {
    if (!session) return;
    const minutes = Math.round((session.endsAt - session.startedAt) / 60_000);
    setHistory(save({ topic: session.topic, at: Date.now(), minutes, explained, total: session.plan.total }));
    sessionStorage.removeItem(RESUME);
  }

  function leave() {
    hush();
    sessionStorage.removeItem(RESUME);
    setSession(null);
    setPhase("setup");
    window.scrollTo(0, 0);
  }

  return (
    <MotionConfig reducedMotion="user">
      <Saathi
        shot={phase}
        speaking={voice.speaking}
        listening={listening}
        earned={earned}
        proud={phase === "explain" && !!session && earned === session.plan.total}
        level={voice.level}
      />
      <div className={`shell ${phase}`}>
        <header>
          <p className="brand">
            <span lang="hi">साथी</span> Saathi
          </p>
          <div className="controls">
            <button className="quiet" aria-pressed={voice.muted} onClick={voice.toggleMute}>
              <Speaker off={voice.muted} /> <span>{voice.muted ? "Voice off" : "Voice on"}</span>
            </button>
            {phase === "setup" && (
              <label>
                <span>I speak</span>
                <select value={language} disabled={busy} onChange={(e) => setLanguage(e.target.value as LanguageId)}>
                  {Object.entries(languages).map(([id, l]) => (
                    <option key={id} value={id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </header>

        <motion.div
          key={phase}
          className="phase"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          {phase === "call" && session ? (
            <Call
              session={session}
              voice={voice}
              finishedSessions={history.filter((h) => h.minutes > 0).length}
              onListening={setListening}
              onEnd={endCall}
            />
          ) : phase === "explain" && session ? (
            <TeachBack
              session={session}
              voice={voice}
              onListening={setListening}
              onProgress={setEarned}
              onDone={record}
              onLeave={leave}
            />
          ) : (
            <Setup due={due(history, Date.now())} busy={busy} error={error} onStart={start} />
          )}
        </motion.div>

        <footer>The voice is AI-generated. Your study history stays in this browser.</footer>
      </div>
    </MotionConfig>
  );
}
