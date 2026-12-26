import { htmlLang, toLanguage } from "../../../lib/languages";
import { limited } from "../../../lib/limit";
import { failure, sarvam } from "../../../lib/sarvam";
import { text } from "../../../lib/score";

export const maxDuration = 60;

const MAX_BYTES = 4_000_000;
const WAIT_MS = 45_000;

type Job = { job_id: string; job_state: string; result?: { text: string }; error?: { code: string } };

/** Writes down a long spoken explanation with Dictate: no "umm"s, but every mistake kept, because it will be marked. */
export async function POST(request: Request) {
  const blocked = limited(request, "dictate");
  if (blocked) return blocked;

  try {
    const input = await request.formData();
    const audio = input.get("audio");
    if (!(audio instanceof Blob) || audio.size === 0 || audio.size > MAX_BYTES) {
      return Response.json({ error: "Record up to 3 minutes of audio." }, { status: 400 });
    }
    const topic = text(input.get("topic")).slice(0, 120);
    const type = audio.type.split(";")[0] || "audio/webm";

    const form = new FormData();
    form.append("file", new Blob([await audio.arrayBuffer()], { type }), `answer.${type.split("/")[1]}`);
    form.append("language_code", htmlLang(toLanguage(input.get("language")))); // Dictate also writes Odia as "or".
    form.append("mode", "codemix");
    form.append(
      "style",
      JSON.stringify({
        preset: "clean",
        rules: "Keep every statement exactly as the speaker meant it, even if it is wrong. Never correct facts.",
      }),
    );
    // A short topic is a term to spell right. A long one is a sentence, which would only confuse it.
    if (topic && topic.split(/\s+/).length <= 4) form.append("vocabulary", JSON.stringify([{ word: topic }]));

    const { job_id } = await sarvam<Job>("/v2/dictate/jobs", form);
    const path = `/v2/dictate/jobs/${job_id}`;
    const giveUpAt = Date.now() + WAIT_MS;
    let job: Job;
    do {
      if (Date.now() > giveUpAt) throw new Error("Dictate took too long");
      await new Promise((resolve) => setTimeout(resolve, 2000));
      job = await sarvam<Job>(path);
    } while (job.job_state !== "Completed" && job.job_state !== "Failed");

    // The recording is not needed any more. If this fails, Sarvam deletes it after 7 days.
    await sarvam(path, undefined, { method: "DELETE" }).catch(console.warn);
    if (!job.result) throw new Error(`Dictate failed: ${job.error?.code}`);
    return Response.json({ transcript: job.result.text });
  } catch (error) {
    return failure(error);
  }
}
