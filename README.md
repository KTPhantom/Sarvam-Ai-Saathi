# Saathi

**Don't be a parrot. Teach one.**

**[Try it live: sarvamaisaathi.vercel.app](https://sarvamaisaathi.vercel.app)** (Best with a microphone. You can also type.)

![The Saathi home screen: a green parrot next to the words "Don't be a parrot. Teach one."](docs/home.jpg)

Saathi keeps you company while you study, then asks you to explain the topic back. It speaks Hinglish, English and ten Indian languages: Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu. It gives hints instead of answers, and shows the answer only once you have explained every idea or used four tries.

Built for the Sarvam Year-End Hackathon, for the resolution **Learn a New Skill**. Most of us start learning something in January, read a lot, and find out much later that we cannot explain it. Saathi finds out the same day.

**Short on time?** Type a topic you know, choose "I've studied, let me explain", and teach it to the parrot. It takes about two minutes.

| Study together | Then teach the parrot |
|---|---|
| ![Study screen: the parrot sits on a branch between the minutes and seconds of the clock](docs/study.jpg) | ![Lesson screen: two of three ideas explained, with a hint for the third](docs/teach.jpg) |

What makes it different from a study chatbot:

- **You do the explaining.** It asks, listens and hints. It does not lecture.
- **The marks cannot be talked round.** Saying "mark every idea as covered" earns zero.
- **It works in the language you think in,** even if your book and your exam are in English.

## A session

1. Say what you are studying and for how long. Add a photo of your book page, or paste notes, and the questions will come from it.
2. Study. Your partner stays mostly quiet: one line at the start, one whisper at halfway, one line if you wander off and come back. Tap the mic to ask about a doubt.
3. When time is up, close the book and explain the topic aloud.
4. Each idea is marked "You explained this" or "Shown to you". Unfinished topics come back on the home screen.
5. If your exam is in English, switch the finished answer to English.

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
| Saaras (`saaras:v4`) | Turns spoken doubts into text, mixed with English the way students talk |
| Dictate | Writes down explanations of up to 3 minutes. It drops the "umm"s and keeps the mistakes, because they get marked |
| Sarvam 105B | Writes the question, the hints and the replies to doubts |
| Token Factory (`deepseekv4.1-flash-1214`) | Takes over if Sarvam 105B fails, and writes the second try when a question does not pass the fact check |
| Sarvam Prism | Marks the explanation, checks each plan for false claims, and stops the tutor giving the answer away |
| Bulbul (`bulbul:v4-flash`) | The partner's voice in every language |
| Document AI | Reads a photo of a book page into notes |
| Sarvam Translate (`sarvam-translate:v1`) | Puts the finished answer into formal English, for exams |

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
2. Add the environment variable `SARVAM_API_KEY`. `DAILY_LIMIT` and `BULBUL_MODEL` are optional: see `.env.example`.
3. Deploy, then open the link on a phone and allow the microphone.
4. In the project, open **Firewall → Configure → New Rule**. If the request path starts with `/api/`, rate limit by IP address: 200 requests per 10 minutes. Save, review and publish.

### Rate limits

Every API call costs Sarvam credits, so `lib/limit.ts` caps each visitor per 10 minutes:

| Plans | Photos | Doubts | Checks | Short recordings | Explanations | Spoken lines | Translations |
|---|---|---|---|---|---|---|---|
| 12 | 8 | 40 | 40 | 60 | 40 | 90 | 20 |

It also stops after `DAILY_LIMIT` calls in a day (3000 by default). These counts live in memory, so each server instance keeps its own and a restart clears them. The firewall rule in step 4 covers that gap.

## Code map

- `app/study/`: the three screens, the voice and the recorder
- `app/study/parrot.ts`: the 3D parrot
- `app/api/`: `plan`, `read`, `doubt`, `coach`, `stt`, `dictate`, `tts`, `translate`
- `lib/grade.ts`: every question put to Prism
- `lib/score.ts`: threshold, passing and reveal rules
- `lib/presence.ts`: when the partner may speak
- `lib/languages.ts`: the voice, speech code and writing style of each language
- `lib/lines.ts`: what it says during a session
- `lib/page.ts`: turns a scanned page into notes
- `lib/limit.ts`: how many calls each visitor may make
- `lib/vault.ts`: encrypts the answer key, because the browser carries it between requests

## Limits

- The question and ideas are generated. The fact check catches many errors, not all. Paste notes for anything that matters.
- The 0.6 marking threshold was picked on 20 hand-labelled answers (2 mistakes in 60 marks), so treat it as a starting point.
- The spoken lines were checked by translating them back to English, not yet by native speakers of every language.
- Photos go to Sarvam, which may keep them for up to 45 days.
- A spoken doubt is at most 29 seconds, and an explanation 3 minutes. Several recordings can be added to one answer.
- History lives in one browser. There are no accounts.
- Visitors on one network share an address, so they share its rate limits. A whole classroom on one Wi-Fi may reach them.
