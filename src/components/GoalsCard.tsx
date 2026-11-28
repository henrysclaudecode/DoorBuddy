import { Text, View } from "react-native";
import { statsForWeek, weekStart } from "../lib/stats";
import { useStore } from "../lib/store";
import { colors, space, type } from "../lib/theme";
import { Ring } from "./Ring";
import { Card, Label } from "./ui";

/** Weekly goals as a WHOOP-style gauge plus the approval-rate stat. */
export function GoalsCard({ onPress }: { onPress?: () => void }) {
  const { state } = useStore();
  const week = statsForWeek(state.knocks, weekStart(new Date()));
  const { sessions, approval } = state.goals;
  const hitApproval = week.approvalRate != null && week.approvalRate >= approval;
  return (
    <Card onPress={onPress} label="This week's goals" style={{ flexDirection: "row", alignItems: "center", gap: space.lg }}>
      <Ring value={week.knocks / sessions} size={92} stroke={9} label={`${week.knocks} of ${sessions} knocks this week`}>
        <Text style={[type.number, { fontSize: 24 }]}>{week.knocks}<Text style={{ fontSize: 14, color: colors.muted }}>/{sessions}</Text></Text>
      </Ring>
      <View style={{ flex: 1, gap: 6 }}>
        <Label>This week</Label>
        <Text style={type.h2}>{week.knocks >= sessions ? "Knock goal hit" : `${sessions - week.knocks} knock${sessions - week.knocks === 1 ? "" : "s"} to goal`}</Text>
        <Text style={type.small}>
          Approval{" "}
          <Text style={{ color: hitApproval ? colors.win : colors.text, fontWeight: "700" }}>{week.approvalRate == null ? "–" : `${week.approvalRate}%`}</Text>
          {"  "}· goal {approval}%
        </Text>
      </View>
    </Card>
  );
}
