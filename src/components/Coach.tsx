import { View } from "react-native";
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";

/** Coach Rae: a field trainer in a cap with a clipboard. Flat, drawn in code. */
export function Coach({ size = 96, mood = "smile" }: { size?: number; mood?: "smile" | "cheer" }) {
  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel="Coach Rae">
      <Svg width={size} height={size} viewBox="0 0 120 120">
        {/* shirt */}
        <Path d="M22 120 C24 96 40 86 60 86 C80 86 96 96 98 120 Z" fill="#1A6FD1" />
        <Path d="M50 87 L60 100 L70 87 Z" fill="#FFFFFF" />
        {/* neck */}
        <Rect x={53} y={74} width={14} height={14} rx={6} fill="#C98B62" />
        {/* head */}
        <Circle cx={60} cy={54} r={26} fill="#E0A47A" />
        {/* ears */}
        <Circle cx={34} cy={56} r={5} fill="#D6976B" />
        <Circle cx={86} cy={56} r={5} fill="#D6976B" />
        {/* cap */}
        <Path d="M33 48 C33 30 45 22 60 22 C75 22 87 30 87 48 Z" fill="#23272E" />
        <Path d="M60 44 C76 44 92 46 98 50 C92 53 76 52 60 50 Z" fill="#23272E" />
        <Circle cx={60} cy={23} r={3} fill="#1A6FD1" />
        <Rect x={50} y={30} width={20} height={9} rx={3} fill="#1A6FD1" />
        {/* eyes */}
        <Ellipse cx={50} cy={58} rx={4} ry={mood === "cheer" ? 2.5 : 4.5} fill="#23272E" />
        <Ellipse cx={70} cy={58} rx={4} ry={mood === "cheer" ? 2.5 : 4.5} fill="#23272E" />
        <Circle cx={51.5} cy={56.5} r={1.4} fill="#FFFFFF" />
        <Circle cx={71.5} cy={56.5} r={1.4} fill="#FFFFFF" />
        {/* smile */}
        <Path d={mood === "cheer" ? "M48 66 Q60 80 72 66 Z" : "M50 68 Q60 76 70 68"} stroke="#23272E" strokeWidth={3} strokeLinecap="round" fill={mood === "cheer" ? "#23272E" : "none"} />
        {/* clipboard */}
        <Rect x={78} y={90} width={26} height={30} rx={3} fill="#B8875A" />
        <Rect x={82} y={95} width={18} height={22} rx={1.5} fill="#FFFFFF" />
        <Rect x={86} y={88} width={10} height={6} rx={2} fill="#9AA1AB" />
        <Path d="M85 102 H97 M85 107 H95 M85 112 H93" stroke="#C9CED6" strokeWidth={2} strokeLinecap="round" />
      </Svg>
    </View>
  );
}
