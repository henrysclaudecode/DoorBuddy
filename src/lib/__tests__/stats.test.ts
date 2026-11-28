import { dateKey, statsForWeek, weeklySeries, weekStart } from "../stats";
import type { KnockRecord } from "../types";

const k = (startedAt: string, outcome: "win" | "loss", total: number | null): KnockRecord => ({
  id: startedAt, startedAt, outcome, total, ending: "", scorecard: null, localTranscript: [],
});

describe("weekStart", () => {
  it("returns Monday for any day of the week", () => {
    expect(dateKey(weekStart(new Date(2026, 10, 28)))).toBe("2026-11-23"); // Sat -> Mon
    expect(dateKey(weekStart(new Date(2026, 10, 23)))).toBe("2026-11-23"); // Mon
    expect(dateKey(weekStart(new Date(2026, 10, 29)))).toBe("2026-11-23"); // Sun
  });
});

describe("statsForWeek", () => {
  const knocks = [
    k(new Date(2026, 10, 23, 10).toISOString(), "win", 80),
    k(new Date(2026, 10, 24, 10).toISOString(), "loss", 40),
    k(new Date(2026, 10, 25, 10).toISOString(), "loss", null), // unscored still counts as a knock
    k(new Date(2026, 10, 16, 10).toISOString(), "win", 90), // previous week
  ];

  it("approval rate = wins / knocks this week", () => {
    const s = statsForWeek(knocks, weekStart(new Date(2026, 10, 28)));
    expect(s.knocks).toBe(3);
    expect(s.wins).toBe(1);
    expect(s.approvalRate).toBe(33);
    expect(s.avgScore).toBe(60);
  });

  it("empty weeks report null, not zero", () => {
    const s = statsForWeek([], weekStart(new Date(2026, 10, 28)));
    expect(s.approvalRate).toBeNull();
    expect(s.avgScore).toBeNull();
  });

  it("series ends with the current week", () => {
    const series = weeklySeries(knocks, 3, new Date(2026, 10, 28));
    expect(series.map((w) => w.knocks)).toEqual([0, 1, 3]);
  });
});
