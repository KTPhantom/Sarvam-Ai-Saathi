import { limited } from "../../../lib/limit";
import { type Block, toNotes } from "../../../lib/page";
import { failure, sarvam } from "../../../lib/sarvam";

export const maxDuration = 60;

const MAX_BYTES = 4_000_000;
const WAIT_MS = 45_000;

type Status = { status: string };
type Results = { documents?: { pages?: { blocks?: Block[] }[] }[] };

/** Reads a photo of a book page with Document AI. */
export async function POST(request: Request) {
  const blocked = limited(request, "read");
  if (blocked) return blocked;

  try {
    const photo = (await request.formData()).get("photo");
    if (!(photo instanceof Blob) || !/^image\/(jpeg|png)$/.test(photo.type) || !photo.size || photo.size > MAX_BYTES) {
      return Response.json({ error: "Choose a JPG or PNG photo of one page." }, { status: 400 });
    }

    const form = new FormData();
    form.append("file", photo, photo.type === "image/png" ? "page.png" : "page.jpg");
    form.append("output_format", "md");
    form.append("auto_orient", "true");
    const { job_id } = await sarvam<{ job_id: string }>("/doc-ai/v1/job/parse", form);

    const giveUpAt = Date.now() + WAIT_MS;
    let status = "pending";
    while (!/^(completed|partially_completed|failed|rejected)$/.test(status)) {
      if (Date.now() > giveUpAt) throw new Error("Document AI took too long");
      await new Promise((resolve) => setTimeout(resolve, 1000));
      ({ status } = await sarvam<Status>(`/doc-ai/v1/job/${job_id}/status`));
    }

    const results = status.includes("completed") ? await sarvam<Results>(`/doc-ai/v1/job/${job_id}/results`) : {};
    const blocks = results.documents?.flatMap((d) => d.pages?.flatMap((p) => p.blocks ?? []) ?? []) ?? [];
    const notes = toNotes(blocks);
    if (!notes.text) {
      return Response.json({ error: "No words found. Try a closer, brighter photo." }, { status: 422 });
    }
    return Response.json(notes);
  } catch (error) {
    return failure(error);
  }
}
