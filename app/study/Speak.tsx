import type { ReactNode } from "react";
import { Mic, Stop } from "./icons";
import type { useRecorder } from "./useRecorder";

// How strongly each bar follows the voice.
const bars = [0.45, 0.8, 1, 0.65, 0.9, 0.5];

type Props = {
  recorder: ReturnType<typeof useRecorder>;
  label: string;
  busy: boolean;
  children: ReactNode;
};

/** The microphone button, with bars that show the learner they are being heard. */
export default function Speak({ recorder, label, busy, children }: Props) {
  const recording = recorder.state === "recording";
  return (
    <div className="speak" ref={recorder.meter}>
      <button
        className={recording ? "mic live" : "mic"}
        disabled={busy || recorder.state === "writing"}
        onClick={recorder.toggle}
        aria-label={recording ? "Stop recording" : label}
      >
        {recording ? <Stop /> : <Mic />}
      </button>
      {recording && (
        <span className="bars" aria-hidden="true">
          {bars.map((b, i) => (
            <i key={i} style={{ "--bar": b } as React.CSSProperties} />
          ))}
        </span>
      )}
      <p role="status">{children}</p>
    </div>
  );
}
