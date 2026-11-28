import type { z } from "./deps.ts";
import { CLAUDE_MODELS, claudeJson, type Effort } from "./claude.ts";
import { type ChatMessage, GEMINI_MODELS, geminiJson } from "./gemini.ts";

// One switch for the homeowner brain and scoring:
//   LLM_PROVIDER=gemini     free tier, for testing (default)
//   LLM_PROVIDER=anthropic  Claude, as the PRD intends for the beta
export type Role = "homeowner" | "scoring" | "utility";

export function provider(): "gemini" | "anthropic" {
  return (Deno.env.get("LLM_PROVIDER") ?? "gemini") === "anthropic" ? "anthropic" : "gemini";
}

export function callJson<T extends z.ZodType>(opts: {
  role: Role;
  system: string;
  messages: ChatMessage[];
  schema: T;
  maxTokens: number;
  effort: Effort;
}): Promise<z.infer<T>> {
  const { role, ...rest } = opts;
  return provider() === "anthropic"
    ? claudeJson({ ...rest, model: CLAUDE_MODELS[role] })
    : geminiJson({ ...rest, model: GEMINI_MODELS[role] });
}
