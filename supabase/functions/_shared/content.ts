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

export const START_PATIENCE: Record<Difficulty, number> = { easy: 65, medium: 50, hard: 38 };

export const DIFFICULTY_NOTES: Record<Difficulty, string> = {
  easy: "You're tough at first like most homeowners, but you warm up quickly to a rep who is relevant, honest and asks good questions.",
  medium: "You're guarded. You need real relevance and a good answer to your real concern before agreeing to anything.",
  hard: "You're very hard to win. You test the rep, interrupt rambling, and only agree if they uncover and genuinely resolve your real concern.",
};
