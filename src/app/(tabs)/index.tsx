import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { DoorBadge } from "../../components/Door";
import { INDUSTRY_ICONS } from "../../components/ProfilePicker";
import { Card, OptionRow, Screen, Sheet } from "../../components/ui";
import { DRILLS_PER_DAY } from "../../lib/content";
import { doorFor } from "../../lib/doors";
import { dateKey, statsForWeek, weekStart } from "../../lib/stats";
import { useStore } from "../../lib/store";
import { colors, font, radius, space, type } from "../../lib/theme";
import type { DifficultyPick, KnockRecord } from "../../lib/types";

const DIFFICULTIES: { key: DifficultyPick; label: string; description: string }[] = [
  { key: "random", label: "Random", description: "Like real doors: you won't know who's behind it" },
  { key: "easy", label: "Easy", description: "Tough at first, warms up to a relevant, honest pitch" },
  { key: "medium", label: "Medium", description: "Guarded. Needs relevance and a real answer to their concern" },
  { key: "hard", label: "Hard", description: "Tests you, cuts off rambling, rarely books" },
];

// Zigzag offsets for the street path (Duolingo lesson path).
const OFFSETS = [0, 56, 80, 56, 0, -56, -80, -56];

export default function Home() {
  const { state } = useStore();
  const [difficulty, setDifficulty] = useState<DifficultyPick>("random");
  const [picking, setPicking] = useState(false);
  const week = statsForWeek(state.knocks, weekStart(new Date()));
  const drillsDone = state.drills.date === dateKey(new Date()) ? state.drills.results.length : 0;
  const goal = state.goals.sessions;
  const current = DIFFICULTIES.find((d) => d.key === difficulty)!;

  // This week's doors, oldest first, then the next door, then the rest of the goal.
  const start = weekStart(new Date());
  const thisWeek = state.knocks.filter((k) => new Date(k.startedAt) >= start).slice(0, 4).reverse();
  const upcoming = Math.min(3, Math.max(0, goal - week.knocks - 1));

  const knock = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    router.push({ pathname: "/knock", params: { difficulty, first: state.knocks.length === 0 ? "1" : "0" } });
  };

  let slot = 0;
  return (
    <Screen>
      {/* Top stats row (Duolingo): industry, this week's knocks, approval, drills. */}
      <View style={styles.stats}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Industry: ${state.profile?.industryLabel}. Change in Settings`} onPress={() => router.push("/(tabs)/settings")} style={styles.stat}>
          <Ionicons name={INDUSTRY_ICONS[state.profile?.industry ?? "other"] ?? "briefcase-outline"} size={20} color={colors.secondary} />
          <Text style={styles.statText} numberOfLines={1}>{state.profile?.industryLabel}</Text>
        </Pressable>
        <View style={styles.statsRight}>
          <View style={styles.stat} accessible accessibilityLabel={`${week.knocks} of ${goal} knocks this week`}>
            <Ionicons name="flag" size={18} color={colors.accent} />
            <Text style={[styles.statText, { color: colors.accent }]}>{week.knocks}/{goal}</Text>
          </View>
          <View style={styles.stat} accessible accessibilityLabel={`Approval rate ${week.approvalRate ?? 0} percent`}>
            <Ionicons name="checkmark-circle" size={18} color={colors.win} />
            <Text style={[styles.statText, { color: colors.win }]}>{week.approvalRate == null ? "–" : `${week.approvalRate}%`}</Text>
          </View>
        </View>
      </View>

      {/* Unit banner (Duolingo). */}
      <Pressable accessibilityRole="button" accessibilityLabel="This week's goal. See progress" onPress={() => router.push("/(tabs)/history")} style={({ pressed }) => [styles.banner, pressed && { transform: [{ translateY: 2 }], borderBottomWidth: 2 }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.bannerKicker}>This week</Text>
          <Text style={styles.bannerTitle}>{week.knocks >= goal ? "Goal reached, keep knocking" : `Knock ${goal} doors`}</Text>
        </View>
        <View style={styles.bannerIcon}><Ionicons name="stats-chart" size={20} color="#FFFFFF" /></View>
      </Pressable>

      <Pressable accessibilityRole="button" accessibilityLabel={`Homeowner difficulty: ${current.label}. Change`} onPress={() => setPicking(true)} style={styles.picker}>
        <Text style={type.small}>Homeowner</Text>
        <Text style={[type.bodyBold, { color: colors.accent }]}>{current.label}</Text>
        <Ionicons name="chevron-down" size={16} color={colors.accent} />
      </Pressable>

      {/* The street: past doors, the next door, then the rest of the week's goal. */}
      <View style={styles.path}>
        {thisWeek.map((k) => <PastDoor key={k.id} k={k} offset={OFFSETS[slot++ % OFFSETS.length]} />)}

        <View style={[styles.node, { transform: [{ translateX: OFFSETS[slot++ % OFFSETS.length] }] }]}>
          <View style={styles.startTag}><Text style={styles.startText}>Knock</Text><View style={styles.startTail} /></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Knock on the next door" onPress={knock} style={({ pressed }) => [styles.currentRing]}>
            {({ pressed }) => (
              <View style={[styles.current, pressed && { borderBottomWidth: 3, transform: [{ translateY: 3 }] }]}>
                <Ionicons name="hand-left" size={34} color="#FFFFFF" />
              </View>
            )}
          </Pressable>
        </View>

        {Array.from({ length: upcoming }).map((_, i) => (
          <View key={i} style={[styles.node, { transform: [{ translateX: OFFSETS[slot++ % OFFSETS.length] }] }]}>
            <View style={styles.locked}><Ionicons name="home" size={26} color={colors.borderStrong} /></View>
          </View>
        ))}
        <View style={[styles.node, { transform: [{ translateX: OFFSETS[slot++ % OFFSETS.length] }] }]}>
          <View style={[styles.locked, week.knocks >= goal && { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}>
            <Ionicons name="trophy" size={26} color={week.knocks >= goal ? colors.accent : colors.borderStrong} />
          </View>
          <Text style={[type.meta, { marginTop: space.xs }]}>Weekly goal</Text>
        </View>
      </View>

      <Card onPress={() => router.push("/(tabs)/drills")} label="Daily drills" style={styles.drills}>
        <View style={styles.drillIcon}><Ionicons name="albums" size={22} color={colors.accent} /></View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={type.h2}>Daily drills</Text>
          <Text style={type.small}>{drillsDone >= DRILLS_PER_DAY ? "All 5 done today" : `${DRILLS_PER_DAY - drillsDone} objection flashcards left today`}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.muted} />
      </Card>

      <Sheet visible={picking} onClose={() => setPicking(false)} title="Who opens the door?">
        {DIFFICULTIES.map((d) => (
          <OptionRow key={d.key} title={d.label} description={d.description} selected={d.key === difficulty} onPress={() => { setDifficulty(d.key); setPicking(false); }} />
        ))}
      </Sheet>
    </Screen>
  );
}

function PastDoor({ k, offset }: { k: KnockRecord; offset: number }) {
  const win = k.outcome === "win";
  const look = doorFor(k.id);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Door ${look.number}: ${win ? "booked" : "closed"}, score ${k.total ?? "not scored"}. Open scorecard`}
      onPress={() => router.push({ pathname: "/scorecard/[id]", params: { id: k.id } })}
      style={[styles.node, { transform: [{ translateX: offset }] }]}
    >
      <View>
        <DoorBadge look={look} size={64} />
        <View style={[styles.outcome, { backgroundColor: win ? colors.win : colors.loss }]}>
          <Ionicons name={win ? "checkmark" : "close"} size={14} color="#FFFFFF" />
        </View>
      </View>
      <Text style={[type.meta, { marginTop: space.xs }]}>No. {look.number} · {k.total ?? "–"}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.md },
  statsRight: { flexDirection: "row", gap: space.lg },
  stat: { flexDirection: "row", alignItems: "center", gap: 6, maxWidth: 170 },
  statText: { fontFamily: font.bold, fontSize: 15, color: colors.secondary },
  banner: { flexDirection: "row", alignItems: "center", gap: space.md, backgroundColor: colors.accent, borderRadius: radius.lg, padding: space.lg, borderBottomWidth: 4, borderBottomColor: colors.accentEdge },
  bannerKicker: { fontFamily: font.bold, fontSize: 13, color: "rgba(255,255,255,0.8)" },
  bannerTitle: { fontFamily: font.bold, fontSize: 19, color: "#FFFFFF" },
  bannerIcon: { width: 44, height: 44, borderRadius: 12, borderWidth: 2, borderColor: "rgba(255,255,255,0.35)", alignItems: "center", justifyContent: "center" },
  picker: { alignSelf: "center", flexDirection: "row", alignItems: "center", gap: space.sm, paddingVertical: space.sm, paddingHorizontal: space.lg, borderRadius: radius.pill, borderWidth: 2, borderColor: colors.border },
  path: { alignItems: "center", gap: space.lg, paddingVertical: space.sm },
  node: { alignItems: "center" },
  outcome: { position: "absolute", right: -4, bottom: -2, width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#FFFFFF" },
  startTag: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: space.md, paddingVertical: 6, marginBottom: 10 },
  startText: { fontFamily: font.bold, fontSize: 15, color: colors.accent },
  startTail: { position: "absolute", bottom: -8, alignSelf: "center", width: 12, height: 12, backgroundColor: colors.surface, borderRightWidth: 2, borderBottomWidth: 2, borderColor: colors.border, transform: [{ rotate: "45deg" }] },
  currentRing: { padding: 6, borderRadius: 52, borderWidth: 4, borderColor: colors.accentSoft },
  current: { width: 84, height: 80, borderRadius: 42, backgroundColor: colors.accent, borderBottomWidth: 6, borderBottomColor: colors.accentEdge, alignItems: "center", justifyContent: "center" },
  locked: { width: 64, height: 60, borderRadius: 32, backgroundColor: colors.sunken, borderWidth: 2, borderBottomWidth: 5, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  drills: { flexDirection: "row", alignItems: "center", gap: space.md },
  drillIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center" },
});
