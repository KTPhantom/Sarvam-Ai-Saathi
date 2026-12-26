export const MAX_ATTEMPTS = 4;
/** Characters in one answer. Three minutes of speech fit. */
export const MAX_ANSWER = 4000;
/** How sure the grader must be before an idea counts. Picked from a small labelled set. */
export const SURE = 0.6;

export function parseObject(raw: string): Record<string, unknown> {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("The model did not return JSON");
  return JSON.parse(raw.slice(start, end + 1));
}

export const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** Valid, unique, 1-based idea numbers. */
export function ideaNumbers(value: unknown, total: number): number[] {
  if (!Array.isArray(value)) return [];
  return [...new Set<number>(value)].filter((n) => Number.isInteger(n) && n >= 1 && n <= total);
}

/** Turns one probability per idea into the numbers of the ideas that count. */
export function accepted(probabilities: number[]): number[] {
  return probabilities.flatMap((p, i) => (p >= SURE ? [i + 1] : []));
}

export function judge(covered: number, total: number, attempt: number) {
  const passed = covered >= total;
  return { passed, revealed: !passed && attempt >= MAX_ATTEMPTS };
}
