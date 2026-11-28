import { useEffect, useState } from "react";
import { Animated, Platform, StyleSheet, View } from "react-native";
import { colors } from "../lib/theme";

const USE_NATIVE = Platform.OS !== "web";

/** A front door with a porch light. `open` swings it ajar; `speaking` pulses the light. */
export function Door({ open, speaking, size = 1 }: { open: boolean; speaking?: boolean; size?: number }) {
  const [swing] = useState(() => new Animated.Value(0));
  const [glow] = useState(() => new Animated.Value(0.6));

  useEffect(() => {
    Animated.timing(swing, { toValue: open ? 1 : 0, duration: 700, useNativeDriver: USE_NATIVE }).start();
  }, [open, swing]);

  useEffect(() => {
    if (!speaking) {
      glow.stopAnimation();
      Animated.timing(glow, { toValue: 0.6, duration: 300, useNativeDriver: USE_NATIVE }).start();
      return;
    }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 1, duration: 450, useNativeDriver: USE_NATIVE }),
      Animated.timing(glow, { toValue: 0.55, duration: 450, useNativeDriver: USE_NATIVE }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [speaking, glow]);

  const w = 150 * size;
  const h = 250 * size;
  const scaleX = swing.interpolate({ inputRange: [0, 1], outputRange: [1, 0.62] });
  const translateX = swing.interpolate({ inputRange: [0, 1], outputRange: [0, -w * 0.19] });

  return (
    <View style={{ alignItems: "center" }} accessible accessibilityLabel={open ? "The door is open" : "A closed front door"}>
      <Animated.View style={[styles.light, { opacity: glow }]} />
      <View style={[styles.frame, { width: w + 16, height: h + 8 }]}>
        <View style={[styles.gap, { width: w, height: h }]} />
        <Animated.View style={[styles.door, { width: w, height: h, transform: [{ translateX }, { scaleX }] }]}>
          <View style={[styles.panel, { height: h * 0.32 }]} />
          <View style={[styles.panel, { height: h * 0.42 }]} />
          <View style={[styles.knob, { top: h * 0.5 }]} />
        </Animated.View>
      </View>
      <View style={[styles.step, { width: w + 60 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  light: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.accent, marginBottom: 10, shadowColor: colors.accent, shadowOpacity: 1, shadowRadius: 24, shadowOffset: { width: 0, height: 0 } },
  frame: { backgroundColor: "#2A211B", borderTopLeftRadius: 6, borderTopRightRadius: 6, alignItems: "center", justifyContent: "flex-end", paddingTop: 8 },
  gap: { position: "absolute", bottom: 0, backgroundColor: "#0B0908" },
  door: { backgroundColor: colors.door, borderWidth: 3, borderColor: colors.doorDark, padding: 14, gap: 14 },
  panel: { borderWidth: 3, borderColor: colors.doorDark, borderRadius: 3 },
  knob: { position: "absolute", right: 14, width: 12, height: 12, borderRadius: 6, backgroundColor: "#D7B46A" },
  step: { height: 14, backgroundColor: "#3A322B", borderRadius: 3 },
});
