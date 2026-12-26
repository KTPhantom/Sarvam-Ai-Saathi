import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { htmlLang } from "../../lib/languages";
import { MAX_ANSWER, MAX_ATTEMPTS } from "../../lib/score";
import Chillies from "./Chillies";
import { call, type Reply, type Session } from "./client";
import { Check, Speaker } from "./icons";
import Speak from "./Speak";
import { useRecorder } from "./useRecorder";
import type { Voice } from "./useVoice";

type Turn = { said: string; reply: Reply };

type Props = {
  session: Session;
  voice: Voice;
  onListening: (on: boolean) => void;
  onProgress: (earned: number) => void;
  onDone: (explained: number) => void;
  onLeave: () => void;
};

export default function TeachBack({ session, voice, onListening, onProgress, onDone, onLeave }: Props) {
  const { plan, language } = session;
  const [answer, setAnswer] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [english, setEnglish] = useState<string[]>([]);
  const [inEnglish, setInEnglish] = useState(false);
  const [translating, setTranslating] = useState(false);

  const recorder = useRecorder({
    language,
    topic: session.topic,
    onStart: () => {
      setError("");
      voice.hush();
    },
    onText: (text) => setAnswer((old) => (old.trim() ? `${old.trim()} ${text}` : text).slice(0, MAX_ANSWER)),
    onError: setError,
  });

  const listening = recorder.state === "recording";
  useEffect(() => onListening(listening), [listening, onListening]);

  const last = turns.at(-1)?.reply;
  const covered = last?.covered ?? [];
  const done = !!last && (last.passed || last.revealed);
  const locked = checking || recorder.state !== "idle";

  async function submit() {
    if (locked || !answer.trim()) return;
    setError("");
    setChecking(true);
    try {
      const reply = await call<Reply>("/api/coach", {
        sealed: plan.sealed,
        language,
        answer,
        covered,
        attempt: turns.length + 1,
      });
      setTurns([...turns, { said: answer, reply }]);
      setAnswer("");
      onProgress(reply.covered.length);
      if (reply.passed || reply.revealed) onDone(reply.covered.length);
      void voice.say([reply.feedback, reply.hint].filter(Boolean).join(" "), language, reply.passed ? "happy" : "plain");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setChecking(false);
    }
  }

  async function toggleEnglish() {
    if (inEnglish || english.length) return setInEnglish(!inEnglish);
    if (!last) return;
    setError("");
    setTranslating(true);
    try {
      const { texts } = await call<{ texts: string[] }>("/api/translate", {
        texts: [last.answer, ...last.points],
        language,
      });
      setEnglish(texts);
      setInEnglish(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setTranslating(false);
    }
  }

  const lang = htmlLang(language);
  const status =
    recorder.state === "recording"
      ? `Listening, ${recorder.left} left. Tap to stop.`
      : recorder.state === "writing"
        ? "Writing down what you said…"
        : checking
          ? "Thinking about what you said…"
          : "Book closed? Teach me in your own words.";

  return (
    <main className="lesson">
      <aside>
        <div className="stage" data-stage="" />
        <Chillies earned={covered.length} total={plan.total} />
      </aside>
      <div className="page">
        <div className="ask">
          <p className="topic">{session.topic}</p>
          <h1 className="question" lang={lang}>{plan.question}</h1>
          <button className="quiet" disabled={locked} onClick={() => voice.say(plan.question, language)}>
            <Speaker /> Hear the question
          </button>
        </div>

        <ol className="turns" aria-live="polite" lang={lang}>
          {turns.map(({ said, reply }, i) => (
            <motion.li key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
              <p className="said">{said}</p>
              <p>{reply.feedback}</p>
              {reply.hint && <p className="hint">{reply.hint}</p>}
            </motion.li>
          ))}
        </ol>

        {done ? (
          <motion.section className="verdict" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
            <h2>{last.passed ? "I get it now. You explained all of it." : "Here is the rest of it."}</h2>
            <p lang={inEnglish ? "en" : lang}>{inEnglish ? english[0] : last.answer}</p>
            <ul className="ideas">
              {last.points.map((point, i) => {
                const mine = covered.includes(i + 1);
                return (
                  <motion.li
                    key={i}
                    className={mine ? "mine" : ""}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.25 + i * 0.14 }}
                  >
                    {mine && <Check />}
                    <span>
                      <span lang={inEnglish ? "en" : lang}>{inEnglish ? english[i + 1] : point}</span> <em>{mine ? "You explained this" : "Shown to you"}</em>
                    </span>
                  </motion.li>
                );
              })}
            </ul>
            <div className="actions">
              <button className="primary" onClick={onLeave}>
                Finish
              </button>
              {language !== "english" && (
                <button className="quiet" disabled={translating} onClick={toggleEnglish}>
                  {translating ? "Translating…" : inEnglish ? "Show it in my language" : "Exam in English? See it in English"}
                </button>
              )}
            </div>
          </motion.section>
        ) : (
          <section>
            <Speak recorder={recorder} label="Speak your answer" busy={checking}>
              {status}
            </Speak>
            <label htmlFor="answer">Your explanation</label>
            <textarea
              id="answer"
              rows={3}
              value={answer}
              maxLength={MAX_ANSWER}
              disabled={locked}
              placeholder="Or type here. You can fix the transcript before sending."
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) void submit();
              }}
            />
            <div className="actions">
              <button className="primary" disabled={locked || !answer.trim()} onClick={submit}>
                Check my explanation
              </button>
              <span>
                Try {turns.length + 1} of {MAX_ATTEMPTS}
              </span>
              <button className="quiet" disabled={locked} onClick={onLeave}>
                Leave
              </button>
            </div>
          </section>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
