import { SarvamAIClient } from "sarvamai";

const apiSubscriptionKey = process.env.SARVAM_API_KEY;
if (!apiSubscriptionKey) throw new Error("SARVAM_API_KEY is not set");

const client = new SarvamAIClient({ apiSubscriptionKey });

const response = await client.chat.completions({
  model: "sarvam-105b",
  messages: [{ role: "user", content: "Explain overfitting in two sentences of Hinglish." }],
});

console.log(response.choices[0].message.content);
