import { HttpError, json, serve } from "../_shared/http.ts";
import { callJson, MODELS } from "../_shared/claude.ts";
import { z } from "../_shared/deps.ts";
import { industryInfo, PersonaSchema, personaPrompt, rollSeed, startPatience } from "../_shared/persona.ts";
import type { Turn } from "../_shared/homeowner.ts";

const Body = z.object({
  industry: z.string(),
  industryOther: z.string().max(60).optional(),
  role: z.enum(["company", "owner"]),
  difficulty: z.enum(["random", "easy", "medium", "hard"]).default("random"),
  firstKnock: z.boolean().default(false),
});

const WEEKLY_LIMIT = Number(Deno.env.get("KNOCKS_PER_WEEK_LIMIT") ?? "150");

serve(async ({ req, db, user }) => {
  const body = Body.safeParse(await req.json().catch(() => ({})));
  if (!body.success) throw new HttpError(400, "Invalid request");
  const { industry, industryOther, role, difficulty, firstKnock } = body.data;

  // Per-user knock limit (cost control), counted over a rolling 7 days.
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const { count } = await db.from("knocks").select("id", { count: "exact", head: true })
    .eq("user_id", user.id).gte("started_at", since);
  if ((count ?? 0) >= WEEKLY_LIMIT) {
    throw new HttpError(429, "You've hit this week's practice limit. It resets in a few days.");
  }

  // Close out any knock left live by a dropped connection.
  await db.from("knocks").update({ status: "ended", outcome: "loss", ending: "Connection dropped", ended_at: new Date().toISOString() })
    .eq("user_id", user.id).eq("status", "live");

  const info = industryInfo(industry, industryOther);
  const seed = rollSeed(difficulty, firstKnock);
  const generated = await callJson({
    model: MODELS.homeowner,
    system: "You write realistic homeowner personas for door-to-door sales practice. Output only the requested fields.",
    messages: [{ role: "user", content: personaPrompt(seed, info, role) }],
    schema: PersonaSchema,
    maxTokens: 2000,
    effort: "low",
  });
  const persona = { ...seed, ...generated };
  const opening: Turn = { speaker: "homeowner", text: generated.opening_line, atMs: 0, patience: startPatience(seed.difficulty) };

  const { data, error } = await db.from("knocks").insert({
    user_id: user.id,
    industry: info.key,
    industry_label: info.label,
    role,
    difficulty_picked: difficulty,
    difficulty: seed.difficulty,
    persona,
    patience: startPatience(seed.difficulty),
    turns: [opening],
  }).select("id, started_at").single();
  if (error) throw error;

  // Only non-secret details go to the app: no difficulty, concern or patience.
  return json({
    knockId: data.id,
    startedAt: data.started_at,
    opening: generated.opening_line,
    voice: seed.voice,
    ambience: seed.ambience,
    homeownerName: generated.name,
    // What you'd see at a real door: who they are and how they look right now.
    homeowner: { name: generated.name, age: seed.age, gender: seed.voice.gender, mood: seed.mood },
  });
});
