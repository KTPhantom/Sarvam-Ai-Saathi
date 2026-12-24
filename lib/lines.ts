import type { LanguageId } from "./languages";

type Lines = {
  start: (topic: string) => string;
  halfway: string;
  welcome: string;
  finish: string;
  /** Used when the model cannot produce a safe reply. */
  heard: string;
  nudge: string;
  stuck: string;
};

/** What the study partner says. Hand-written, so it never scolds, praises falsely or suggests a break. */
export const lines: Record<LanguageId, Lines> = {
  hinglish: {
    start: (topic) => `चलो, ${topic} शुरू करते हैं। मैं यहीं हूँ, अटको तो पूछ लेना।`,
    halfway: "आधा time हो गया। आराम से, ऐसे ही चलते हैं।",
    welcome: "अरे, welcome back. बस जहाँ छोड़ा था, वहाँ से एक line पढ़ो।",
    finish: "Time हो गया। अब book बंद करो, और मुझे समझाओ।",
    heard: "ठीक है, सुन लिया।",
    nudge: "एक छोटा सा example सोचो। उसमें सबसे पहले क्या होता है?",
    stuck: "यह वाला बाद में तुम ही मुझे समझाना। अभी बताओ, इसका कौन सा हिस्सा clear है?",
  },
  hindi: {
    start: (topic) => `चलिए, ${topic} शुरू करते हैं। मैं यहीं हूँ, कहीं अटकें तो पूछ लीजिए।`,
    halfway: "आधा समय हो गया। आराम से, ऐसे ही चलते हैं।",
    welcome: "फिर से स्वागत है। जहाँ छोड़ा था, वहीं से एक पंक्ति पढ़िए।",
    finish: "समय हो गया। अब किताब बंद कीजिए, और मुझे समझाइए।",
    heard: "ठीक है, सुन लिया।",
    nudge: "एक छोटा सा उदाहरण सोचिए। उसमें सबसे पहले क्या होता है?",
    stuck: "यह तो बाद में आप ही मुझे समझाएँगे। अभी बताइए, इसका कौन सा हिस्सा साफ़ है?",
  },
  english: {
    start: (topic) => `Okay, let's start ${topic}. I'm right here if you get stuck.`,
    halfway: "That's half the time. Nice and steady.",
    welcome: "Hey, welcome back. Just read one line from where you left off.",
    finish: "That's time. Close the book, and explain it to me.",
    heard: "Okay, I heard you.",
    nudge: "Think of one small example. What happens first in it?",
    stuck: "That one is yours to explain to me later. For now, which part of it is clear?",
  },
};
