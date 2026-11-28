// Every homeowner gets their own painted front door and house number,
// derived from the knock id so it's stable everywhere the knock appears.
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

function hash(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

export interface DoorLook { paint: (typeof DOOR_PAINTS)[number]; number: number }

export function doorFor(id: string): DoorLook {
  const h = hash(id);
  return { paint: DOOR_PAINTS[h % DOOR_PAINTS.length], number: 2 + ((h >>> 8) % 97) };
}

export const NEUTRAL_DOOR: DoorLook = { paint: { door: "#C9CED6", edge: "#AEB4BE" }, number: 0 };
