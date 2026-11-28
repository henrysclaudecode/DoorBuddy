import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Door } from "../../components/Door";
import { GoalsCard } from "../../components/GoalsCard";
import { Button, Card, Label, OptionRow, Screen, Sheet } from "../../components/ui";
import { DRILLS_PER_DAY } from "../../lib/content";
import { dateKey } from "../../lib/stats";
import { useStore } from "../../lib/store";
import { colors, radius, space, type } from "../../lib/theme";
import type { DifficultyPick } from "../../lib/types";

const DIFFICULTIES: { key: DifficultyPick; label: string; description: string }[] = [
  { key: "random", label: "Random", description: "Like real doors: you won't know who's behind it." },
  { key: "easy", label: "Easy", description: "Tough at first, warms up to a relevant, honest pitch." },
  { key: "medium", label: "Medium", description: "Guarded. Needs relevance and a real answer to their concern." },
  { key: "hard", label: "Hard", description: "Tests you, cuts off rambling, rarely books." },
];

export default function Home() {
  const { state } = useStore();
  const [difficulty, setDifficulty] = useState<DifficultyPick>("random");
  const [picking, setPicking] = useState(false);
  const drillsDone = state.drills.date === dateKey(new Date()) ? state.drills.results.length : 0;
  const current = DIFFICULTIES.find((d) => d.key === difficulty)!;

  const knock = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    router.push({ pathname: "/knock", params: { difficulty, first: state.knocks.length === 0 ? "1" : "0" } });
  };

  return (
    <Screen>
      <View style={{ gap: 6 }}>
        <Label>{state.profile?.industryLabel} · {state.profile?.role === "owner" ? "Owner" : "Company rep"}</Label>
        <Text style={type.hero}>Ready to knock?</Text>
      </View>

      <Card style={styles.hero}>
        <View style={styles.glow} />
        <Door open={false} size={0.6} />
        <Pressable accessibilityRole="button" accessibilityLabel={`Homeowner difficulty: ${current.label}. Change`} onPress={() => setPicking(true)} style={styles.picker}>
          <Text style={type.small}>Homeowner</Text>
          <Text style={[type.body, { fontWeight: "700" }]}>{current.label}</Text>
          <Ionicons name="chevron-down" size={16} color={colors.muted} />
        </Pressable>
        <Button label="Knock" variant="accent" onPress={knock} style={{ alignSelf: "stretch" }} />
        <Text style={[type.small, { textAlign: "center" }]}>A new homeowner every door. Their difficulty is revealed on the scorecard.</Text>
      </Card>

      <GoalsCard onPress={() => router.push("/(tabs)/history")} />

      <Card onPress={() => router.push("/(tabs)/drills")} label="Daily drills" style={styles.drills}>
        <View style={styles.drillIcon}><Ionicons name="albums" size={20} color={colors.accent} /></View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={type.h2}>Daily drills</Text>
          <View style={{ flexDirection: "row", gap: 5 }} accessibilityLabel={`${drillsDone} of ${DRILLS_PER_DAY} done today`}>
            {Array.from({ length: DRILLS_PER_DAY }).map((_, i) => (
              <View key={i} style={[styles.dot, { backgroundColor: i < drillsDone ? colors.accent : colors.border }]} />
            ))}
          </View>
        </View>
        <Text style={type.small}>{drillsDone >= DRILLS_PER_DAY ? "Done" : `${drillsDone}/${DRILLS_PER_DAY}`}</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.faint} />
      </Card>

      <Sheet visible={picking} onClose={() => setPicking(false)} title="Who opens the door?">
        {DIFFICULTIES.map((d) => (
          <OptionRow key={d.key} title={d.label} description={d.description} selected={d.key === difficulty} onPress={() => { setDifficulty(d.key); setPicking(false); }} />
        ))}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", paddingTop: space.xl, gap: space.lg, overflow: "hidden" },
  glow: { position: "absolute", top: -80, width: 260, height: 260, borderRadius: 130, backgroundColor: "rgba(242,163,58,0.08)" },
  picker: { flexDirection: "row", alignItems: "center", gap: space.sm, paddingVertical: 10, paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: colors.surface2 },
  drills: { flexDirection: "row", alignItems: "center", gap: space.md },
  drillIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center" },
  dot: { flex: 1, maxWidth: 28, height: 5, borderRadius: 3 },
});
