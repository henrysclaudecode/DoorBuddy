import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { GoalsCard } from "../../components/GoalsCard";
import { Card, Screen, Segmented } from "../../components/ui";
import { DRILLS_PER_DAY } from "../../lib/content";
import { dateKey } from "../../lib/stats";
import { useStore } from "../../lib/store";
import { colors, space, type } from "../../lib/theme";
import type { DifficultyPick } from "../../lib/types";

const DIFFICULTIES: { key: DifficultyPick; label: string }[] = [
  { key: "random", label: "Random" },
  { key: "easy", label: "Easy" },
  { key: "medium", label: "Medium" },
  { key: "hard", label: "Hard" },
];

export default function Home() {
  const { state } = useStore();
  const [difficulty, setDifficulty] = useState<DifficultyPick>("random");
  const drillsDone = state.drills.date === dateKey(new Date()) ? state.drills.results.length : 0;

  const knock = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    router.push({ pathname: "/knock", params: { difficulty, first: state.knocks.length === 0 ? "1" : "0" } });
  };

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <Text style={type.title}>Foot in the Door</Text>
        <Text style={type.small}>{state.profile?.industryLabel} · {state.profile?.role === "owner" ? "Business owner" : "Company rep"}</Text>
      </View>

      <View style={styles.hero}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Knock on a new door"
          onPress={knock}
          style={({ pressed }) => [styles.knock, pressed && { transform: [{ scale: 0.96 }] }]}
        >
          <Text style={styles.knockText}>Knock</Text>
          <Text style={styles.knockSub}>New homeowner every door</Text>
        </Pressable>
        <View style={{ alignSelf: "stretch", gap: space.sm }}>
          <Segmented options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />
          <Text style={[type.small, { textAlign: "center" }]}>The homeowner's real difficulty is revealed on the scorecard.</Text>
        </View>
      </View>

      <GoalsCard />

      <Pressable onPress={() => router.push("/(tabs)/drills")} accessibilityRole="button">
        <Card>
          <Text style={type.label}>Daily drills</Text>
          <Text style={type.body}>
            {drillsDone >= DRILLS_PER_DAY ? "All 5 done today. Nice." : `${drillsDone} of ${DRILLS_PER_DAY} objection flashcards done today →`}
          </Text>
        </Card>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: space.xl, paddingVertical: space.lg },
  knock: {
    width: 220, height: 220, borderRadius: 110, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center",
    shadowColor: colors.accent, shadowOpacity: 0.5, shadowRadius: 30, shadowOffset: { width: 0, height: 0 }, elevation: 12,
  },
  knockText: { fontSize: 40, fontWeight: "900", color: colors.accentText, letterSpacing: -1 },
  knockSub: { fontSize: 13, color: colors.accentText, opacity: 0.75, marginTop: 4 },
});
