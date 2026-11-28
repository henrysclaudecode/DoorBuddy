import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { BarChart } from "../../components/BarChart";
import { GoalsCard } from "../../components/GoalsCard";
import { Card, Screen } from "../../components/ui";
import { weeklySeries } from "../../lib/stats";
import { useStore } from "../../lib/store";
import { colors, space, type } from "../../lib/theme";

const short = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;

export default function History() {
  const { state } = useStore();
  const series = weeklySeries(state.knocks, 6);

  return (
    <Screen>
      <Text style={type.title}>History</Text>
      <GoalsCard />

      {/* Two measures, two charts: never a dual axis. */}
      <Card>
        <BarChart
          title="Approval rate by week"
          unit="%"
          bars={series.map((w) => ({
            key: w.weekStart.toISOString(),
            label: short(w.weekStart),
            value: w.approvalRate,
            detail: w.approvalRate == null ? `Week of ${short(w.weekStart)}: no knocks` : `Week of ${short(w.weekStart)}: ${w.approvalRate}% (${w.wins}/${w.knocks})`,
          }))}
        />
      </Card>
      <Card>
        <BarChart
          title="Average score by week"
          bars={series.map((w) => ({
            key: w.weekStart.toISOString(),
            label: short(w.weekStart),
            value: w.avgScore,
            detail: w.avgScore == null ? `Week of ${short(w.weekStart)}: no scored knocks` : `Week of ${short(w.weekStart)}: ${w.avgScore}/100`,
          }))}
        />
      </Card>

      <Text style={type.label}>Past knocks</Text>
      {state.knocks.length === 0 ? <Text style={type.small}>No knocks yet. Your first door is one tap away.</Text> : null}
      {state.knocks.map((k) => (
        <Pressable key={k.id} accessibilityRole="button" onPress={() => router.push({ pathname: "/scorecard/[id]", params: { id: k.id } })}>
          <Card style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
            <View style={{ width: 8, alignSelf: "stretch", borderRadius: 4, backgroundColor: k.outcome === "win" ? colors.win : colors.loss }} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[type.body, { fontWeight: "700" }]}>{k.outcome === "win" ? "Win" : "Loss"} · {k.scorecard?.persona.profile ?? "Unscored knock"}</Text>
              <Text style={type.small}>{new Date(k.startedAt).toLocaleString()} · {k.ending}</Text>
            </View>
            <Text style={[type.h2, { color: colors.text }]}>{k.total ?? "–"}</Text>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
