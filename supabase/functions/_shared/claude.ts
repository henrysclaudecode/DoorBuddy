import { Anthropic, z, zodOutputFormat } from "./deps.ts";

// Claude provider (LLM_PROVIDER=anthropic). Model choices are env-configurable
// so latency can be tuned in the beta (PRD target: reply starts within ~1.5 s).
export const CLAUDE_MODELS = {
  homeowner: Deno.env.get("HOMEOWNER_MODEL") ?? "claude-opus-5-5",
  scoring: Deno.env.get("SCORING_MODEL") ?? "claude-opus-5-5",
  utility: Deno.env.get("UTILITY_MODEL") ?? "claude-opus-5-5",
};

export type Effort = "low" | "medium" | "high";

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  client ??= new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY") });
  return client;
}

/**
 * One structured-output call. Returns the parsed object or throws.
 * Server-side refusal fallback is enabled so a safety decline is retried on a
 * fallback model inside the same request instead of breaking the knock.
 */
export async function claudeJson<T extends z.ZodType>(opts: {
  model: string;
  system: string;
  messages: Anthropic.Beta.BetaMessageParam[];
  schema: T;
  maxTokens: number;
  effort: Effort;
}): Promise<z.infer<T>> {
  const response = await anthropic().beta.messages.parse({
    model: opts.model,
    max_tokens: opts.maxTokens,
    system: opts.system,
    messages: opts.messages,
    output_config: { effort: opts.effort, format: zodOutputFormat(opts.schema) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });
  if (response.stop_reason === "refusal") {
    throw new Error(`Model refused: ${response.stop_details?.category ?? "unknown"}`);
  }
  if (response.parsed_output == null) {
    throw new Error(`Unparseable model output (stop_reason=${response.stop_reason})`);
  }
  return response.parsed_output as z.infer<T>;
}
