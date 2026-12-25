import { motion } from "motion/react";
import { useId } from "react";

type Props<T extends string | number> = {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  disabled?: boolean;
  onChange: (value: T) => void;
};

/** Radio buttons with a pill that slides to the chosen one. */
export default function Segmented<T extends string | number>({ label, value, options, disabled, onChange }: Props<T>) {
  const id = useId();
  return (
    <fieldset className="segmented" disabled={disabled}>
      <legend className="sr">{label}</legend>
      <div>
        {options.map((o) => (
          <label key={o.value}>
            <input type="radio" name={id} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} />
            {o.value === value && (
              <motion.i layoutId={id} transition={{ type: "spring", stiffness: 480, damping: 38 }} />
            )}
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
