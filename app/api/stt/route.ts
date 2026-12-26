import { languages, toLanguage } from "../../../lib/languages";
import { limited } from "../../../lib/limit";
import { failure, sarvam } from "../../../lib/sarvam";

const MAX_BYTES = 2_000_000;

export async function POST(request: Request) {
  const blocked = limited(request, "stt");
  if (blocked) return blocked;

  try {
    const input = await request.formData();
    const audio = input.get("audio");
    if (!(audio instanceof Blob) || audio.size === 0 || audio.size > MAX_BYTES) {
      return Response.json({ error: "Record up to 29 seconds of audio." }, { status: 400 });
    }
    const language = languages[toLanguage(input.get("language"))];

    const form = new FormData();
    const type = audio.type.split(";")[0] || "audio/webm";
    form.append("file", new Blob([await audio.arrayBuffer()], { type }), `answer.${type.split("/")[1]}`);
    form.append("model", "saaras:v4");
    form.append("mode", language.mode);
    form.append("language_code", language.code);

    const data = await sarvam<{ transcript: string }>("/speech-to-text", form);
    return Response.json({ transcript: data.transcript });
  } catch (error) {
    return failure(error);
  }
}
