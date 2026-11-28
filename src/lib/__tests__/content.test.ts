import { DRILLS_PER_DAY, dailyDrills } from "../content";

describe("dailyDrills", () => {
  it("gives 5 distinct objections, stable within a day", () => {
    const a = dailyDrills("roofing", "2026-11-28");
    expect(a).toHaveLength(DRILLS_PER_DAY);
    expect(new Set(a).size).toBe(DRILLS_PER_DAY);
    expect(dailyDrills("roofing", "2026-11-28")).toEqual(a);
  });

  it("changes from day to day", () => {
    expect(dailyDrills("roofing", "2026-11-29")).not.toEqual(dailyDrills("roofing", "2026-11-28"));
  });

  it("falls back to a generic deck for typed industries", () => {
    expect(dailyDrills("other", "2026-11-28")).toHaveLength(DRILLS_PER_DAY);
  });
});
