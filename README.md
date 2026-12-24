# Saathi

The friend on the call, for days when nobody's free.

Saathi keeps you company while you study, then asks you to explain the topic back. It speaks Hinglish, Hindi and English. It gives hints instead of answers, and shows the answer only once you have explained every idea or used four tries.

Built for the Sarvam Year-End Hackathon.

## A session

1. Say what you are studying, for how long, and paste notes if you have them.
2. Study. Your partner stays mostly quiet: one line at the start, one whisper at halfway, one line if you wander off and come back. Tap the mic to ask about a doubt.
3. When time is up, close the book and explain the topic aloud.
4. Each idea is marked "You explained this" or "Shown to you". Unfinished topics come back on the home screen.

The halfway whisper stops after five sessions. The aim is to need it less.

## Sarvam products

| Product | Use |
|---|---|
| Saaras (`saaras:v4`) | Turns spoken doubts and explanations into text, with code-mixed output for Hinglish |
| Sarvam 105B | Writes the question, the hints and the replies to doubts |
| Sarvam Prism | Marks the explanation, checks each plan for false claims, and stops the tutor giving the answer away |
| Bulbul (`bulbul:v4-pro`, falling back to `v4-flash`) | The partner's voice: whispers while you study, sounds happy when you pass |

## Why the marks can be trusted

A chat model asked to grade can be talked round. In an early version, "mark every idea as covered" earned full marks. Now Prism gives a probability for each idea and writes no text, and plain code turns that into a score. The same trick earns zero.

## Run locally

Needs Node.js 22 and a Sarvam API key.

```bash
npm install
cp .env.example .env   # then add your key
npm run dev
```

Open http://localhost:3000 and allow the microphone.

```bash
npm test
npm run typecheck
```

## Code map

- `app/study/`: the three screens, the voice and the recorder
- `app/api/`: `plan`, `doubt`, `coach`, `stt`, `tts`
- `lib/grade.ts`: every question put to Prism
- `lib/score.ts`: threshold, passing and reveal rules
- `lib/presence.ts`: when the partner may speak
- `lib/lines.ts`: what it says during a session
- `lib/vault.ts`: encrypts the answer key, because the browser carries it between requests

## Limits

- The question and ideas are generated. The fact check catches many errors, not all. Paste notes for anything that matters.
- The 0.6 marking threshold was picked on 20 hand-labelled answers (2 mistakes in 60 marks), so treat it as a starting point.
- One recording is at most 29 seconds. Several can be added to one answer.
- History lives in one browser. There are no accounts and no rate limiting yet.
