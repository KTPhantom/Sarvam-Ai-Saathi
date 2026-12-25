import { motion } from "motion/react";

/** One green chilli for each idea explained. Parrots love them. */
export default function Chillies({ earned, total }: { earned: number; total: number }) {
  return (
    <div className="progress">
      <div aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <svg key={i} viewBox="0 0 64 72">
            <path className="ghost" d={BODY} />
            <motion.g
              initial={false}
              animate={i < earned ? { scale: 1, rotate: 0 } : { scale: 0, rotate: -70 }}
              transition={{ type: "spring", stiffness: 260, damping: 13, delay: i * 0.12 }}
              style={{ transformOrigin: "32px 14px" }}
            >
              <path className="fruit" d={BODY} />
              <path className="shine" d="M26 30c-1 11 2 19 9 25" />
              <path className="stem" d="M18 21c4-8 21-8 25 0-7 5-18 5-25 0Zm12-6c0-6-2-9-7-11" />
            </motion.g>
          </svg>
        ))}
      </div>
      <p>
        {earned} of {total} ideas explained
      </p>
    </div>
  );
}

const BODY = "M19 21c-5 22 8 43 37 48-12-9-16-26-14-48-6 4-17 4-23 0Z";
