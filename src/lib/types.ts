export type Role = "company" | "owner";
export type Difficulty = "easy" | "medium" | "hard";
export type DifficultyPick = "random" | Difficulty;
export type InputMode = "handsfree" | "hold" | "text";

export interface Profile {
  industry: string; // pack key or "other"
  industryLabel: string;
  role: Role;
}

export interface Settings {
  sounds: boolean;
  captions: boolean;
  saveAudio: boolean;
  inputMode: InputMode;
  reminders: boolean;
  reminderHour: number;
}

export interface Goals {
  sessions: number; // knocks per week
  approval: number; // % wins per week
}

export interface ScorePart { score: number; note: string }

export interface Scorecard {
  knockId: string;
  total: number;
  outcome: "win" | "loss";
  ending: string;
  difficulty: Difficulty;
  industry: string;
  persona: { name: string; profile: string; brushOff: string; realConcern: string };
  parts: {
    opener: ScorePart; clarity: ScorePart; discovery: ScorePart;
    objectionHandling: ScorePart; close: ScorePart; delivery: ScorePart;
  };
  trustPenalty: { points: number; reasons: string[] };
  oneFix: string;
  tip: { turn_index: number; their_line: string; better_line: string; why: string };
  lostTurnIndex: number | null;
  timeline: { turnIndex: number; patience: number; reason: string }[];
  deliveryStats: { talkRatio: number; fillerCount: number; wordsPerMinute: number | null; repWords: number };
  transcript: { speaker: "rep" | "homeowner"; text: string; atMs: number }[];
  milestones?: { pastBrushOff: boolean; concernFound: boolean; booked: boolean };
  startedAt: string;
  endedAt: string | null;
}

/** What the app keeps per knock. `scorecard` is null if scoring failed (e.g. dropped connection). */
export interface KnockRecord {
  id: string;
  startedAt: string;
  outcome: "win" | "loss";
  total: number | null;
  ending: string;
  scorecard: Scorecard | null;
  door?: { paint: number; number: number };
  homeownerName?: string;
  localTranscript: { speaker: "rep" | "homeowner"; text: string; audioUri?: string }[];
}

export interface DrillResult {
  objection: string;
  answer: string;
  rating: "strong" | "okay" | "weak";
  feedback: string;
  example: string;
}
