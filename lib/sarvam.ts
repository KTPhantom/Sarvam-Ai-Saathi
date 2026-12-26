import { parseObject, text } from "./score";

const BASE = "https://api.sarvam.ai";

/** Sarvam 105B writes everything. If it fails, an open model on Token Factory takes over, so one failing model does not end a session. */
export const WRITER = "sarvam-105b";
export const BACKUP = "deepseekv4.1-flash-1214";

type Options = { method?: "GET" | "POST" | "DELETE"; timeoutMs?: number };

/** Sends the body if there is one, and reads otherwise. */
export async function sarvam<T>(path: string, body?: FormData | object, options: Options = {}): Promise<T> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is not set");

  const isForm = body instanceof FormData;
  const res = await fetch(BASE + path, {
    method: options.method ?? (body ? "POST" : "GET"),
    headers: {
      "api-subscription-key": key,
      ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
    },
    body: isForm ? body : body && JSON.stringify(body),
    signal: AbortSignal.timeout(options.timeoutMs ?? 30_000),
  });

  if (!res.ok) throw new Error(`Sarvam ${path} failed (${res.status}): ${await res.text()}`);
  return (res.status === 204 ? undefined : res.json()) as Promise<T>;
}

/** Asks for a JSON object with exactly these text fields. The second model gets its turn if the first one fails. */
export async function ask<K extends string>(
  system: string,
  user: string,
  fields: K[],
  maxTokens: number,
  models: [string, string] = [WRITER, BACKUP],
): Promise<Record<K, string>> {
  const attempt = async (model: string) => {
    const data = await sarvam<{ choices: { message: { content: string | null } }[] }>(
      // On /v2, Sarvam 105B often answers in English whatever language it is asked for. The open models are only on /v2.
      model === WRITER ? "/v1/chat/completions" : "/v2/chat/completions", {
      model,
      // Each model has its own way to turn thinking off.
      reasoning_effort: model === WRITER ? null : "none",
      temperature: 0.2,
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
    }, { timeoutMs: 15_000 });
    const reply = parseObject(data.choices[0].message.content ?? "");
    const result = Object.fromEntries(fields.map((f) => [f, text(reply[f])])) as Record<K, string>;
    const empty = fields.find((f) => !result[f]);
    if (empty) throw new Error(`The model left "${empty}" empty`);
    return result;
  };
  return attempt(models[0]).catch((error) => {
    console.warn(error);
    return attempt(models[1]);
  });
}

export function failure(error: unknown) {
  console.error(error);
  if (String(error).includes("failed (429)")) {
    return Response.json({ error: "Saathi is very busy. Please try again in a minute." }, { status: 503 });
  }
  return Response.json({ error: "Something went wrong. Please try again." }, { status: 502 });
}
