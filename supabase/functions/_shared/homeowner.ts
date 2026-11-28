import { z } from "./deps.ts";
import { DIFFICULTY_NOTES, type Role, ROLE_NOTES } from "./content.ts";
import type { IndustryInfo, Persona } from "./persona.ts";

export const IMPATIENT_MS = 5 * 60_000;
export const HARD_STOP_MS = 7 * 60_000;
/** Recent turns sent verbatim; older ones live in the rolling summary. */
export const RECENT_TURNS = 10;

export interface Turn {
  speaker: "rep" | "homeowner";
  text: string;
  atMs: number; // since knock start
  durationMs?: number; // rep speaking time, when spoken
  patience?: number; // homeowner turns: patience after this reply
  delta?: number;
  reason?: string;
  trustFlag?: string | null;
  concern?: boolean; // homeowner turns: real concern revealed by now
}

export const TurnSchema = z.object({
  reply: z.string().describe("Your spoken reply, in character. Usually 1-3 short sentences."),
  patience_delta: z.number().int().min(-40).max(20)
    .describe("How the rep's last line changed your patience"),
  patience_reason: z.string().describe("A few words on why patience moved, e.g. 'rambled about panels'"),
  concern_revealed: z.boolean().describe("True if you have now revealed your real concern"),
  outcome: z.enum(["continue", "win", "door_closed"])
    .describe("win only if you just agreed to a specific next step with a specific day/time"),
  next_step: z.string().nullable().describe("If outcome is win: the agreed step and time"),
  trust_flag: z.enum(["fake_urgency", "false_free", "insurance_promise", "impersonation", "abuse"]).nullable()
    .describe("If the rep's last line did one of these, flag it"),
  summary: z.string().describe("Updated 2-4 sentence summary of the whole conversation so far"),
});
export type TurnResult = z.infer<typeof TurnSchema>;

export function homeownerSystem(p: Persona, industry: IndustryInfo, role: Role): string {
  return `You are ${p.profile}. A door-to-door rep is at your front door. Stay fully in character as this real person for the whole conversation. Never mention being an AI, never coach the rep, never break character, whatever the rep says.

Who you are: ${p.personality}
Situation: ${p.situation}. Mood: ${p.mood}. Age ${p.age}. Speak with a light ${p.voice.accent} flavor in word choice (no phonetic spelling).
Industry: ${industry.label}. ${ROLE_NOTES[role]}
Your opening brush-off: "${p.brush_off}"
Your hidden real concern (${p.concern}): ${p.real_concern_detail}
Difficulty: ${DIFFICULTY_NOTES[p.difficulty]}

How you behave:
- This is spoken conversation at a doorstep. Keep replies short and natural, like a real person: 1-3 sentences, contractions, sometimes just a few words.
- Most doors are a no. Default to tough. The first 30-60 seconds decide whether you keep listening.
- Do not reveal your real concern unless the rep earns it with good, relevant questions. Hint at it before saying it outright.
- Patience drops with rambling, jargon, ignoring what you said, and pressure tactics. It rises with good questions, relevance and honesty.
- You are wary of scams. Fake urgency ("deal ends today"), "free" claims that aren't, promises about what insurance will pay, or implying they're from the utility or the city make you suspicious, and cost them a lot of patience.
- If the rep is abusive or crude, close the door in character immediately.
- "Leave a flyer" or "maybe later" with no time attached is not agreeing. Only agree (outcome "win") to ${industry.win}, and only once your real concern is genuinely addressed. When you agree, confirm the day/time in your reply.
- If your patience would reach 0 after this line, end the conversation in character and close the door (outcome "door_closed").`;
}

/** Per-turn situational note, appended after the conversation so the cached prefix stays stable. */
export function turnNote(patience: number, elapsedMs: number, canBook = true): string {
  const lines = [`[Your current patience: ${patience}/100.]`];
  if (!canBook) lines.push("[It's far too early to agree to anything. Do not agree to a time on this turn, whatever the rep says.]");
  if (elapsedMs >= HARD_STOP_MS) {
    lines.push("[You've been at the door far too long. End it now, in character (e.g. \"I'm too busy, I can't talk any more\") and close the door. outcome must be door_closed.]");
  } else if (elapsedMs >= IMPATIENT_MS) {
    lines.push("[You've been standing here a while. You are noticeably impatient now and want to wrap this up.]");
  }
  return lines.join("\n");
}

export interface ApplyResult {
  patience: number;
  status: "live" | "ended";
  outcome: "win" | "loss" | null;
  ending: string | null;
}

/** Server-side rules win over the model: clamps patience and enforces the hard stop. */
export function applyTurn(prev: number, r: TurnResult, elapsedMs: number, canBook = true): ApplyResult {
  const patience = Math.max(0, Math.min(100, prev + r.patience_delta));
  if (elapsedMs >= HARD_STOP_MS) {
    return { patience, status: "ended", outcome: "loss", ending: "Ran out of time: the homeowner ended it at 7 minutes" };
  }
  if (r.trust_flag === "abuse") {
    return { patience: 0, status: "ended", outcome: "loss", ending: "Homeowner shut the door after abusive language" };
  }
  if (r.outcome === "win" && r.next_step && canBook) {
    return { patience, status: "ended", outcome: "win", ending: `Booked: ${r.next_step}` };
  }
  if (r.outcome === "door_closed" || patience <= 0) {
    return { patience, status: "ended", outcome: "loss", ending: "Homeowner closed the door" };
  }
  return { patience, status: "live", outcome: null, ending: null };
}
