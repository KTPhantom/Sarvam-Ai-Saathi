import { type FormEvent, useState } from "react";
import type { Entry } from "../../lib/history";
import type { Source } from "../../lib/presence";

export type Choice = { topic: string; notes: string; minutes: number; source: Source };

type Props = {
  due: Entry[];
  busy: boolean;
  error: string;
  onStart: (choice: Choice) => void;
};

const lengths = [
  { value: 2, label: "2 min (just trying)" },
  { value: 10, label: "10 min" },
  { value: 25, label: "25 min" },
  { value: 45, label: "45 min" },
];

export default function Setup({ due, busy, error, onStart }: Props) {
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [minutes, setMinutes] = useState(25);
  const [source, setSource] = useState<Source>("paper");

  function submit(e: FormEvent) {
    e.preventDefault();
    onStart({ topic, notes, minutes, source });
  }

  return (
    <main>
      <h1>The friend on the call, for days when nobody&apos;s free.</h1>
      <p className="lead">I stay with you while you study. When time is up, you explain it to me.</p>

      <form onSubmit={submit}>
        <label htmlFor="topic">What are you studying?</label>
        <input
          id="topic"
          value={topic}
          maxLength={120}
          required
          minLength={2}
          disabled={busy}
          placeholder="Newton's third law, deadlocks, photosynthesis…"
          onChange={(e) => setTopic(e.target.value)}
        />

        <div className="row">
          <div>
            <label htmlFor="minutes">For how long?</label>
            <select id="minutes" value={minutes} disabled={busy} onChange={(e) => setMinutes(Number(e.target.value))}>
              {lengths.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="source">Studying from</label>
            <select id="source" value={source} disabled={busy} onChange={(e) => setSource(e.target.value as Source)}>
              <option value="paper">a book or notes</option>
              <option value="screen">this device</option>
            </select>
          </div>
        </div>

        <details>
          <summary>Add my own notes</summary>
          <label htmlFor="notes">I&apos;ll check your explanation against these</label>
          <textarea
            id="notes"
            rows={5}
            value={notes}
            maxLength={6000}
            disabled={busy}
            onChange={(e) => setNotes(e.target.value)}
          />
        </details>

        <div className="actions">
          <button className="primary" disabled={busy || topic.trim().length < 2}>
            {busy ? "Joining…" : "Study with me"}
          </button>
          <button
            type="button"
            className="quiet"
            disabled={busy || topic.trim().length < 2}
            onClick={() => onStart({ topic, notes, minutes: 0, source })}
          >
            I&apos;ve studied, let me explain
          </button>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </form>

      {due.length > 0 && (
        <section className="due">
          <h2>Can you still explain these?</h2>
          <ul>
            {due.map((e) => (
              <li key={e.topic}>
                <button
                  disabled={busy}
                  onClick={() => onStart({ topic: e.topic, notes: "", minutes: 0, source: "paper" })}
                >
                  {e.topic}
                  <span>
                    {e.explained} of {e.total} last time
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
