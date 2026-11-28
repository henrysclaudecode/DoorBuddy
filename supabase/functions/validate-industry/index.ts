import { HttpError, json, serve } from "../_shared/http.ts";
import { callJson, MODELS } from "../_shared/claude.ts";
import { z } from "../_shared/deps.ts";

const Body = z.object({ text: z.string().trim().min(1).max(60) });
const Verdict = z.object({
  ok: z.boolean().describe("True only if this is a real home service sold door to door to homeowners"),
  label: z.string().describe("Clean, short title-case name of the service, e.g. 'Gutter cleaning'"),
  reason: z.string().describe("If not ok: one short, friendly sentence, e.g. \"That doesn't look like a door-to-door service. Try something like 'gutter cleaning'.\""),
});

serve(async ({ req }) => {
  const body = Body.safeParse(await req.json().catch(() => ({})));
  if (!body.success) throw new HttpError(400, "Type the service you sell.");
  const verdict = await callJson({
    model: MODELS.utility,
    system: "You check whether user-typed text names a home service that reps sell door to door (e.g. gutter cleaning, lawn care, security systems, internet, fencing). Reject gibberish, non-services, and things not sold to homeowners at the door.",
    messages: [{ role: "user", content: body.data.text }],
    schema: Verdict,
    maxTokens: 1000,
    effort: "low",
  });
  return json(verdict);
});
