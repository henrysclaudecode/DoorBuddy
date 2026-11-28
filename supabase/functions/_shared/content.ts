// Homeowner content packs. Drafts for the rep-review step in the PRD:
// edit these seeds, not the prompts, when reps give feedback.

export type Role = "company" | "owner";
export type Difficulty = "easy" | "medium" | "hard";

export interface IndustryPack {
  label: string;
  win: string; // what counts as a win for this industry
  objections: string[];
}

export const INDUSTRIES: Record<string, IndustryPack> = {
  solar: {
    label: "Solar",
    win: "a free solar assessment booked for a specific day and time",
    objections: [
      "I rent, so it's not my call",
      "solar is too expensive",
      "my roof is old",
      "is this one of those free-solar scams?",
    ],
  },
  pest: {
    label: "Pest control",
    win: "a first pest service scheduled for a specific day and time",
    objections: [
      "I already have a guy",
      "I spray it myself",
      "spraying will just push the neighbor's bugs onto my house",
    ],
  },
  roofing: {
    label: "Roofing",
    win: "a free roof inspection booked for a specific day and time",
    objections: [
      "I don't think I have any damage",
      "I'm worried about my insurance deductible",
      "I need to talk to my spouse",
      "I don't deal with door knockers, you storm chasers are all the same",
    ],
  },
  cleaning: {
    label: "House cleaning",
    win: "a first house clean scheduled for a specific day and time",
    objections: [
      "how often would you even come?",
      "I do it myself",
      "I don't want strangers inside my house",
      "are you insured?",
    ],
  },
  pressure: {
    label: "Pressure washing",
    win: "a quote visit or first wash scheduled for a specific day and time",
    objections: [
      "I own a pressure washer",
      "I do it myself",
      "it doesn't look that dirty to me",
    ],
  },
  windows: {
    label: "Window washing",
    win: "a quote visit or first window clean scheduled for a specific day and time",
    objections: [
      "maybe in spring",
      "I do it myself",
      "how much per window? that sounds expensive",
    ],
  },
};

export const ROLE_NOTES: Record<Role, string> = {
  company:
    "The rep knocks for a company. You tend to ask \"Who are you with?\", push on contracts, cancellation terms and the company's reputation.",
  owner:
    "The rep owns the business (often a small cleaning or pressure-washing operation). You tend to ask \"Are you insured?\" and \"How long have you been doing this?\", and you know they set their own price.",
};

export const SITUATIONS = ["renter", "new homeowner", "retired", "parent of young kids", "works from home", "long-time homeowner"];
export const MOODS = ["friendly", "rushed", "suspicious", "hostile"] as const;
export const CONCERNS = ["money", "a spouse who decides", "distrust of salespeople", "timing"] as const;
export const BRUSH_OFFS = [
  "I'm busy",
  "not interested",
  "can't you see the no-soliciting sign?",
  "we're about to eat dinner",
  "I don't buy anything at the door",
];

/** 8 homeowner voices. The app maps each to an on-device or hosted voice. */
export const VOICES = [
  { id: 0, gender: "female", accent: "Southern" },
  { id: 1, gender: "male", accent: "Midwestern" },
  { id: 2, gender: "female", accent: "New York" },
  { id: 3, gender: "male", accent: "Texan" },
  { id: 4, gender: "female", accent: "California" },
  { id: 5, gender: "male", accent: "Boston" },
  { id: 6, gender: "female", accent: "Midwestern" },
  { id: 7, gender: "male", accent: "Pacific Northwest" },
] as const;

export const START_PATIENCE: Record<Difficulty, number> = { easy: 60, medium: 45, hard: 32 };

/** Fewest rep lines before a homeowner may agree to a time (most real doors are a no). */
export const MIN_REP_TURNS_TO_BOOK: Record<Difficulty, number> = { easy: 3, medium: 4, hard: 5 };

export const DIFFICULTY_NOTES: Record<Difficulty, string> = {
  easy: "You're tough at first like most homeowners, but you warm up to a rep who is relevant, honest and asks good questions. You still only agree once they've answered what's really on your mind.",
  medium: "You're guarded and busy. Most reps don't get past you. You only agree after the rep has asked about your real concern, you've told them, and they've answered it well.",
  hard: "You almost never book with door knockers. You test the rep, cut off rambling, and push back more than once. You only agree if they uncover your real concern, answer it convincingly, and ask clearly for a specific time. A good pitch is still usually a no.",
};
