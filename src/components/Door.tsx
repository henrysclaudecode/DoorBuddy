import { useEffect, useState } from "react";
import { Animated, Platform, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Rect } from "react-native-svg";
import type { DoorLook } from "../lib/doors";
import { Homeowner, type HomeownerLook } from "./Homeowner";
import { colors, font } from "../lib/theme";

const NATIVE = Platform.OS !== "web";

/**
 * A painted front door on a porch: house number plaque, porch light, four
 * panels, brass knob and a doormat. `open` swings the leaf; `speaking` brightens the light.
 */
export function Door({ look, open = false, speaking = false, size = 1, person }: { look: DoorLook; open?: boolean; speaking?: boolean; size?: number; person?: HomeownerLook }) {
  const [swing] = useState(() => new Animated.Value(open ? 1 : 0));
  useEffect(() => {
    Animated.timing(swing, { toValue: open ? 1 : 0, duration: 650, useNativeDriver: NATIVE }).start();
  }, [open, swing]);

  const w = 128 * size;
  const h = 210 * size;
  const scaleX = swing.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55] });
  const translateX = swing.interpolate({ inputRange: [0, 1], outputRange: [0, -w * 0.225] });
  const { door, edge } = look.paint;

  return (
    <View style={{ alignItems: "center" }} accessible accessibilityLabel={`${open ? "Open" : "Closed"} front door${look.number ? `, number ${look.number}` : ""}${person && open ? `, a ${person.mood} homeowner in the doorway` : ""}`}>
      {/* Porch light and number plaque */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 * size, marginBottom: 8 * size }}>
        <View style={{ alignItems: "center" }}>
          <View style={{ width: 4 * size, height: 4 * size, backgroundColor: "#3A3F47" }} />
          <View style={[styles.light, { width: 16 * size, height: 16 * size, borderRadius: 8 * size, backgroundColor: speaking ? "#FFC94D" : "#F6E7BE" }]} />
        </View>
        {look.number ? (
          <View style={[styles.plaque, { paddingHorizontal: 8 * size, height: 22 * size }]}>
            <Text style={{ fontFamily: font.heavy, fontSize: 13 * size, color: colors.text }}>{look.number}</Text>
          </View>
        ) : null}
      </View>
      {/* Frame */}
      <View style={[styles.frame, { width: w + 14 * size, height: h + 7 * size, padding: 7 * size, paddingBottom: 0 }]}>
        <View style={[styles.hall, { width: w, height: h }]}>
          <View style={[styles.hallLight, { height: h * 0.55 }]} />
          {person && open ? (
            <View style={{ position: "absolute", bottom: 0, left: w * 0.5, width: w * 0.48, alignItems: "center" }}>
              <Homeowner look={person} seed={look.number * 7 + look.paintIndex} width={w * 0.46} />
            </View>
          ) : null}
        </View>
        <Animated.View style={[StyleSheet.absoluteFill, { left: 7 * size, top: 7 * size, width: w, height: h, transform: [{ translateX }, { scaleX }] }]}>
          <Svg width={w} height={h} viewBox="0 0 128 210">
            <Rect x={0} y={0} width={128} height={210} fill={door} />
            <Rect x={0} y={204} width={128} height={6} fill={edge} />
            <Rect x={14} y={14} width={44} height={72} rx={3} fill={edge} opacity={0.55} />
            <Rect x={70} y={14} width={44} height={72} rx={3} fill={edge} opacity={0.55} />
            <Rect x={14} y={100} width={44} height={92} rx={3} fill={edge} opacity={0.55} />
            <Rect x={70} y={100} width={44} height={92} rx={3} fill={edge} opacity={0.55} />
            <Rect x={18} y={18} width={36} height={64} rx={2} fill={door} />
            <Rect x={74} y={18} width={36} height={64} rx={2} fill={door} />
            <Rect x={18} y={104} width={36} height={84} rx={2} fill={door} />
            <Rect x={74} y={104} width={36} height={84} rx={2} fill={door} />
            <Rect x={52} y={92} width={24} height={4} rx={2} fill="#D9B45A" />
            <Circle cx={110} cy={110} r={6} fill="#D9B45A" />
            <Circle cx={108} cy={108} r={2} fill="#F3DE9C" />
          </Svg>
        </Animated.View>
      </View>
      <View style={[styles.step, { width: w + 44 * size, height: 10 * size }]} />
      <View style={[styles.mat, { width: w * 0.8, height: 8 * size, marginTop: 4 * size }]} />
    </View>
  );
}

/** Small round door avatar for lists and the street path. */
export function DoorBadge({ look, size = 44 }: { look: DoorLook; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: look.paint.door, borderBottomWidth: 4, borderBottomColor: look.paint.edge, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: size * 0.36, height: size * 0.5, borderRadius: 3, borderWidth: 2, borderColor: "rgba(255,255,255,0.55)" }}>
        <View style={{ position: "absolute", right: 2, top: "45%", width: 4, height: 4, borderRadius: 2, backgroundColor: "#F3DE9C" }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  light: { borderWidth: 2, borderColor: "#3A3F47" },
  plaque: { borderRadius: 6, backgroundColor: "#FFFFFF", borderWidth: 2, borderColor: "#3A3F47", alignItems: "center", justifyContent: "center" },
  frame: { backgroundColor: "#F1F2F4", borderTopLeftRadius: 8, borderTopRightRadius: 8, borderWidth: 2, borderBottomWidth: 0, borderColor: colors.border },
  hall: { backgroundColor: "#3B3226", justifyContent: "flex-end", overflow: "hidden" },
  hallLight: { backgroundColor: "#5A4A36" },
  step: { backgroundColor: "#D7DADF", borderRadius: 4 },
  mat: { backgroundColor: "#B89464", borderRadius: 3 },
});
