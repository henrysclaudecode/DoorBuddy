import { HttpError, json, serve } from "../_shared/http.ts";
import { callJson, MODELS } from "../_shared/claude.ts";
import { z } from "../_shared/deps.ts";
import { applyTurn, homeownerSystem, type Turn, TurnSchema, turnNote } from "../_shared/homeowner.ts";
import { industryInfo, type Persona } from "../_shared/persona.ts";
import { MIN_REP_TURNS_TO_BOOK } from "../_shared/content.ts";
import { buildMessages } from "../_shared/messages.ts";

const Body = z.object({
  knockId: z.string().uuid(),
  text: z.string().trim().min(1).max(1500), // per-turn input cap
  durationMs: z.number().int().positive().optional(),
});

serve(async ({ req, db, user }) => {
  const body = Body.safeParse(await req.json().catch(() => ({})));
  if (!body.success) throw new HttpError(400, "Say something to the homeowner first.");
  const { knockId, text, durationMs } = body.data;

  const { data: knock } = await db.from("knocks").select("*")
    .eq("id", knockId).eq("user_id", user.id).single();
  if (!knock) throw new HttpError(404, "Knock not found");
  if (knock.status !== "live") {
    return json({ reply: null, ended: true, outcome: knock.outcome, ending: knock.ending, concernRevealed: (knock.turns as Turn[]).some((t) => t.concern) });
  }

  const persona = knock.persona as Persona;
  const elapsedMs = Date.now() - new Date(knock.started_at).getTime();
  const turns = [...(knock.turns as Turn[]), { speaker: "rep", text, atMs: elapsedMs, durationMs } as Turn];

  const repTurns = turns.filter((t) => t.speaker === "rep").length;
  const canBook = repTurns >= MIN_REP_TURNS_TO_BOOK[persona.difficulty];

  const result = await callJson({
    model: MODELS.homeowner,
    system: homeownerSystem(persona, industryInfo(knock.industry, knock.industry_label), knock.role),
    messages: buildMessages(turns, knock.summary, turnNote(knock.patience, elapsedMs, canBook)),
    schema: TurnSchema,
    maxTokens: 1500, // per-turn token cap
    effort: "low",
  });

  const applied = applyTurn(knock.patience, result, elapsedMs, canBook);
  // Sticky: once the real concern is out, it stays out. Shown live as a milestone.
  const concernRevealed = result.concern_revealed || (knock.turns as Turn[]).some((t) => t.concern);
  turns[turns.length - 1].trustFlag = result.trust_flag;
  turns.push({
    speaker: "homeowner",
    text: result.reply,
    atMs: Date.now() - new Date(knock.started_at).getTime(),
    patience: applied.patience,
    delta: applied.patience - knock.patience,
    reason: result.patience_reason,
    concern: concernRevealed,
  });

  const { error } = await db.from("knocks").update({
    turns,
    patience: applied.patience,
    summary: result.summary,
    status: applied.status,
    outcome: applied.outcome,
    ending: applied.ending,
    ended_at: applied.status === "ended" ? new Date().toISOString() : null,
  }).eq("id", knockId);
  if (error) throw error;

  return json({
    reply: result.reply,
    ended: applied.status === "ended",
    outcome: applied.outcome,
    ending: applied.ending,
    slam: applied.status === "ended" && applied.outcome === "loss" && applied.patience <= 10,
    concernRevealed,
  });
});
