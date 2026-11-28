import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, font, space, type } from "../lib/theme";
import { Label } from "./ui";

export interface Bar {
  key: string;
  label: string;
  value: number | null; // null = no data (gap, not zero)
  detail: string; // shown on tap
  highlight?: string; // callout text; never color alone
}

/** Single-series bars: one y-scale, muted grid, rounded data ends, tap for the exact value. */
export function BarChart({ bars, max = 100, height = 132, title, unit = "" }: { bars: Bar[]; max?: number; height?: number; title: string; unit?: string }) {
  const [active, setActive] = useState<string | null>(null);
  const activeBar = bars.find((b) => b.key === active);
  const highlighted = bars.find((b) => b.highlight);

  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Label>{title}</Label>
        <Text style={[type.small, { color: colors.muted }]}>{activeBar ? activeBar.detail : "Tap a bar"}</Text>
      </View>
      <View style={{ height, flexDirection: "row" }}>
        <View style={styles.axis}>
          <Text style={styles.tick}>{max}{unit}</Text>
          <Text style={styles.tick}>{max / 2}{unit}</Text>
          <Text style={styles.tick}>0</Text>
        </View>
        <View style={{ flex: 1 }}>
          <View style={[styles.grid, { top: 0 }]} />
          <View style={[styles.grid, { top: height / 2 }]} />
          <View style={[styles.grid, styles.baseline, { top: height - 2 }]} />
          <View style={styles.bars}>
            {bars.map((b) => {
              const h = b.value == null ? 0 : Math.max(4, (b.value / max) * (height - 2));
              const isActive = b.key === active;
              return (
                <Pressable
                  key={b.key}
                  accessibilityRole="button"
                  accessibilityLabel={`${b.label}: ${b.detail}${b.highlight ? `. ${b.highlight}` : ""}`}
                  onPress={() => setActive(isActive ? null : b.key)}
                  style={styles.hit}
                >
                  <View style={[styles.bar, { height: h, backgroundColor: b.highlight ? colors.loss : colors.accent, opacity: active && !isActive ? 0.35 : 1 }]} />
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
      <View style={{ flexDirection: "row", marginLeft: 44 }}>
        {bars.map((b) => <Text key={b.key} numberOfLines={1} style={[styles.xLabel, { flex: 1 }]}>{b.label}</Text>)}
      </View>
      {highlighted ? (
        <Text style={type.small}>
          <Text style={{ color: colors.loss, fontFamily: font.bold }}>▲ {highlighted.highlight}</Text>  {highlighted.detail}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  axis: { width: 44, justifyContent: "space-between", paddingRight: 6 },
  tick: { color: colors.muted, fontSize: 11, textAlign: "right", fontFamily: font.regular },
  grid: { position: "absolute", left: 0, right: 0, height: 1, backgroundColor: colors.border },
  baseline: { height: 2, backgroundColor: colors.borderStrong },
  bars: { flex: 1, flexDirection: "row", alignItems: "flex-end", gap: 2 },
  hit: { flex: 1, height: "100%", justifyContent: "flex-end", alignItems: "center" },
  bar: { width: "56%", maxWidth: 22, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  xLabel: { color: colors.muted, fontSize: 11, textAlign: "center", fontFamily: font.regular },
});
