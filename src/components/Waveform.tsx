import { useEffect, useState } from "react";
import { Animated, Platform, View } from "react-native";

const N = 7;
const NATIVE = Platform.OS !== "web";

/** Waveform glyph for the mic button (Duolingo speak button); follows the live mic level. */
export function Waveform({ active, level = 0, color = "#FFFFFF", height = 28 }: { active: boolean; level?: number; color?: string; height?: number }) {
  const [bars] = useState(() => Array.from({ length: N }, () => new Animated.Value(0.35)));
  useEffect(() => {
    bars.forEach((b, i) => {
      const shape = 1 - Math.abs(i - (N - 1) / 2) / N;
      const resting = [0.3, 0.45, 0.7, 1, 0.7, 0.45, 0.3][i];
      const target = active ? Math.min(1, 0.25 + level * 1.4 * shape) : resting;
      Animated.timing(b, { toValue: target, duration: 90, useNativeDriver: NATIVE }).start();
    });
  }, [active, level, bars]);
  return (
    <View style={{ flexDirection: "row", gap: 5, height, alignItems: "center" }} importantForAccessibility="no-hide-descendants">
      {bars.map((b, i) => (
        <Animated.View key={i} style={{ width: 5, height, borderRadius: 3, backgroundColor: color, transform: [{ scaleY: b }] }} />
      ))}
    </View>
  );
}
