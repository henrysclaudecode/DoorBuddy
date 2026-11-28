// Every homeowner gets their own painted front door and house number. Home
// picks the next door (always a different color from the last one), the knock
// screen shows that same door, and the record keeps it for the scorecard.
export const DOOR_PAINTS = [
  { door: "#B8473A", edge: "#8E3329" }, // brick red
  { door: "#2F6690", edge: "#224D6C" }, // harbor blue
  { door: "#3E7A55", edge: "#2C5B3E" }, // hunter green
  { door: "#D49A3A", edge: "#A9761F" }, // mustard
  { door: "#6B4E7A", edge: "#4F395B" }, // plum
  { door: "#2D3142", edge: "#1C1F2B" }, // navy black
  { door: "#8A5A3B", edge: "#6A432B" }, // oak
  { door: "#3D8C8C", edge: "#2B6868" }, // teal
];

export interface DoorRef { paint: number; number: number }
export interface DoorLook { paint: (typeof DOOR_PAINTS)[number]; number: number; paintIndex: number }

function hash(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

export function lookOf(ref: DoorRef): DoorLook {
  const i = ((ref.paint % DOOR_PAINTS.length) + DOOR_PAINTS.length) % DOOR_PAINTS.length;
  return { paint: DOOR_PAINTS[i], number: ref.number, paintIndex: i };
}

/** Stable look for an id (older records without a stored door). */
export function doorFor(id: string): DoorLook {
  const h = hash(id);
  return lookOf({ paint: h % DOOR_PAINTS.length, number: 2 + ((h >>> 8) % 97) });
}

/** The next door to knock: a different color from the previous one. */
export function nextDoor(previous: DoorRef | null, seed: string): DoorRef {
  const h = hash(seed);
  const n = DOOR_PAINTS.length;
  const paint = previous == null ? h % n : (previous.paint + 1 + (h % (n - 1))) % n;
  return { paint, number: 2 + ((h >>> 8) % 97) };
}

export const NEUTRAL_DOOR: DoorLook = { paint: { door: "#C9CED6", edge: "#AEB4BE" }, number: 0, paintIndex: -1 };

/** The door a past knock used (stored), or a stable one for older records. */
export function recordDoor(r: { id: string; door?: DoorRef }): DoorLook {
  return r.door ? lookOf(r.door) : doorFor(r.id);
}
