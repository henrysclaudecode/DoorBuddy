import { useEffect, useState } from "react";
import { Animated, Platform, View } from "react-native";
import { colors } from "../lib/theme";

const N = 7;
const NATIVE = Platform.OS !== "web";

/**
 * Dot waveform (Meta AI voice call). `mode` drives it: the homeowner talking
 * pulses amber, the rep talking follows the live mic level in white, idle rests.
 */
export function Waveform({ mode, level = 0 }: { mode: "idle" | "homeowner" | "rep" | "thinking"; level?: number }) {
  const [dots] = useState(() => Array.from({ length: N }, () => new Animated.Value(1)));

  useEffect(() => {
    if (mode === "rep") return;
    if (mode === "idle") {
      dots.forEach((d) => Animated.timing(d, { toValue: 1, duration: 200, useNativeDriver: NATIVE }).start());
      return;
    }
    const big = mode === "homeowner" ? 2.2 : 1.35;
    const loops = dots.map((d, i) =>
      Animated.loop(Animated.sequence([
        Animated.delay(i * 90),
        Animated.timing(d, { toValue: big, duration: 320, useNativeDriver: NATIVE }),
        Animated.timing(d, { toValue: 1, duration: 320, useNativeDriver: NATIVE }),
      ])),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [mode, dots]);

  useEffect(() => {
    if (mode !== "rep") return;
    dots.forEach((d, i) => {
      const shape = 1 - Math.abs(i - (N - 1) / 2) / N; // taller in the middle
      d.setValue(1 + level * 2.4 * shape);
    });
  }, [mode, level, dots]);

  const color = mode === "homeowner" ? colors.accent : mode === "rep" ? colors.text : colors.faint;
  return (
    <View style={{ flexDirection: "row", gap: 10, height: 40, alignItems: "center" }} importantForAccessibility="no-hide-descendants">
      {dots.map((d, i) => (
        <Animated.View key={i} style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color, transform: [{ scaleY: d }] }} />
      ))}
    </View>
  );
}
