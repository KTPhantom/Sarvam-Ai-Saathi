# Saathi

**Don't be a parrot. Teach one.**

Saathi keeps you company while you study, then asks you to explain the topic back. It speaks Hinglish, Hindi and English. It gives hints instead of answers, and shows the answer only once you have explained every idea or used four tries.

Built for the Sarvam Year-End Hackathon.

## A session

1. Say what you are studying, for how long, and paste notes if you have them.
2. Study. Your partner stays mostly quiet: one line at the start, one whisper at halfway, one line if you wander off and come back. Tap the mic to ask about a doubt.
3. When time is up, close the book and explain the topic aloud.
4. Each idea is marked "You explained this" or "Shown to you". Unfinished topics come back on the home screen.

The halfway whisper stops after five sessions. The aim is to need it less.

## The parrot

In India, someone who memorises without understanding is called a *rattu tota*, a cramming parrot. Saathi turns that around: it is the parrot you teach.

- While you study, it reads its own book on a branch, sitting where the clock's colon would be, and a printed sun climbs behind it.
- When you speak, it leans in. When it speaks, its beak follows the loudness of the voice.
- Each idea you explain earns it a green chilli.

The look comes from Indian matchbox labels and truck art: flat inks, sunbursts, halftone dots, zigzag borders. The parrot is built in code with Three.js, so there are no model files. It runs at 30 frames a second to save battery, holds still if your device asks for reduced motion, and the app works the same without 3D.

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

## Deploy on Vercel

1. Import this repository at [vercel.com/new](https://vercel.com/new).
2. Add the environment variable `SARVAM_API_KEY`. `DAILY_LIMIT` is optional.
3. Deploy, then open the link on a phone and allow the microphone.
4. In the project, open **Firewall → Configure → New Rule**. If the request path starts with `/api/`, rate limit by IP address: 200 requests per 10 minutes. Save, review and publish.

### Rate limits

Every API call costs Sarvam credits, so `lib/limit.ts` caps each visitor per 10 minutes:

| Plans | Doubts | Checks | Recordings | Spoken lines |
|---|---|---|---|---|
| 12 | 40 | 40 | 60 | 90 |

It also stops after `DAILY_LIMIT` calls in a day (3000 by default). These counts live in memory, so each server instance keeps its own and a restart clears them. The firewall rule in step 4 covers that gap.

## Code map

- `app/study/`: the three screens, the voice and the recorder
- `app/study/parrot.ts`: the 3D parrot
- `app/api/`: `plan`, `doubt`, `coach`, `stt`, `tts`
- `lib/grade.ts`: every question put to Prism
- `lib/score.ts`: threshold, passing and reveal rules
- `lib/presence.ts`: when the partner may speak
- `lib/lines.ts`: what it says during a session
- `lib/limit.ts`: how many calls each visitor may make
- `lib/vault.ts`: encrypts the answer key, because the browser carries it between requests

## Limits

- The question and ideas are generated. The fact check catches many errors, not all. Paste notes for anything that matters.
- The 0.6 marking threshold was picked on 20 hand-labelled answers (2 mistakes in 60 marks), so treat it as a starting point.
- One recording is at most 29 seconds. Several can be added to one answer.
- History lives in one browser. There are no accounts.
- Visitors on one network share an address, so they share its rate limits. A whole classroom on one Wi-Fi may reach them.
