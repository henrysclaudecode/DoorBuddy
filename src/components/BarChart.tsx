import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, space, type } from "../lib/theme";
import { Label } from "./ui";

export interface Bar {
  key: string;
  label: string; // x label
  value: number | null; // null = no data (gap, not zero)
  detail: string; // tooltip text on tap
  highlight?: string; // optional callout, e.g. "You lost them here"
}

/**
 * Single-series bar chart: thin bars with rounded data ends, recessive grid,
 * one y-scale, tap a bar for its exact value. The highlighted bar carries a text
 * callout, so it never relies on color alone.
 */
export function BarChart({ bars, max = 100, height = 140, title, unit = "" }: {
  bars: Bar[]; max?: number; height?: number; title: string; unit?: string;
}) {
  const [active, setActive] = useState<string | null>(null);
  const activeBar = bars.find((b) => b.key === active);
  const highlighted = bars.find((b) => b.highlight);

  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Label>{title}</Label>
        <Text style={type.small}>{activeBar ? activeBar.detail : "Tap a bar"}</Text>
      </View>
      <View style={{ height, flexDirection: "row" }}>
        <View style={styles.axis}>
          <Text style={styles.tick}>{max}{unit}</Text>
          <Text style={styles.tick}>{max / 2}{unit}</Text>
          <Text style={styles.tick}>0</Text>
        </View>
        <View style={{ flex: 1 }}>
          {[0, 0.5].map((f) => <View key={f} style={[styles.grid, { top: f * height }]} />)}
          <View style={[styles.grid, styles.baseline, { top: height - 1 }]} />
          <View style={styles.bars}>
            {bars.map((b) => {
              const h = b.value == null ? 0 : Math.max(3, (b.value / max) * (height - 2));
              const isActive = b.key === active;
              return (
                <Pressable
                  key={b.key}
                  accessibilityRole="button"
                  accessibilityLabel={`${b.label}: ${b.detail}${b.highlight ? `. ${b.highlight}` : ""}`}
                  onPress={() => setActive(isActive ? null : b.key)}
                  style={styles.hit}
                >
                  <View style={[
                    styles.bar,
                    { height: h, backgroundColor: b.highlight ? colors.loss : colors.accent, opacity: active && !isActive ? 0.45 : 1 },
                  ]} />
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
      <View style={{ flexDirection: "row", marginLeft: 34 }}>
        {bars.map((b) => <Text key={b.key} numberOfLines={1} style={[styles.xLabel, { flex: 1 }]}>{b.label}</Text>)}
      </View>
      {highlighted ? (
        <Text style={[type.small, { color: colors.text }]}>
          <Text style={{ color: colors.loss, fontWeight: "800" }}>▲ {highlighted.highlight}</Text>  {highlighted.detail}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  axis: { width: 34, justifyContent: "space-between", paddingRight: 6 },
  tick: { color: colors.faint, fontSize: 10, textAlign: "right" },
  grid: { position: "absolute", left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  baseline: { backgroundColor: colors.faint },
  bars: { flex: 1, flexDirection: "row", alignItems: "flex-end", gap: 2 },
  hit: { flex: 1, height: "100%", justifyContent: "flex-end", alignItems: "center" },
  bar: { width: "62%", maxWidth: 22, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  xLabel: { color: colors.faint, fontSize: 10, textAlign: "center" },
});
