import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BarChart } from "../../components/BarChart";
import { DoorBadge } from "../../components/Door";
import { Card, type IconName, Label, LessonBar, Screen, Segmented } from "../../components/ui";
import { recordDoor } from "../../lib/doors";
import { weeklySeries } from "../../lib/stats";
import { useStore } from "../../lib/store";
import { colors, font, radius, space, type } from "../../lib/theme";

const short = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;
type Metric = "booking" | "score";

// Rates and trends mean nothing after one or two doors; wait for a few.
export const MIN_KNOCKS_FOR_RATES = 5;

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
  const [metric, setMetric] = useState<Metric>("score");
  const total = state.knocks.length;
  const enough = total >= MIN_KNOCKS_FOR_RATES;
  const toGo = MIN_KNOCKS_FOR_RATES - total;
  const series = weeklySeries(state.knocks, 6);
  const thisWeek = series[series.length - 1];
  const lastWeek = series[series.length - 2];
  const value = (w: typeof thisWeek) => (metric === "booking" ? w.approvalRate : w.avgScore);
  const now = value(thisWeek);
  const prev = value(lastWeek);
  const delta = now != null && prev != null ? now - prev : null;
  const booked = state.knocks.filter((k) => k.outcome === "win").length;
  const scored = state.knocks.filter((k) => k.total != null);
  const avg = scored.length ? Math.round(scored.reduce((a, k) => a + (k.total ?? 0), 0) / scored.length) : null;
  const { sessions, approval } = state.goals;

  return (
    <Screen>
      <Text style={type.hero}>Progress</Text>

      <View style={styles.grid}>
        <Overview icon="hand-left" color={colors.accent} value={String(total)} label="Doors knocked" />
        <Overview icon="checkmark-circle" color={colors.win} value={String(booked)} label="Booked" />
        <Overview icon="close-circle" color={colors.loss} value={String(total - booked)} label="Rejected" />
        <Overview icon="star" color={colors.okay} value={avg == null ? "–" : String(avg)} label="Average score" />
      </View>

      <Card>
        <Label>This week</Label>
        <View style={{ gap: 6 }}>
          <View style={styles.goalHead}>
            <Text style={type.bodyBold}>Knocks</Text>
            <Text style={styles.goalValue}>{thisWeek.knocks} of {sessions}</Text>
          </View>
          <LessonBar value={thisWeek.knocks / sessions} label={`${thisWeek.knocks} of ${sessions} knocks`} />
        </View>
        {enough ? (
          <View style={{ gap: 6 }}>
            <View style={styles.goalHead}>
              <Text style={type.bodyBold}>Booking rate</Text>
              <Text style={styles.goalValue}>{thisWeek.approvalRate ?? 0}% <Text style={[type.small, { color: colors.muted }]}>goal {approval}%</Text></Text>
            </View>
            <LessonBar value={(thisWeek.approvalRate ?? 0) / approval} color={colors.win} label={`Booking rate ${thisWeek.approvalRate ?? 0} percent, goal ${approval}`} />
            <Text style={[type.small, { color: colors.muted }]}>Booked doors ÷ knocks this week</Text>
          </View>
        ) : (
          <Text style={[type.small, { color: colors.muted }]}>Your booking rate shows up after {MIN_KNOCKS_FOR_RATES} knocks</Text>
        )}
      </Card>

      <Card>
        {enough ? (
          <>
            <Segmented options={[{ key: "score", label: "Average score" }, { key: "booking", label: "Booking rate" }]} value={metric} onChange={setMetric} />
            <View style={{ gap: 2 }}>
              <Text style={[type.number, { fontSize: 40 }]}>
                {now == null ? "–" : now}<Text style={{ fontSize: 18, color: colors.muted }}>{now == null ? "" : metric === "booking" ? "%" : " / 100"}</Text>
              </Text>
              <Text style={[type.small, { color: delta == null ? colors.muted : delta >= 0 ? colors.win : colors.loss }]}>
                {delta == null ? "This week" : `${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta)}${metric === "booking" ? " pts" : ""} vs last week`}
              </Text>
            </View>
            <BarChart
              title="By week"
              unit={metric === "booking" ? "%" : ""}
              bars={series.map((w) => {
                const v = value(w);
                return {
                  key: w.weekStart.toISOString(),
                  label: short(w.weekStart),
                  value: v,
                  detail: v == null ? `Week of ${short(w.weekStart)}: no knocks` : metric === "booking" ? `${v}% (${w.wins} of ${w.knocks})` : `${v} / 100 average`,
                };
              })}
            />
          </>
        ) : (
          <View style={styles.empty}>
            <Ionicons name="trending-up" size={28} color={colors.borderStrong} />
            <Text style={type.bodyBold}>Knock {toGo} more door{toGo === 1 ? "" : "s"} to see your trend</Text>
            <Text style={[type.small, { color: colors.muted, textAlign: "center" }]}>Weekly scores and booking rate need a few doors before they mean anything</Text>
          </View>
        )}
      </Card>

      <View style={{ gap: space.sm }}>
        <Label>Past doors</Label>
        {total === 0 ? <Text style={type.small}>No doors yet. Pick a difficulty and knock.</Text> : null}
        {state.knocks.map((k) => {
          const win = k.outcome === "win";
          const name = k.scorecard?.persona.name ?? k.homeownerName ?? "Homeowner";
          return (
            <Pressable
              key={k.id}
              accessibilityRole="button"
              accessibilityLabel={`${name}, ${win ? "booked" : "rejected"}, score ${k.total ?? "not scored"}`}
              onPress={() => router.push({ pathname: "/scorecard/[id]", params: { id: k.id } })}
              style={({ pressed }) => [styles.row, pressed && { borderBottomWidth: 2, transform: [{ translateY: 2 }] }]}
            >
              <DoorBadge look={recordDoor(k)} size={44} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={type.bodyBold} numberOfLines={1}>{name}</Text>
                <Text style={[type.small, { color: win ? colors.win : colors.loss }]} numberOfLines={1}>
                  {win ? "Booked" : "Rejected"} · {k.scorecard ? `${k.scorecard.difficulty[0].toUpperCase()}${k.scorecard.difficulty.slice(1)} · ` : ""}{new Date(k.startedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={[type.number, { fontSize: 22 }]}>{k.total ?? "–"}</Text>
                <Text style={[type.small, { color: colors.muted, fontSize: 12 }]}>score</Text>
              </View>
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
  empty: { alignItems: "center", gap: space.sm, paddingVertical: space.lg },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 2, borderBottomWidth: 4, borderColor: colors.border },
});
