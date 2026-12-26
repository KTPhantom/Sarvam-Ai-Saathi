import { languages, toLanguage } from "../../../lib/languages";
import { limited } from "../../../lib/limit";
import { failure, sarvam } from "../../../lib/sarvam";
import { text } from "../../../lib/score";

/** Puts a finished answer into formal English, for learners who study in one language and write exams in another. */
export async function POST(request: Request) {
  const blocked = limited(request, "translate");
  if (blocked) return blocked;

  try {
    const body = await request.json();
    const texts: string[] = Array.isArray(body.texts) ? body.texts.slice(0, 4).map(text) : [];
    if (!texts.length || texts.some((t) => !t || t.length > 1500)) {
      return Response.json({ error: "Nothing to translate." }, { status: 400 });
    }
    const { code } = languages[toLanguage(body.language)];
    const translated = await Promise.all(
      texts.map((input) =>
        sarvam<{ translated_text: string }>("/translate", {
          input,
          source_language_code: code,
          target_language_code: "en-IN",
          model: "sarvam-translate:v1",
        }),
      ),
    );
    return Response.json({ texts: translated.map((t) => t.translated_text) });
  } catch (error) {
    return failure(error);
  }
}
