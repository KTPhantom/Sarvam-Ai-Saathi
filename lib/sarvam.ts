import { parseObject, text } from "./score";

const BASE = "https://api.sarvam.ai";

/** Sends the body if there is one, and reads otherwise. */
export async function sarvam<T>(path: string, body?: FormData | object): Promise<T> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is not set");

  const isForm = body instanceof FormData;
  const res = await fetch(BASE + path, {
    method: body ? "POST" : "GET",
    headers: {
      "api-subscription-key": key,
      ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
    },
    body: isForm ? body : body && JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });

  if (!res.ok) throw new Error(`Sarvam ${path} failed (${res.status}): ${await res.text()}`);
  return res.json() as Promise<T>;
}

/** Asks Sarvam 105B for a JSON object with exactly these text fields. Tries twice, because a reply can be cut off. */
export async function ask<K extends string>(
  system: string,
  user: string,
  fields: K[],
  maxTokens: number,
): Promise<Record<K, string>> {
  const attempt = async (temperature: number) => {
    const data = await sarvam<{ choices: { message: { content: string | null } }[] }>("/v1/chat/completions", {
      model: "sarvam-105b",
      reasoning_effort: null,
      temperature,
      max_tokens: maxTokens,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "reply",
          strict: true,
          schema: {
            type: "object",
            properties: Object.fromEntries(fields.map((f) => [f, { type: "string" }])),
            required: fields,
            additionalProperties: false,
          },
        },
      },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });
    const reply = parseObject(data.choices[0].message.content ?? "");
    const result = Object.fromEntries(fields.map((f) => [f, text(reply[f])])) as Record<K, string>;
    const empty = fields.find((f) => !result[f]);
    if (empty) throw new Error(`The model left "${empty}" empty`);
    return result;
  };
  return attempt(0.2).catch(() => attempt(0.6));
}

export function failure(error: unknown) {
  console.error(error);
  if (String(error).includes("failed (429)")) {
    return Response.json({ error: "Saathi is very busy. Please try again in a minute." }, { status: 503 });
  }
  return Response.json({ error: "Something went wrong. Please try again." }, { status: 502 });
}
