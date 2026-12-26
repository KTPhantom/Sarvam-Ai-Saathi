import { motion } from "motion/react";

/** Shows a spoken line word by word. Screen readers get the whole sentence at once. */
export default function Caption({ line, lang }: { line: string; lang: string }) {
  return (
    <div className="caption" lang={lang}>
      <p className="sr" aria-live="polite">
        {line}
      </p>
      <p key={line} aria-hidden="true">
        {line.split(" ").map((word, i) => (
          <motion.span
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i * 0.055, 1.4), duration: 0.35, ease: "easeOut" }}
          >
            {word}{" "}
          </motion.span>
        ))}
      </p>
    </div>
  );
}
