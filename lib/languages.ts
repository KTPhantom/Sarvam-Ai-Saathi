type Language = {
  label: string;
  code: string;
  mode: "codemix" | "transcribe";
  voice: string;
  softVoice: string;
  /** The voice exists only in the public model. */
  publicVoice?: boolean;
  style: string;
};

/** A language spoken the way students speak it, mixed with English words. */
const spoken = (label: string, name: string, script: string, code: string, voice: string, publicVoice = false): Language => ({
  label,
  code,
  mode: "codemix",
  voice,
  softVoice: voice,
  publicVoice,
  style: `simple, spoken ${name} with the polite form of "you": every ${name} word in ${script} script, and technical terms in English as students say them`,
});

export const languages = {
  hinglish: {
    label: "Hinglish",
    code: "hi-IN",
    mode: "codemix",
    voice: "simran_hi_conversation",
    softVoice: "simran_hi_latenight",
    style: "natural Hinglish using तुम: every Hindi word in Devanagari script, even if the learner types Hindi in English letters, and technical terms in English",
  } as Language,
  hindi: {
    label: "हिन्दी (Hindi)",
    code: "hi-IN",
    mode: "transcribe",
    voice: "simran_hi_conversation",
    softVoice: "simran_hi_latenight",
    style: "simple Hindi in Devanagari, using आप",
  } as Language,
  bengali: spoken("বাংলা (Bengali)", "Bengali", "Bengali", "bn-IN", "roopa_bn_conversational"),
  gujarati: spoken("ગુજરાતી (Gujarati)", "Gujarati", "Gujarati", "gu-IN", "pooja_gu_conversational"),
  kannada: spoken("ಕನ್ನಡ (Kannada)", "Kannada", "Kannada", "kn-IN", "chaitra_kn_conversation"),
  malayalam: spoken("മലയാളം (Malayalam)", "Malayalam", "Malayalam", "ml-IN", "anagha_ml_companion", true),
  marathi: spoken("मराठी (Marathi)", "Marathi", "Devanagari", "mr-IN", "ishita_mr_conversational"),
  odia: spoken("ଓଡ଼ିଆ (Odia)", "Odia", "Odia", "od-IN", "rashmita_or_companion", true),
  punjabi: spoken("ਪੰਜਾਬੀ (Punjabi)", "Punjabi", "Gurmukhi", "pa-IN", "harpreet_pa_narration"),
  tamil: spoken("தமிழ் (Tamil)", "Tamil", "Tamil", "ta-IN", "gokul_ta_narration"),
  telugu: spoken("తెలుగు (Telugu)", "Telugu", "Telugu", "te-IN", "kavitha_te_conversation"),
  english: {
    label: "English",
    code: "en-IN",
    mode: "transcribe",
    voice: "simran_en_conversation",
    softVoice: "neha_en_latenight",
    style: "simple Indian English",
  } as Language,
};

export type LanguageId = keyof typeof languages;

export function toLanguage(value: unknown): LanguageId {
  return typeof value === "string" && Object.hasOwn(languages, value) ? (value as LanguageId) : "hinglish";
}

/** Whether every text is written in the language's own script. English words may be mixed in. */
export const inLanguage = (id: LanguageId, texts: string[]) =>
  id === "english" || texts.every((t) => /[\u0900-\u0D7F]/.test(t));

/** The code browsers and screen readers expect. Sarvam writes Odia as "od", the web standard is "or". */
export const htmlLang = (id: LanguageId) => languages[id].code.replace("od-", "or-");
