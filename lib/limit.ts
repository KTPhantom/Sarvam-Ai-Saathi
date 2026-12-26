const WINDOW_MS = 10 * 60_000;
const DAY_MS = 24 * 60 * 60_000;

/**
 * Calls one visitor may make in ten minutes. A full session needs about 1 plan, 5 doubts,
 * 4 checks, 4 explanations and 15 spoken lines, so a few people sharing one network still fit.
 */
export const LIMITS = { plan: 12, read: 8, doubt: 40, coach: 40, stt: 60, dictate: 40, tts: 90, translate: 20 };
export type Limited = keyof typeof LIMITS;

type Count = { used: number; endsAt: number };

/** Counts calls in fixed windows. Returns the seconds to wait, or 0 if the call may go ahead. */
export function createLimiter(perDay: number) {
  const counts = new Map<string, Count>();
  let today: Count = { used: 0, endsAt: 0 };

  return (who: string, what: Limited, now: number): number => {
    if (now >= today.endsAt) today = { used: 0, endsAt: now + DAY_MS };
    if (today.used >= perDay) return Math.ceil((today.endsAt - now) / 1000);

    // Forget finished windows, so memory does not grow with every new visitor.
    if (counts.size > 5000) for (const [key, c] of counts) if (now >= c.endsAt) counts.delete(key);

    const key = `${what}:${who}`;
    let count = counts.get(key);
    if (!count || now >= count.endsAt) counts.set(key, (count = { used: 0, endsAt: now + WINDOW_MS }));
    if (count.used >= LIMITS[what]) return Math.ceil((count.endsAt - now) / 1000);
    count.used++;
    today.used++;
    return 0;
  };
}

/** The last address is the one our own host added. Earlier ones can be made up by the caller. */
export function visitor(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
}

// Shared between routes. Each server instance counts on its own, so the host's firewall rule is the outer wall.
const shared = globalThis as typeof globalThis & { saathiLimiter?: ReturnType<typeof createLimiter> };

/** A 429 response when this visitor, or the whole app, has used up its calls. */
export function limited(request: Request, what: Limited): Response | null {
  shared.saathiLimiter ??= createLimiter(Number(process.env.DAILY_LIMIT) || 3000);
  const wait = shared.saathiLimiter(visitor(request.headers), what, Date.now());
  if (!wait) return null;
  const minutes = Math.ceil(wait / 60);
  const when = minutes > 60 ? "tomorrow" : `in ${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
  return Response.json(
    { error: `Saathi needs a short rest. Please try again ${when}.` },
    { status: 429, headers: { "Retry-After": String(wait) } },
  );
}
