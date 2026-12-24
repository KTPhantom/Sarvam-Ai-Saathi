import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

export type AnswerKey = { topic: string; question: string; points: string[]; answer: string; notes: string };

// The app has no database, so the browser carries the answer key between requests.
// It is encrypted, so the learner cannot read it before explaining.
const key = () => createHash("sha256").update(`saathi:${process.env.SARVAM_API_KEY}`).digest();

export function seal(value: AnswerKey): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

export function unseal(sealed: unknown): AnswerKey | null {
  if (typeof sealed !== "string") return null;
  try {
    const raw = Buffer.from(sealed, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12), { authTagLength: 16 });
    decipher.setAuthTag(raw.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8"));
  } catch {
    return null;
  }
}
