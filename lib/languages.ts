export const languages = {
  hinglish: {
    label: "Hinglish",
    stt: "hi-IN",
    mode: "codemix",
    tts: "hi-IN",
    voice: "simran_hi_conversation",
    softVoice: "simran_hi_latenight",
    style: "natural Hinglish using तुम: every Hindi word in Devanagari script, even if the learner types Hindi in English letters, and technical terms in English",
  },
  hindi: {
    label: "हिन्दी",
    stt: "hi-IN",
    mode: "transcribe",
    tts: "hi-IN",
    voice: "simran_hi_conversation",
    softVoice: "simran_hi_latenight",
    style: "simple Hindi in Devanagari, using आप",
  },
  english: {
    label: "English",
    stt: "en-IN",
    mode: "transcribe",
    tts: "en-IN",
    voice: "simran_en_conversation",
    softVoice: "neha_en_latenight",
    style: "simple Indian English",
  },
} as const;

export type LanguageId = keyof typeof languages;

export function toLanguage(value: unknown): LanguageId {
  return typeof value === "string" && Object.hasOwn(languages, value) ? (value as LanguageId) : "hinglish";
}
