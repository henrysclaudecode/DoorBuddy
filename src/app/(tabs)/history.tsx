import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BarChart } from "../../components/BarChart";
import { GoalsCard } from "../../components/GoalsCard";
import { Card, Label, Screen, Segmented } from "../../components/ui";
import { weeklySeries } from "../../lib/stats";
import { useStore } from "../../lib/store";
import { colors, radius, space, type } from "../../lib/theme";

const short = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;
type Metric = "approval" | "score";

export default function History() {
  const { state } = useStore();
  const [metric, setMetric] = useState<Metric>("approval");
  const series = weeklySeries(state.knocks, 6);
  const thisWeek = series[series.length - 1];
  const lastWeek = series[series.length - 2];
  const value = (w: typeof thisWeek) => (metric === "approval" ? w.approvalRate : w.avgScore);
  const now = value(thisWeek);
  const prev = value(lastWeek);
  const delta = now != null && prev != null ? now - prev : null;

  return (
    <Screen>
      <Text style={type.title}>Progress</Text>

      {/* One metric at a time, big headline number, then the chart (Fitbit "This week"). */}
      <Card>
        <Segmented
          options={[{ key: "approval", label: "Approval rate" }, { key: "score", label: "Avg score" }]}
          value={metric}
          onChange={setMetric}
        />
        <View style={{ gap: 2 }}>
          <Label>This week</Label>
          <Text style={[type.number, { fontSize: 44 }]}>
            {now == null ? "–" : now}
            <Text style={{ fontSize: 18, color: colors.muted }}>{now == null ? "" : metric === "approval" ? "%" : "/100"}</Text>
          </Text>
          <Text style={type.small}>
            {delta == null ? (metric === "approval" ? "Booked doors ÷ knocks this week" : "Average scorecard this week")
              : `${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta)}${metric === "approval" ? " pts" : ""} vs last week`}
          </Text>
        </View>
        <BarChart
          title={metric === "approval" ? "Approval rate by week" : "Average score by week"}
          unit={metric === "approval" ? "%" : ""}
          bars={series.map((w) => {
            const v = value(w);
            return {
              key: w.weekStart.toISOString(),
              label: short(w.weekStart),
              value: v,
              detail: v == null ? `Week of ${short(w.weekStart)}: no knocks` : metric === "approval" ? `${v}% (${w.wins}/${w.knocks})` : `${v}/100 avg`,
            };
          })}
        />
      </Card>

      <GoalsCard />

      <View style={{ gap: space.sm }}>
        <View style={{ paddingHorizontal: space.xs }}><Label>Past knocks</Label></View>
        {state.knocks.length === 0 ? <Text style={type.small}>No knocks yet. Your first door is one tap away.</Text> : null}
        {state.knocks.map((k) => {
          const win = k.outcome === "win";
          return (
            <Pressable
              key={k.id}
              accessibilityRole="button"
              accessibilityLabel={`${win ? "Win" : "Loss"}, score ${k.total ?? "not scored"}, ${k.scorecard?.persona.profile ?? ""}`}
              onPress={() => router.push({ pathname: "/scorecard/[id]", params: { id: k.id } })}
              style={({ pressed }) => [styles.row, { borderLeftColor: win ? colors.win : colors.loss }, pressed && { opacity: 0.75 }]}
            >
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[type.small, { color: win ? colors.win : colors.loss, fontWeight: "700" }]}>{win ? "● Booked" : "● Door closed"}</Text>
                <Text style={[type.body, { fontWeight: "600" }]} numberOfLines={1}>{k.scorecard?.persona.profile ?? "Unscored knock"}</Text>
                <Text style={type.small} numberOfLines={1}>{new Date(k.startedAt).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · {k.ending}</Text>
              </View>
              <Text style={[type.number, { fontSize: 26 }]}>{k.total ?? "–"}</Text>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.md, backgroundColor: colors.surface, borderRadius: radius.md, padding: space.md, borderLeftWidth: 4, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
});
