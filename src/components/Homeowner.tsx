import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";

export interface HomeownerLook {
  age: number;
  gender: "female" | "male";
  mood: "friendly" | "rushed" | "suspicious" | "hostile";
}

const SKIN = ["#F1C7A5", "#E0A47A", "#C68A5E", "#8D5A3B", "#6B4128"];
const SHIRT = ["#C9CED6", "#8FA9C4", "#B98B6E", "#7F9C83", "#B9A1C9", "#D9A55B"];

function pick<T>(list: T[], seed: number) {
  return list[seed % list.length];
}

/** Flat homeowner figure seen through the open door. Mood shows in brows and mouth. */
export function Homeowner({ look, seed = 0, width = 60 }: { look: HomeownerLook; seed?: number; width?: number }) {
  const skin = pick(SKIN, seed);
  const shirt = pick(SHIRT, seed >> 3);
  const hair = look.age >= 60 ? "#C9CCD1" : pick(["#2B2118", "#5A3B22", "#8C6239", "#1C1C1C"], seed >> 5);
  const long = look.gender === "female";
  const brows = {
    friendly: ["M27 30 Q31 28 35 30", "M45 30 Q49 28 53 30"],
    rushed: ["M27 30 L35 30", "M45 30 L53 30"],
    suspicious: ["M27 31 L35 29", "M45 28 L53 30"],
    hostile: ["M27 28 L35 31", "M45 31 L53 28"],
  }[look.mood];
  const mouth = {
    friendly: "M33 45 Q40 51 47 45",
    rushed: "M34 47 L46 47",
    suspicious: "M34 47 Q40 45 46 48",
    hostile: "M33 49 Q40 43 47 49",
  }[look.mood];
  return (
    <Svg width={width} height={width * 1.75} viewBox="0 0 80 140" accessibilityElementsHidden>
      {long ? <Path d="M18 34 C18 14 62 14 62 34 L64 66 L16 66 Z" fill={hair} /> : null}
      <Path d="M8 140 C8 96 20 82 40 82 C60 82 72 96 72 140 Z" fill={shirt} />
      <Rect x={33} y={60} width={14} height={24} rx={6} fill={skin} />
      <Ellipse cx={40} cy={38} rx={21} ry={24} fill={skin} />
      <Path d={long ? "M19 34 C19 16 61 16 61 34 C54 24 30 22 19 34 Z" : "M19 32 C20 14 60 14 61 32 C52 22 30 22 19 32 Z"} fill={hair} />
      {look.age >= 60 ? <Path d="M24 54 Q40 60 56 54" stroke="#D9A07C" strokeWidth={1.5} fill="none" opacity={0.6} /> : null}
      <Path d={brows[0]} stroke="#3A2A20" strokeWidth={2.5} strokeLinecap="round" fill="none" />
      <Path d={brows[1]} stroke="#3A2A20" strokeWidth={2.5} strokeLinecap="round" fill="none" />
      <Circle cx={31} cy={36} r={2.6} fill="#23272E" />
      <Circle cx={49} cy={36} r={2.6} fill="#23272E" />
      <Path d={mouth} stroke="#7A3B2E" strokeWidth={2.5} strokeLinecap="round" fill="none" />
    </Svg>
  );
}
