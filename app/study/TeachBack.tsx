import { useState } from "react";
import { MAX_ATTEMPTS } from "../../lib/score";
import { call, type Reply, type Session } from "./client";
import { Check, Mic, Speaker, Stop } from "./icons";
import { useRecorder } from "./useRecorder";
import type { Voice } from "./useVoice";

type Turn = { said: string; reply: Reply };

type Props = {
  session: Session;
  voice: Voice;
  onDone: (explained: number) => void;
  onLeave: () => void;
};

export default function TeachBack({ session, voice, onDone, onLeave }: Props) {
  const { plan, language } = session;
  const [answer, setAnswer] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  const recorder = useRecorder({
    language,
    onStart: () => {
      setError("");
      voice.hush();
    },
    onText: (text) => setAnswer((old) => (old.trim() ? `${old.trim()} ${text}` : text).slice(0, 1500)),
    onError: setError,
  });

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
      if (reply.passed || reply.revealed) onDone(reply.covered.length);
      void voice.say([reply.feedback, reply.hint].filter(Boolean).join(" "), language, reply.passed ? "happy" : "plain");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setChecking(false);
    }
  }

  const status =
    recorder.state === "recording"
      ? `Listening, ${recorder.left} seconds left. Tap to stop.`
      : recorder.state === "writing"
        ? "Writing down what you said…"
        : checking
          ? "Thinking about what you said…"
          : "Book closed? Explain it in your own words.";

  return (
    <main>
      <p className="topic">{session.topic}</p>
      <h1 className="question">{plan.question}</h1>
      <button className="quiet" disabled={locked} onClick={() => voice.say(plan.question, language)}>
        <Speaker /> Hear the question
      </button>

      <div className="progress">
        <div aria-hidden="true">
          {Array.from({ length: plan.total }, (_, i) => (
            <i key={i} className={i < covered.length ? "on" : ""} />
          ))}
        </div>
        <p>
          {covered.length} of {plan.total} ideas explained
        </p>
      </div>

      <ol className="turns" aria-live="polite">
        {turns.map(({ said, reply }, i) => (
          <li key={i}>
            <p className="said">{said}</p>
            <p>{reply.feedback}</p>
            {reply.hint && <p className="hint">{reply.hint}</p>}
          </li>
        ))}
      </ol>

      {done ? (
        <section className="verdict">
          <h2>{last.passed ? "You explained all of it." : "Here is the rest of it."}</h2>
          <p>{last.answer}</p>
          <ul className="ideas">
            {last.points.map((point, i) => {
              const mine = covered.includes(i + 1);
              return (
                <li key={i} className={mine ? "mine" : ""}>
                  {mine && <Check />}
                  <span>
                    {point} <em>{mine ? "You explained this" : "Shown to you"}</em>
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="actions">
            <button className="primary" onClick={onLeave}>
              Finish
            </button>
          </div>
        </section>
      ) : (
        <section>
          <div className="speak">
            <button
              ref={recorder.button}
              className={recorder.state === "recording" ? "mic live" : "mic"}
              disabled={checking || recorder.state === "writing"}
              onClick={recorder.toggle}
              aria-label={recorder.state === "recording" ? "Stop recording" : "Speak your answer"}
            >
              {recorder.state === "recording" ? <Stop /> : <Mic />}
            </button>
            <p role="status">{status}</p>
          </div>
          <label htmlFor="answer">Your explanation</label>
          <textarea
            id="answer"
            rows={3}
            value={answer}
            maxLength={1500}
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
    </main>
  );
}
