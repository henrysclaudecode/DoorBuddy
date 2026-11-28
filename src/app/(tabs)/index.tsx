import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Door } from "../../components/Door";
import { INDUSTRY_ICONS } from "../../components/ProfilePicker";
import { Button, Card, Screen } from "../../components/ui";
import { DRILLS_PER_DAY } from "../../lib/content";
import { doorFor } from "../../lib/doors";
import { dateKey, statsForWeek, weekStart } from "../../lib/stats";
import { useStore } from "../../lib/store";
import { colors, font, radius, space, type } from "../../lib/theme";
import type { DifficultyPick } from "../../lib/types";

// Random is the default, per the PRD; the real difficulty is revealed on the scorecard.
const DIFFICULTIES: { key: DifficultyPick; label: string; description: string }[] = [
  { key: "random", label: "Random", description: "Like real doors: you won't know who's behind it" },
  { key: "easy", label: "Easy", description: "Tough at first, warms up to a relevant, honest pitch" },
  { key: "medium", label: "Medium", description: "Guarded. Needs a real answer to their concern" },
  { key: "hard", label: "Hard", description: "Tests you, cuts off rambling, rarely books" },
];

export default function Home() {
  const { state } = useStore();
  const [difficulty, setDifficulty] = useState<DifficultyPick>("random");
  const week = statsForWeek(state.knocks, weekStart(new Date()));
  const drillsDone = state.drills.date === dateKey(new Date()) ? state.drills.results.length : 0;
  const current = DIFFICULTIES.find((d) => d.key === difficulty)!;
  // A new painted door after every knock.
  const nextDoor = doorFor(`next-${state.knocks.length}`);

  const knock = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    router.push({ pathname: "/knock", params: { difficulty, first: state.knocks.length === 0 ? "1" : "0" } });
  };

  return (
    <Screen>
      <View style={styles.stats}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Industry: ${state.profile?.industryLabel}. Change in Settings`} onPress={() => router.push("/(tabs)/settings")} style={styles.stat}>
          <Ionicons name={INDUSTRY_ICONS[state.profile?.industry ?? "other"] ?? "briefcase-outline"} size={20} color={colors.secondary} />
          <Text style={styles.statText} numberOfLines={1}>{state.profile?.industryLabel}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${week.knocks} of ${state.goals.sessions} knocks this week, approval ${week.approvalRate ?? 0} percent. See progress`} onPress={() => router.push("/(tabs)/history")} style={styles.statsRight}>
          <View style={styles.stat}>
            <Ionicons name="flag" size={18} color={colors.accent} />
            <Text style={[styles.statText, { color: colors.accent }]}>{week.knocks}/{state.goals.sessions}</Text>
          </View>
          <View style={styles.stat}>
            <Ionicons name="checkmark-circle" size={18} color={colors.win} />
            <Text style={[styles.statText, { color: colors.win }]}>{week.approvalRate == null ? "–" : `${week.approvalRate}%`}</Text>
          </View>
        </Pressable>
      </View>

      {/* The one thing on this screen: a door, who might open it, and the Knock button. */}
      <View style={styles.hero}>
        <Door look={nextDoor} size={1} />
      </View>

      <View style={{ gap: space.sm }}>
        <Text style={[type.meta, { textAlign: "center" }]}>Who opens the door?</Text>
        <View style={styles.chips} accessibilityRole="radiogroup">
          {DIFFICULTIES.map((d) => {
            const on = d.key === difficulty;
            return (
              <Pressable
                key={d.key}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityHint={d.description}
                onPress={() => setDifficulty(d.key)}
                style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && { borderBottomWidth: 2, transform: [{ translateY: 2 }] }]}
              >
                <Text style={[styles.chipText, on && { color: colors.accent }]}>{d.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[type.small, { textAlign: "center", color: colors.muted }]}>{current.description}</Text>
      </View>

      <Button label="Knock" icon="hand-left" onPress={knock} style={{ minHeight: 60 }} />

      <Card onPress={() => router.push("/(tabs)/drills")} label="Daily drills" style={styles.drills}>
        <View style={styles.drillIcon}><Ionicons name="albums" size={22} color={colors.accent} /></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={type.bodyBold}>Daily drills</Text>
          <Text style={type.small}>{drillsDone >= DRILLS_PER_DAY ? "All 5 done today" : `${DRILLS_PER_DAY - drillsDone} objection flashcards left today`}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.muted} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.md },
  statsRight: { flexDirection: "row", gap: space.lg },
  stat: { flexDirection: "row", alignItems: "center", gap: 6, maxWidth: 170 },
  statText: { fontFamily: font.bold, fontSize: 15, color: colors.secondary },
  hero: { alignItems: "center", paddingTop: space.lg },
  chips: { flexDirection: "row", gap: space.sm },
  chip: { flex: 1, minHeight: 48, borderRadius: radius.md, borderWidth: 2, borderBottomWidth: 4, borderColor: colors.border, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
  chipOn: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  chipText: { fontFamily: font.bold, fontSize: 15, color: colors.secondary },
  drills: { flexDirection: "row", alignItems: "center", gap: space.md },
  drillIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center" },
});
