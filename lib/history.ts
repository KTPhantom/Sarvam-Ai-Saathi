export type Entry = { topic: string; at: number; minutes: number; explained: number; total: number };

const KEY = "saathi.history";
const DAY = 86_400_000;

export function load(): Entry[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function save(entry: Entry): Entry[] {
  const all = [entry, ...load()].slice(0, 50);
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Private mode or full storage: the session still counts on screen.
  }
  return all;
}

/** Topics worth recalling again: not fully explained, or last explained over a day ago. */
export function due(entries: Entry[], now: number): Entry[] {
  const latest = new Map<string, Entry>();
  for (const e of [...entries].sort((a, b) => b.at - a.at)) {
    const id = e.topic.toLowerCase();
    if (!latest.has(id)) latest.set(id, e);
  }
  return [...latest.values()].filter((e) => e.explained < e.total || now - e.at > DAY).slice(0, 4);
}
