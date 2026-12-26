import type { LanguageId } from "../../lib/languages";
import type { Source } from "../../lib/presence";

export type Plan = {
  question: string;
  total: number;
  sealed: string;
  lines: { start: string; halfway: string; welcome: string; finish: string };
};

export type Reply = {
  passed: boolean;
  revealed: boolean;
  covered: number[];
  feedback: string;
  hint: string;
  answer: string;
  points: string[];
};

export type Session = {
  topic: string;
  language: LanguageId;
  source: Source;
  minutes: number;
  plan: Plan;
  startedAt: number;
  endsAt: number;
};

const MAX_SIDE = 2000;

/** Phone photos are often larger than a server accepts, so they are shrunk in the browser. */
export async function shrink(photo: File): Promise<Blob> {
  const image = await createImageBitmap(photo).catch(() => {
    throw new Error("This photo could not be opened. Try a JPG or PNG.");
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("This photo could not be opened."))), "image/jpeg", 0.85),
  );
}

export async function call<T>(url: string, body: FormData | object): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await fetch(url, {
    method: "POST",
    headers: isForm ? undefined : { "Content-Type": "application/json" },
    body: isForm ? body : JSON.stringify(body),
  }).catch(() => {
    throw new Error("You seem to be offline. Check your connection and try again.");
  });
  const data = await res.json().catch(() => ({ error: "Something went wrong. Please try again." }));
  if (!res.ok) throw new Error(data.error);
  return data;
}
