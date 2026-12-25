import { languages, toLanguage } from "../../../lib/languages";
import { limited } from "../../../lib/limit";
import { failure, sarvam } from "../../../lib/sarvam";

// Bulbul v4 Pro takes at most 500 characters, emotion tag included.
const PRO_LIMIT = 500;
const tags: Record<string, string> = { whisper: "<whisper>", happy: "<happy>" };

export async function POST(request: Request) {
  const blocked = limited(request, "tts");
  if (blocked) return blocked;

  try {
    const { text, language, mood } = await request.json();
    if (typeof text !== "string" || !text.trim() || text.length > 600) {
      return Response.json({ error: "Nothing to speak." }, { status: 400 });
    }

    const { tts, voice, softVoice } = languages[toLanguage(language)];
    const speak = (model: string, input: string) =>
      sarvam<{ audios: string[] }>("/text-to-speech", {
        text: input,
        language_code: tts,
        model,
        speaker: mood === "whisper" ? softVoice : voice,
        output_audio_codec: "mp3",
      });
    // Flash reads tags aloud, so only Pro gets one.
    const flash = () => speak("bulbul:v4-flash", text);

    const tagged = (tags[mood] ?? "") + text;
    const data =
      tagged.length > PRO_LIMIT
        ? await flash()
        : await speak("bulbul:v4-pro", tagged).catch((error) => {
            // Pro is limited access; keys without it still get a voice.
            console.warn(error);
            return flash();
          });

    return Response.json({ audio: `data:audio/mpeg;base64,${data.audios[0]}` });
  } catch (error) {
    return failure(error);
  }
}
