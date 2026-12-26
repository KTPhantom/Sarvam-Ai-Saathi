import { motion } from "motion/react";
import { type ChangeEvent, type FormEvent, useState } from "react";
import type { Entry } from "../../lib/history";
import type { Source } from "../../lib/presence";
import { call, shrink } from "./client";
import { Camera } from "./icons";
import Segmented from "./Segmented";

export type Choice = { topic: string; notes: string; minutes: number; source: Source };

type Props = {
  due: Entry[];
  busy: boolean;
  error: string;
  onStart: (choice: Choice) => void;
};

const lengths = [2, 10, 25, 45].map((value) => ({ value, label: String(value) }));

const sources: { value: Source; label: string }[] = [
  { value: "paper", label: "a book" },
  { value: "screen", label: "this screen" },
];

const pop = (delay: number) => ({
  initial: { opacity: 0, y: 40, rotate: -2 },
  animate: { opacity: 1, y: 0, rotate: 0 },
  transition: { type: "spring", stiffness: 170, damping: 17, delay } as const,
});

export default function Setup({ due, busy, error, onStart }: Props) {
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [minutes, setMinutes] = useState(25);
  const [source, setSource] = useState<Source>("paper");

  const [reading, setReading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const locked = busy || reading;

  async function addPhoto(e: ChangeEvent<HTMLInputElement>) {
    const photo = e.target.files?.[0];
    e.target.value = ""; // So the same photo can be chosen again.
    if (!photo) return;
    setPhotoError("");
    setReading(true);
    try {
      const form = new FormData();
      form.append("photo", await shrink(photo));
      const page = await call<{ title: string; text: string }>("/api/read", form);
      setNotes((old) => [old.trim(), page.text].filter(Boolean).join("\n\n").slice(0, 6000));
      setTopic((old) => old || page.title);
    } catch (error) {
      setPhotoError((error as Error).message);
    } finally {
      setReading(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    onStart({ topic, notes, minutes, source });
  }

  return (
    <main className="poster">
      <div className="hero">
        <h1>
          <motion.span {...pop(0)}>Don&apos;t be</motion.span> <motion.span {...pop(0.08)}>a parrot.</motion.span>{" "}
          <motion.span {...pop(0.2)}>Teach one.</motion.span>
        </h1>
        <p className="lead">
          Saathi sits with you while you study. Then you explain the topic to it, out loud, until it gets it.
        </p>
        <div className="stage" data-stage="" />
      </div>

      <div className="label">
        <form onSubmit={submit}>
          <div className="sentence">
            <label htmlFor="topic">I&apos;m studying</label>
            <input
              id="topic"
              value={topic}
              maxLength={120}
              required
              minLength={2}
              disabled={busy}
              autoComplete="off"
              placeholder="Newton's third law"
              onChange={(e) => setTopic(e.target.value)}
            />
            <span aria-hidden="true">for</span>
            <Segmented label="Minutes" value={minutes} options={lengths} disabled={busy} onChange={setMinutes} />
            <span aria-hidden="true">minutes, from</span>
            <Segmented label="Studying from" value={source} options={sources} disabled={busy} onChange={setSource} />
          </div>

          <div className="actions">
            <button className="primary" disabled={locked}>
              {busy ? "Coming…" : "Study with me"}
            </button>
            <button
              type="button"
              className="quiet"
              disabled={locked}
              onClick={(e) => e.currentTarget.form?.reportValidity() && onStart({ topic, notes, minutes: 0, source })}
            >
              I&apos;ve studied, let me explain
            </button>
            <details>
              <summary>Add my book page or notes</summary>
              <label className="photo">
                <input type="file" accept="image/*" disabled={locked} onChange={addPhoto} />
                <Camera /> <span role="status">{reading ? "Reading your page…" : "Photo of a page"}</span>
              </label>
              <p className="fine">Sarvam AI reads the photo and may keep it for up to 45 days, so leave out anything private.</p>
              {photoError && (
                <p className="error" role="alert">
                  {photoError}
                </p>
              )}
              <label htmlFor="notes">Saathi will check your explanation against this</label>
              <textarea
                id="notes"
                rows={4}
                value={notes}
                maxLength={6000}
                disabled={locked}
                onChange={(e) => setNotes(e.target.value)}
              />
            </details>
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
      </div>
    </main>
  );
}
