// Client-side labels and drill decks. Homeowner personas live server-side.
export interface IndustryOption { key: string; label: string; win: string }

export const INDUSTRIES: IndustryOption[] = [
  { key: "solar", label: "Solar", win: "Free assessment booked" },
  { key: "pest", label: "Pest control", win: "First service scheduled" },
  { key: "roofing", label: "Roofing", win: "Free inspection booked" },
  { key: "cleaning", label: "House cleaning", win: "First clean scheduled" },
  { key: "pressure", label: "Pressure washing", win: "Quote visit or first wash" },
  { key: "windows", label: "Window washing", win: "Quote visit or first clean" },
];

export const ROLES = [
  { key: "company" as const, label: "I knock for a company", hint: "Homeowners ask \"Who are you with?\" and push on contracts and reputation." },
  { key: "owner" as const, label: "I own the business", hint: "Homeowners ask \"Are you insured?\" and \"How long have you been doing this?\"" },
];

const COMMON = [
  "I'm busy right now.",
  "We're not interested.",
  "Can't you see the no-soliciting sign?",
  "Just leave a flyer.",
  "I don't buy anything at the door.",
];

export const DRILL_DECKS: Record<string, string[]> = {
  solar: ["I rent, so it's not my call.", "Solar is way too expensive.", "My roof is old.", "Is this one of those free-solar scams?", "I'm moving in a couple years."],
  pest: ["I already have a guy.", "I spray it myself.", "You'll just push the bugs onto my house.", "We don't really have bugs.", "What chemicals do you use? I have kids."],
  roofing: ["I don't think I have any damage.", "I can't afford my deductible.", "I need to talk to my spouse.", "I don't deal with door knockers.", "My insurance won't cover it."],
  cleaning: ["How often would you even come?", "I clean it myself.", "I don't want strangers in my house.", "Are you insured?", "That's more than I'd pay."],
  pressure: ["I own a pressure washer.", "I do it myself.", "It doesn't look that dirty.", "How long have you been doing this?", "Are you insured?"],
  windows: ["Maybe in spring.", "I do it myself.", "How much per window?", "It's just going to rain again.", "We just had them done."],
  other: ["I do it myself.", "I already have someone.", "It's too expensive.", "Now's not a good time.", "Do you have reviews?"],
};

export const DRILLS_PER_DAY = 5;
export const DRILL_SECONDS = 15;

/** Same 5 objections all day, different tomorrow. */
export function dailyDrills(industry: string, dateKey: string): string[] {
  const deck = [...(DRILL_DECKS[industry] ?? DRILL_DECKS.other), ...COMMON];
  let h = 0;
  for (const c of dateKey + industry) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const out: string[] = [];
  const pool = [...deck];
  while (out.length < DRILLS_PER_DAY && pool.length) {
    h = (h * 1103515245 + 12345) >>> 0;
    out.push(pool.splice(h % pool.length, 1)[0]);
  }
  return out;
}
