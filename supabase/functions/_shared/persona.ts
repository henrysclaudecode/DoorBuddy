import { z } from "./deps.ts";
import {
  BRUSH_OFFS, CONCERNS, type Difficulty, INDUSTRIES, MOODS,
  type Role, ROLE_NOTES, SITUATIONS, START_PATIENCE, VOICES,
} from "./content.ts";

export interface PersonaSeed {
  difficulty: Difficulty;
  age: number;
  situation: string;
  mood: (typeof MOODS)[number];
  concern: (typeof CONCERNS)[number];
  brushOffSeed: string;
  voice: (typeof VOICES)[number];
  ambience: "none" | "dog" | "tv";
}

export const PersonaSchema = z.object({
  name: z.string().describe("First name only"),
  profile: z.string().describe("One short line, e.g. 'Linda, 62, retired teacher, suspicious of salespeople'"),
  personality: z.string().describe("2-3 sentences: personality, speaking style and regional flavor"),
  real_concern_detail: z.string().describe("The specific hidden real concern, in one sentence, from the homeowner's point of view"),
  brush_off: z.string().describe("The exact brush-off line you open the door with"),
  opening_line: z.string().describe("What you say when you open the door. Starts with or is the brush-off. Under 25 words."),
});
export type Persona = z.infer<typeof PersonaSchema> & PersonaSeed;

export interface IndustryInfo { key: string; label: string; win: string; objections: string[] }

export function industryInfo(key: string, other?: string): IndustryInfo {
  const pack = INDUSTRIES[key];
  if (pack) return { key, ...pack };
  const label = (other ?? "home service").trim().slice(0, 60);
  return {
    key: "other",
    label,
    win: `an industry-appropriate next step for ${label} (a visit, quote or first service) scheduled for a specific day and time`,
    objections: ["I do it myself", "I already have someone", "it's too expensive", "now's not a good time"],
  };
}

function pick<T>(items: readonly T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)];
}

/** Random draws happen in code, not in the model, so homeowners really vary. */
export function rollSeed(
  picked: "random" | Difficulty,
  firstKnock: boolean,
  rand: () => number = Math.random,
): PersonaSeed {
  let difficulty: Difficulty;
  if (firstKnock) difficulty = "easy";
  else if (picked === "random") {
    const r = rand();
    difficulty = r < 0.4 ? "easy" : r < 0.8 ? "medium" : "hard";
  } else difficulty = picked;

  // Hostile homeowners only show up above Easy.
  const moods = difficulty === "easy" ? MOODS.filter((m) => m !== "hostile") : MOODS;
  const ambienceRoll = rand();
  return {
    difficulty,
    age: 24 + Math.floor(rand() * 55),
    situation: pick(SITUATIONS, rand),
    mood: pick(moods, rand),
    concern: pick(CONCERNS, rand),
    brushOffSeed: pick(BRUSH_OFFS, rand),
    voice: pick(VOICES, rand),
    ambience: ambienceRoll < 0.2 ? "dog" : ambienceRoll < 0.35 ? "tv" : "none",
  };
}

export function startPatience(d: Difficulty): number {
  return START_PATIENCE[d];
}

export function personaPrompt(seed: PersonaSeed, industry: IndustryInfo, role: Role): string {
  return [
    `Create a realistic US homeowner who is about to answer the door to a door-to-door ${industry.label} rep.`,
    `Fixed traits (do not change them):`,
    `- age: ${seed.age}`,
    `- gender: ${seed.voice.gender}; regional accent: ${seed.voice.accent}`,
    `- situation: ${seed.situation}; mood right now: ${seed.mood}`,
    `- hidden real concern category: ${seed.concern}`,
    `- brush-off to build on: "${seed.brushOffSeed}"`,
    `- background at home: ${seed.ambience === "none" ? "quiet" : seed.ambience === "dog" ? "a dog barking" : "a TV on"}`,
    `Typical objections for this industry you may draw on later: ${industry.objections.join("; ")}.`,
    ROLE_NOTES[role],
    "Make the real concern specific and believable. It must be something the rep can only learn by asking good questions.",
  ].join("\n");
}
