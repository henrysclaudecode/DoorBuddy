import { Text, View } from "react-native";
import { statsForWeek, weekStart } from "../lib/stats";
import { useStore } from "../lib/store";
import { colors, space, type } from "../lib/theme";
import { Card, Progress } from "./ui";

export function GoalsCard() {
  const { state } = useStore();
  const week = statsForWeek(state.knocks, weekStart(new Date()));
  const { sessions, approval } = state.goals;
  return (
    <Card>
      <Text style={type.label}>This week</Text>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={type.body}>Knocks</Text>
          <Text style={[type.body, { fontWeight: "700" }]}>{week.knocks} / {sessions}</Text>
        </View>
        <Progress value={week.knocks / sessions} />
      </View>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={type.body}>Approval rate</Text>
          <Text style={[type.body, { fontWeight: "700" }]}>
            {week.approvalRate == null ? "–" : `${week.approvalRate}%`} <Text style={type.small}>goal {approval}%</Text>
          </Text>
        </View>
        <Progress value={(week.approvalRate ?? 0) / approval} color={(week.approvalRate ?? 0) >= approval ? colors.win : colors.accent} />
      </View>
      <Text style={[type.small, { marginTop: space.xs }]}>Approval rate = booked doors ÷ knocks this week.</Text>
    </Card>
  );
}
