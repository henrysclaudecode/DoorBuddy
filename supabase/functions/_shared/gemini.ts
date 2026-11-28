import { z } from "./deps.ts";
import { HttpError } from "./http.ts";
import type { Effort } from "./claude.ts";

// Gemini provider (LLM_PROVIDER=gemini): free tier for testing. Same contract
// as the Claude path: a system prompt, chat messages and a zod schema in, a
// validated object out.
export const GEMINI_MODELS = {
  homeowner: Deno.env.get("GEMINI_HOMEOWNER_MODEL") ?? Deno.env.get("GEMINI_MODEL") ?? "gemini-3.5-flash-lite",
  scoring: Deno.env.get("GEMINI_SCORING_MODEL") ?? Deno.env.get("GEMINI_MODEL") ?? "gemini-3.5-flash-lite",
  utility: Deno.env.get("GEMINI_UTILITY_MODEL") ?? Deno.env.get("GEMINI_MODEL") ?? "gemini-3.5-flash-lite",
};

export interface ChatMessage { role: "user" | "assistant"; content: string }

type Json = Record<string, unknown>;

/** zod → JSON Schema in the subset Gemini accepts (no $schema; nullable as a type array). */
export function toGeminiSchema(schema: z.ZodType): Json {
  const raw = z.toJSONSchema(schema) as Json;
  return clean(raw) as Json;
}

function clean(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(clean);
  if (!node || typeof node !== "object") return node;
  const n = { ...(node as Json) };
  delete n.$schema;
  // { anyOf: [X, { type: "null" }] } → X with type [X.type, "null"]
  if (Array.isArray(n.anyOf)) {
    const parts = n.anyOf as Json[];
    const nonNull = parts.filter((p) => p.type !== "null");
    if (nonNull.length === 1 && parts.length === 2) {
      const inner = clean(nonNull[0]) as Json;
      const merged: Json = { ...inner, type: [inner.type, "null"] };
      if (Array.isArray(inner.enum)) merged.enum = [...(inner.enum as unknown[]), null];
      for (const k of ["description", "title"]) if (n[k] && !merged[k]) merged[k] = n[k];
      return merged;
    }
  }
  for (const [k, v] of Object.entries(n)) n[k] = clean(v);
  return n;
}

export function toGeminiContents(messages: ChatMessage[]) {
  return messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
}

/** Flash-Lite models support "minimal"; other Gemini 3.x flash models start at "low". */
function thinkingLevel(model: string, effort: Effort): string {
  const lite = model.includes("lite");
  if (effort === "low") return lite ? "minimal" : "low";
  if (effort === "medium") return lite ? "low" : "medium";
  return "high";
}

export async function geminiJson<T extends z.ZodType>(opts: {
  model: string;
  system: string;
  messages: ChatMessage[];
  schema: T;
  maxTokens: number;
  effort: Effort;
}): Promise<z.infer<T>> {
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${opts.model}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: opts.system }] },
      contents: toGeminiContents(opts.messages),
      generationConfig: {
        responseMimeType: "application/json",
        responseJsonSchema: toGeminiSchema(opts.schema),
        maxOutputTokens: opts.maxTokens,
        thinkingConfig: { thinkingLevel: thinkingLevel(opts.model, opts.effort) },
      },
    }),
  });
  if (res.status === 429) throw new HttpError(429, "The free AI limit was reached. Wait a minute and try again.");
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 500)}`);

  const data = await res.json() as {
    candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    promptFeedback?: { blockReason?: string };
  };
  const cand = data.candidates?.[0];
  if (!cand) throw new Error(`Gemini returned no answer (${data.promptFeedback?.blockReason ?? "unknown"})`);
  if (cand.finishReason === "MAX_TOKENS") throw new Error("Gemini answer was cut off (MAX_TOKENS)");
  const text = (cand.content?.parts ?? []).filter((p) => !p.thought && p.text).map((p) => p.text).join("");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`Gemini returned non-JSON: ${text.slice(0, 200)}`);
  }
  const checked = opts.schema.safeParse(parsed);
  if (!checked.success) throw new Error(`Gemini answer didn't match the schema: ${checked.error.message.slice(0, 300)}`);
  return checked.data as z.infer<T>;
}
