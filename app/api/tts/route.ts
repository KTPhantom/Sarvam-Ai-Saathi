import { languages, toLanguage } from "../../../lib/languages";
import { limited } from "../../../lib/limit";
import { failure, sarvam } from "../../../lib/sarvam";

const PUBLIC_MODEL = "bulbul:v4-flash";
// The preview model takes at most 500 characters, emotion tag included.
const PREVIEW_LIMIT = 500;
const tags: Record<string, string> = { whisper: "<whisper>", happy: "<happy>" };

export async function POST(request: Request) {
  const blocked = limited(request, "tts");
  if (blocked) return blocked;

  try {
    const { text, language, mood } = await request.json();
    if (typeof text !== "string" || !text.trim() || text.length > 600) {
      return Response.json({ error: "Nothing to speak." }, { status: 400 });
    }

    const { code, voice, softVoice, publicVoice } = languages[toLanguage(language)];
    const speak = (model: string, input: string) =>
      sarvam<{ audios: string[] }>("/text-to-speech", {
        text: input,
        language_code: code,
        model,
        speaker: mood === "whisper" ? softVoice : voice,
        output_audio_codec: "mp3",
      });
    // The public model reads tags aloud, so it gets the plain text.
    const plain = () => speak(PUBLIC_MODEL, text);

    const tagged = (tags[mood] ?? "") + text;
    const preview = process.env.BULBUL_MODEL;
    const data =
      !preview || publicVoice || tagged.length > PREVIEW_LIMIT
        ? await plain()
        : await speak(preview, tagged).catch((error) => {
            // Preview access can end; the partner still needs a voice.
            console.warn(error);
            return plain();
          });

    return Response.json({ audio: `data:audio/mpeg;base64,${data.audios[0]}` });
  } catch (error) {
    return failure(error);
  }
}
