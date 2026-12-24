/** The friend on the call: reads along, and looks up only when speaking. */
export default function Partner({ speaking, line }: { speaking: boolean; line: string }) {
  return (
    <figure className={speaking ? "partner speaking" : "partner"}>
      <svg viewBox="0 0 320 200" role="img" aria-label="Your study partner, reading at a desk">
        <path className="light" d="M236 62 196 160h96z" />
        <g className="chalk">
          <path d="M14 160h292" />
          <path d="M262 160v-8m-14 8h28M262 152l14-54-30-34" />
          <path d="m230 72 24-20 10 14-26 14z" />
          <path d="M96 160c2-34 18-50 44-50s42 16 44 50" />
          <g className="head">
            <path d="M118 78c0-20 9-32 22-32s22 12 22 32c0 17-9 28-22 28s-22-11-22-28z" />
            <path d="M116 80c-4-28 8-44 26-44 17 0 27 15 22 42-4-12-10-20-18-24-8 8-18 12-26 13-2 4-3 8-4 13z" className="hair" />
            <path className="eyes" d="M127 82h7m12 0h7" />
            <path className="mouth" d="M135 95c3 2 7 2 10 0" />
          </g>
          <path className="book" d="M140 158c-12-8-28-9-44-6v-26c16-3 32-2 44 6 12-8 28-9 44-6v26c-16-3-32-2-44 6zm0 0v-26" />
        </g>
      </svg>
      <figcaption aria-live="polite">{line}</figcaption>
    </figure>
  );
}
