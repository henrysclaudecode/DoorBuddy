import { HttpError, json, serve } from "../_shared/http.ts";
import { callJson, MODELS } from "../_shared/claude.ts";
import { z } from "../_shared/deps.ts";

const Body = z.object({
  industry: z.string().max(60),
  role: z.enum(["company", "owner"]),
  objection: z.string().max(200),
  answer: z.string().max(1500),
});
const Rating = z.object({
  rating: z.enum(["strong", "okay", "weak"]),
  feedback: z.string().describe("One or two sentences: what worked and what to change"),
  example: z.string().describe("A strong example answer, spoken naturally, under 40 words"),
});

serve(async ({ req, db, user }) => {
  const body = Body.safeParse(await req.json().catch(() => ({})));
  if (!body.success) throw new HttpError(400, "Invalid request");
  const { industry, role, objection, answer } = body.data;
  const result = answer.trim()
    ? await callJson({
      model: MODELS.utility,
      system: "You are a door-to-door sales trainer rating a rep's spoken answer to a homeowner objection. Strong answers acknowledge, ask a question to find the real concern, and stay honest (no fake urgency, false free claims, insurance promises, or posing as the utility/city).",
      messages: [{ role: "user", content: `Industry: ${industry}. Rep ${role === "owner" ? "owns the business" : "knocks for a company"}.\nObjection: "${objection}"\nRep's answer: "${answer}"` }],
      schema: Rating,
      maxTokens: 1500,
      effort: "low",
    })
    : { rating: "weak" as const, feedback: "No answer in time. Even a short acknowledgement plus a question beats freezing.", example: "" };

  await db.from("drill_results").insert({ user_id: user.id, industry, objection, answer, rating: result.rating });
  return json(result);
});
