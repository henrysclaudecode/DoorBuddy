import { assertEquals } from "jsr:@std/assert@1";
import { applyTurn, HARD_STOP_MS, type Turn, type TurnResult } from "../_shared/homeowner.ts";
import { deliveryStats, type ScoreResult, totalScore } from "../_shared/scoring.ts";
import { buildMessages } from "../_shared/messages.ts";
import { industryInfo, rollSeed } from "../_shared/persona.ts";

const base: TurnResult = {
  reply: "ok", patience_delta: 0, patience_reason: "", concern_revealed: false,
  outcome: "continue", next_step: null, trust_flag: null, summary: "",
};

Deno.test("patience clamps and a zero closes the door", () => {
  assertEquals(applyTurn(10, { ...base, patience_delta: -30 }, 1000), {
    patience: 0, status: "ended", outcome: "loss", ending: "Homeowner closed the door",
  });
  assertEquals(applyTurn(95, { ...base, patience_delta: 20 }, 1000).patience, 100);
});

Deno.test("win needs a next step with a time", () => {
  assertEquals(applyTurn(50, { ...base, outcome: "win", next_step: null }, 1000).status, "live");
  const r = applyTurn(50, { ...base, outcome: "win", next_step: "Inspection Thursday at 4" }, 1000);
  assertEquals([r.outcome, r.ending], ["win", "Booked: Inspection Thursday at 4"]);
});

Deno.test("7-minute hard stop beats a win", () => {
  const r = applyTurn(50, { ...base, outcome: "win", next_step: "Sat 10am" }, HARD_STOP_MS);
  assertEquals(r.outcome, "loss");
});

Deno.test("abuse ends the knock with zero patience", () => {
  const r = applyTurn(80, { ...base, trust_flag: "abuse" }, 1000);
  assertEquals([r.patience, r.outcome], [0, "loss"]);
});

Deno.test("delivery stats count fillers, talk ratio and pace", () => {
  const turns: Turn[] = [
    { speaker: "homeowner", text: "I'm busy", atMs: 0 },
    { speaker: "rep", text: "Um so like you know we do solar", atMs: 1, durationMs: 4000 },
  ];
  const s = deliveryStats(turns);
  assertEquals(s.fillerCount, 3);
  assertEquals(s.repWords, 8);
  assertEquals(s.talkRatio, 0.8);
  assertEquals(s.wordsPerMinute, 120);
});

Deno.test("total score subtracts trust penalty; abuse zeroes it", () => {
  const p = (score: number) => ({ score, note: "" });
  const s: ScoreResult = {
    opener: p(10), clarity: p(10), discovery: p(10), objection_handling: p(10), close: p(10), delivery: p(10),
    trust_penalty: { points: 15, reasons: [] },
    tip: { turn_index: 1, their_line: "", better_line: "", why: "" }, one_fix: "", lost_them_turn_index: null,
  };
  assertEquals(totalScore(s, false), 45);
  assertEquals(totalScore(s, true), 0);
});

Deno.test("messages alternate and keep the note on the last rep line", () => {
  const turns: Turn[] = [];
  for (let i = 0; i < 15; i++) {
    turns.push({ speaker: "homeowner", text: `h${i}`, atMs: i });
    turns.push({ speaker: "rep", text: `r${i}`, atMs: i });
  }
  const m = buildMessages(turns, "earlier stuff", "[note]");
  assertEquals(m[0].role, "user");
  assertEquals(String(m[0].content).includes("earlier stuff"), true);
  for (let i = 1; i < m.length; i++) assertEquals(m[i].role === m[i - 1].role, false);
  assertEquals(String(m[m.length - 1].content).endsWith("[note]"), true);
});

Deno.test("first knock is always easy and never hostile", () => {
  for (let i = 0; i < 50; i++) {
    const s = rollSeed("hard", true);
    assertEquals(s.difficulty, "easy");
    assertEquals(s.mood === "hostile", false);
  }
  assertEquals(rollSeed("hard", false).difficulty, "hard");
});

Deno.test("other industry keeps the typed label", () => {
  assertEquals(industryInfo("other", "Gutter cleaning").label, "Gutter cleaning");
  assertEquals(industryInfo("solar").label, "Solar");
});

Deno.test("a win is ignored when it's too early to book", () => {
  const r = applyTurn(60, { ...base, outcome: "win", next_step: "Thursday at 4" }, 1000, false);
  assertEquals([r.status, r.outcome], ["live", null]);
});

import { toGeminiContents, toGeminiSchema } from "../_shared/gemini.ts";
import { PersonaSchema } from "../_shared/persona.ts";
import { TurnSchema } from "../_shared/homeowner.ts";
import { ScoreSchema } from "../_shared/scoring.ts";

function walk(node: unknown, visit: (n: Record<string, unknown>) => void) {
  if (Array.isArray(node)) return node.forEach((x) => walk(x, visit));
  if (node && typeof node === "object") {
    visit(node as Record<string, unknown>);
    Object.values(node).forEach((v) => walk(v, visit));
  }
}

Deno.test("schemas convert to Gemini's JSON Schema subset", () => {
  for (const schema of [PersonaSchema, TurnSchema, ScoreSchema]) {
    const js = toGeminiSchema(schema);
    assertEquals(js.type, "object");
    walk(js, (n) => {
      assertEquals("$schema" in n, false);
      assertEquals("anyOf" in n, false);
    });
  }
});

Deno.test("nullable fields become type arrays (and nullable enums allow null)", () => {
  const js = toGeminiSchema(TurnSchema) as { properties: Record<string, { type: unknown; enum?: unknown[] }> };
  assertEquals(js.properties.next_step.type, ["string", "null"]);
  assertEquals(js.properties.trust_flag.type, ["string", "null"]);
  assertEquals(js.properties.trust_flag.enum?.includes(null), true);
});

Deno.test("chat roles map to Gemini roles", () => {
  const c = toGeminiContents([{ role: "user", content: "a" }, { role: "assistant", content: "b" }]);
  assertEquals(c.map((x) => x.role), ["user", "model"]);
  assertEquals(c[1].parts[0].text, "b");
});
