import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import type { Mood } from "./parrot";

/** The 3D parrot, drawn over the page. The app works the same without it. */
export default function Saathi(mood: Mood) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const live = useRef({ ...mood }); // A copy, because React freezes props in development.
  const still = useReducedMotion() ?? false;

  useEffect(() => {
    Object.assign(live.current, mood);
  });

  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    // Loaded after the first paint, so the form is usable straight away.
    import("./parrot")
      .then(({ createParrot }) => {
        if (gone || !canvas.current) return;
        stop = createParrot(canvas.current, live.current, still);
        canvas.current.dataset.ready = "";
      })
      .catch((error) => console.warn("The 3D parrot is not available", error));
    return () => {
      gone = true;
      stop?.();
    };
  }, [still]);

  return <canvas className="saathi" aria-hidden="true" ref={canvas} key={String(still)} />;
}
