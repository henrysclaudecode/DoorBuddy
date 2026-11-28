import { HttpError, json, serve } from "../_shared/http.ts";
import { callJson, MODELS } from "../_shared/claude.ts";
import { z } from "../_shared/deps.ts";
import type { Turn } from "../_shared/homeowner.ts";
import { industryInfo, type Persona, startPatience } from "../_shared/persona.ts";
import { deliveryStats, type ScoreResult, ScoreSchema, totalScore, transcriptText } from "../_shared/scoring.ts";

const Body = z.object({ knockId: z.string().uuid() });

const RUBRIC = `You score door-to-door sales practice knocks. Be specific, fair and direct, like a great field trainer.
Score each part against the transcript only. A win requires a specific next step with a time.
Trust penalty: deduct for fake urgency, false "free" claims, promising what insurance will pay, or implying the rep is from the utility or the city.
The tip must quote the rep's exact line where it went wrong and offer a better line to say instead.`;

serve(async ({ req, db, user }) => {
  const body = Body.safeParse(await req.json().catch(() => ({})));
  if (!body.success) throw new HttpError(400, "Invalid request");

  const { data: knock } = await db.from("knocks").select("*")
    .eq("id", body.data.knockId).eq("user_id", user.id).single();
  if (!knock) throw new HttpError(404, "Knock not found");
  if (knock.status === "scored" && knock.scorecard) return json(knock.scorecard);

  // Rep walked away or the connection dropped: it ends as a loss, transcript kept.
  if (knock.status === "live") {
    knock.outcome = "loss";
    knock.ending = "You walked away from the door";
    knock.ended_at = new Date().toISOString();
  }

  const persona = knock.persona as Persona;
  const turns = knock.turns as Turn[];
  const info = industryInfo(knock.industry, knock.industry_label);
  const delivery = deliveryStats(turns);
  const abusive = turns.some((t) => t.trustFlag === "abuse");
  const repTurns = turns.filter((t) => t.speaker === "rep").length;

  let s: ScoreResult;
  if (repTurns === 0) {
    const zero = { score: 0, note: "You didn't say anything." };
    s = {
      opener: zero, clarity: zero, discovery: zero, objection_handling: zero, close: zero, delivery: zero,
      trust_penalty: { points: 0, reasons: [] },
      tip: { turn_index: 0, their_line: "", better_line: "Hi! Quick one, I'm working with your neighbors on " + info.label.toLowerCase() + " this week.", why: "Any honest, relevant opener beats walking away." },
      one_fix: "Say a short, relevant opener before the door closes.",
      lost_them_turn_index: null,
    };
  } else {
    s = await callJson({
      model: MODELS.scoring,
      system: RUBRIC,
      messages: [{
        role: "user",
        content: `Industry: ${info.label}. A win is ${info.win}.
Rep role: ${knock.role === "owner" ? "owns the business" : "knocks for a company"}.
Homeowner: ${persona.profile}. Brush-off: "${persona.brush_off}". Hidden real concern: ${persona.real_concern_detail}
Outcome: ${knock.outcome} (${knock.ending}).
Delivery stats: rep talk ratio ${Math.round(delivery.talkRatio * 100)}%, filler words ${delivery.fillerCount}, pace ${delivery.wordsPerMinute ?? "unknown"} wpm.

Transcript:
${transcriptText(turns)}`,
      }],
      schema: ScoreSchema,
      maxTokens: 8000,
      effort: "medium",
    });
  }

  const start = startPatience(persona.difficulty);
  const scorecard = {
    knockId: knock.id,
    total: totalScore(s, abusive),
    outcome: knock.outcome,
    ending: knock.ending,
    difficulty: persona.difficulty,
    industry: info.label,
    persona: { name: persona.name, profile: persona.profile, brushOff: persona.brush_off, realConcern: persona.real_concern_detail },
    parts: {
      opener: s.opener, clarity: s.clarity, discovery: s.discovery,
      objectionHandling: s.objection_handling, close: s.close, delivery: s.delivery,
    },
    trustPenalty: abusive ? { points: 100, reasons: ["Abusive language: the knock scores zero"] } : s.trust_penalty,
    oneFix: s.one_fix,
    tip: s.tip,
    lostTurnIndex: knock.outcome === "win" ? null : s.lost_them_turn_index,
    timeline: [
      { turnIndex: 0, patience: start, reason: "Door opens" },
      ...turns.flatMap((t, i) => t.speaker === "homeowner" && i > 0 ? [{ turnIndex: i, patience: t.patience ?? start, reason: t.reason ?? "" }] : []),
    ],
    deliveryStats: delivery,
    // How far the rep got: shown as the labeled milestone path on the scorecard.
    milestones: {
      pastBrushOff: knock.outcome === "win" || turns.some((t) => t.concern) || turns.filter((t) => t.speaker === "homeowner").length >= 3,
      concernFound: turns.some((t) => t.concern),
      booked: knock.outcome === "win",
    },
    transcript: turns.map((t) => ({ speaker: t.speaker, text: t.text, atMs: t.atMs })),
    startedAt: knock.started_at,
    endedAt: knock.ended_at,
  };

  const { error } = await db.from("knocks").update({
    status: "scored", outcome: knock.outcome, ending: knock.ending, ended_at: knock.ended_at, scorecard,
  }).eq("id", knock.id);
  if (error) throw error;
  return json(scorecard);
});
