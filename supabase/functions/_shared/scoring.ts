import { z } from "./deps.ts";
import type { Turn } from "./homeowner.ts";

const FILLERS = ["um", "uh", "like", "you know", "basically", "literally", "kind of", "sort of", "i mean"];

export interface DeliveryStats {
  talkRatio: number; // rep share of words, 0..1
  fillerCount: number;
  wordsPerMinute: number | null; // only when spoken durations are known
  repWords: number;
}

function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z']+/g) ?? [];
}

export function deliveryStats(turns: Turn[]): DeliveryStats {
  let rep = 0, home = 0, fillers = 0, spokenWords = 0, spokenMs = 0;
  for (const t of turns) {
    const w = words(t.text);
    if (t.speaker === "homeowner") { home += w.length; continue; }
    rep += w.length;
    const joined = ` ${w.join(" ")} `;
    for (const f of FILLERS) fillers += joined.split(` ${f} `).length - 1;
    if (t.durationMs && t.durationMs > 0) { spokenWords += w.length; spokenMs += t.durationMs; }
  }
  return {
    talkRatio: rep + home === 0 ? 0 : Math.round((rep / (rep + home)) * 100) / 100,
    fillerCount: fillers,
    wordsPerMinute: spokenMs > 0 ? Math.round(spokenWords / (spokenMs / 60_000)) : null,
    repWords: rep,
  };
}

const part = (max: number, what: string) =>
  z.object({
    score: z.number().int().min(0).max(max).describe(`0-${max}: ${what}`),
    note: z.string().describe("One short sentence of evidence from the transcript"),
  });

export const ScoreSchema = z.object({
  opener: part(15, "Did they earn attention in the first 10 seconds?"),
  clarity: part(15, "Did the homeowner understand what they offer?"),
  discovery: part(20, "Did they ask questions and uncover the hidden concern?"),
  objection_handling: part(20, "Did they get past the brush-off and answer the real concern?"),
  close: part(20, "Did they ask for a specific next step with a time?"),
  delivery: part(10, "Talk ratio, filler words, pace"),
  trust_penalty: z.object({
    points: z.number().int().min(0).max(30),
    reasons: z.array(z.string()).describe("Each fake-urgency, false-free, insurance-promise or impersonation moment"),
  }),
  tip: z.object({
    turn_index: z.number().int().describe("Index in the transcript of the rep line where it went wrong"),
    their_line: z.string().describe("The rep's exact line"),
    better_line: z.string().describe("A better line to try on the next door, in natural spoken words"),
    why: z.string().describe("One sentence"),
  }),
  one_fix: z.string().describe("The single most important thing to try on the next door, under 15 words"),
  lost_them_turn_index: z.number().int().nullable()
    .describe("Transcript index of the rep line where the door was effectively lost, or null if it was a win"),
});
export type ScoreResult = z.infer<typeof ScoreSchema>;

export function totalScore(s: ScoreResult, abusive: boolean): number {
  const raw = s.opener.score + s.clarity.score + s.discovery.score +
    s.objection_handling.score + s.close.score + s.delivery.score;
  const penalty = abusive ? raw : s.trust_penalty.points; // abuse zeroes the knock
  return Math.max(0, Math.min(100, raw - penalty));
}

export function transcriptText(turns: Turn[]): string {
  return turns
    .map((t, i) => `[${i}] ${t.speaker === "rep" ? "REP" : "HOMEOWNER"}: ${t.text}`)
    .join("\n");
}
