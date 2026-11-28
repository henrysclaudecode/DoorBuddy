import { DOOR_PAINTS, nextDoor } from "../doors";

describe("nextDoor", () => {
  it("never repeats the previous door's color", () => {
    let prev = nextDoor(null, "start");
    for (let i = 0; i < 200; i++) {
      const next = nextDoor(prev, `seed-${i}`);
      expect(next.paint).not.toBe(prev.paint);
      expect(next.paint).toBeGreaterThanOrEqual(0);
      expect(next.paint).toBeLessThan(DOOR_PAINTS.length);
      prev = next;
    }
  });
});
