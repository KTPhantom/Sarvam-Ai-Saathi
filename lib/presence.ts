/** Away for less than this is a glance, not a drift. */
export const GLANCE_MS = 10_000;
/** After speaking, the partner stays quiet at least this long. */
export const HUSH_MS = 120_000;
/** From this many finished sessions on, the partner speaks less. */
export const FADE_AFTER = 5;

export type Source = "paper" | "screen";

type Moment = {
  source: Source;
  awayMs: number;
  sinceSpokeMs: number;
};

/** Whether to say something when the learner comes back to the tab. */
export function shouldWelcome({ source, awayMs, sinceSpokeMs }: Moment): boolean {
  // Studying on the computer means other tabs are the work, not a distraction.
  return source === "paper" && awayMs >= GLANCE_MS && sinceSpokeMs >= HUSH_MS;
}

/** The halfway line is support for new habits, and fades once the habit exists. */
export function shouldSpeakHalfway(progress: number, alreadySaid: boolean, finishedSessions: number): boolean {
  return progress >= 0.5 && progress < 0.9 && !alreadySaid && finishedSessions < FADE_AFTER;
}

export function clock(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
