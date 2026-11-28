import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BarChart } from "../../components/BarChart";
import { DoorBadge } from "../../components/Door";
import { Card, type IconName, Label, LessonBar, Screen, Segmented } from "../../components/ui";
import { doorFor } from "../../lib/doors";
import { dateKey, weeklySeries } from "../../lib/stats";
import { useStore } from "../../lib/store";
import { colors, font, radius, space, type } from "../../lib/theme";

const short = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;
type Metric = "approval" | "score";

function Overview({ icon, color, value, label }: { icon: IconName; color: string; value: string; label: string }) {
  return (
    <View style={styles.overview} accessible accessibilityLabel={`${label}: ${value}`}>
      <Ionicons name={icon} size={22} color={color} />
      <View style={{ flex: 1 }}>
        <Text style={[type.number, { fontSize: 20 }]}>{value}</Text>
        <Text style={[type.small, { color: colors.muted }]} numberOfLines={1}>{label}</Text>
      </View>
    </View>
  );
}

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
  const booked = state.knocks.filter((k) => k.outcome === "win").length;
  const best = state.knocks.reduce((m, k) => Math.max(m, k.total ?? 0), 0);
  const { sessions, approval } = state.goals;

  return (
    <Screen>
      <Text style={type.hero}>Progress</Text>

      <View style={{ gap: space.sm }}>
        <Label>Overview</Label>
        <View style={styles.grid}>
          <Overview icon="hand-left" color={colors.accent} value={String(state.knocks.length)} label="Doors knocked" />
          <Overview icon="checkmark-circle" color={colors.win} value={String(booked)} label="Doors booked" />
          <Overview icon="star" color={colors.okay} value={best ? String(best) : "–"} label="Best score" />
          <Overview icon="albums" color={colors.secondary} value={String(state.drills.date === dateKey(new Date()) ? state.drills.results.length : 0)} label="Drills today" />
        </View>
      </View>

      <Card>
        <Label>This week's goals</Label>
        <View style={{ gap: 6 }}>
          <View style={styles.goalHead}>
            <Text style={type.bodyBold}>Knocks</Text>
            <Text style={styles.goalValue}>{thisWeek.knocks}/{sessions}</Text>
          </View>
          <LessonBar value={thisWeek.knocks / sessions} label={`${thisWeek.knocks} of ${sessions} knocks`} />
        </View>
        <View style={{ gap: 6 }}>
          <View style={styles.goalHead}>
            <Text style={type.bodyBold}>Approval rate</Text>
            <Text style={styles.goalValue}>{thisWeek.approvalRate ?? 0}% <Text style={[type.small, { color: colors.muted }]}>of {approval}%</Text></Text>
          </View>
          <LessonBar value={(thisWeek.approvalRate ?? 0) / approval} color={colors.win} label={`Approval ${thisWeek.approvalRate ?? 0} of ${approval} percent`} />
        </View>
        <Text style={[type.small, { color: colors.muted }]}>Approval rate is booked doors ÷ knocks this week</Text>
      </Card>

      <Card>
        <Segmented options={[{ key: "approval", label: "Approval rate" }, { key: "score", label: "Average score" }]} value={metric} onChange={setMetric} />
        <View style={{ gap: 2 }}>
          <Text style={[type.number, { fontSize: 40 }]}>
            {now == null ? "–" : now}<Text style={{ fontSize: 18, color: colors.muted }}>{now == null ? "" : metric === "approval" ? "%" : "/100"}</Text>
          </Text>
          <Text style={[type.small, { color: delta == null ? colors.muted : delta >= 0 ? colors.win : colors.loss }]}>
            {delta == null ? "This week" : `${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta)}${metric === "approval" ? " pts" : ""} vs last week`}
          </Text>
        </View>
        <BarChart
          title={metric === "approval" ? "By week" : "By week"}
          unit={metric === "approval" ? "%" : ""}
          bars={series.map((w) => {
            const v = value(w);
            return {
              key: w.weekStart.toISOString(),
              label: short(w.weekStart),
              value: v,
              detail: v == null ? `Week of ${short(w.weekStart)}: no knocks` : metric === "approval" ? `${v}% (${w.wins}/${w.knocks})` : `${v}/100 average`,
            };
          })}
        />
      </Card>

      <View style={{ gap: space.sm }}>
        <Label>Past doors</Label>
        {state.knocks.length === 0 ? <Text style={type.small}>No doors yet. Your first knock is one tap away on the Knock tab.</Text> : null}
        {state.knocks.map((k) => {
          const win = k.outcome === "win";
          const look = doorFor(k.id);
          return (
            <Pressable
              key={k.id}
              accessibilityRole="button"
              accessibilityLabel={`Door ${look.number}, ${win ? "booked" : "closed"}, score ${k.total ?? "not scored"}`}
              onPress={() => router.push({ pathname: "/scorecard/[id]", params: { id: k.id } })}
              style={({ pressed }) => [styles.row, pressed && { borderBottomWidth: 2, transform: [{ translateY: 2 }] }]}
            >
              <DoorBadge look={look} size={44} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={type.bodyBold} numberOfLines={1}>No. {look.number} · {k.scorecard?.persona.name ?? "Unscored"}</Text>
                <Text style={[type.small, { color: win ? colors.win : colors.loss }]} numberOfLines={1}>{win ? "Booked" : "Closed"} · {new Date(k.startedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</Text>
              </View>
              <Text style={[type.number, { fontSize: 22 }]}>{k.total ?? "–"}</Text>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  overview: { flexBasis: "47%", flexGrow: 1, flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 2, borderColor: colors.border },
  goalHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  goalValue: { fontFamily: font.heavy, fontSize: 15, color: colors.text, fontVariant: ["tabular-nums"] },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 2, borderBottomWidth: 4, borderColor: colors.border },
});
