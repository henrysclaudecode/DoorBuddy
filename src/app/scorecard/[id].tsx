import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BarChart, type Bar } from "../../components/BarChart";
import { Button, Card, ErrorText, Progress, Screen } from "../../components/ui";
import { api } from "../../lib/api";
import { useStore } from "../../lib/store";
import { colors, space, type } from "../../lib/theme";
import type { KnockRecord, Scorecard } from "../../lib/types";
import { playbackMode } from "../../lib/useMic";

const PARTS: { key: keyof Scorecard["parts"]; label: string; max: number }[] = [
  { key: "opener", label: "Opener", max: 15 },
  { key: "clarity", label: "Clarity", max: 15 },
  { key: "discovery", label: "Discovery", max: 20 },
  { key: "objectionHandling", label: "Objection handling", max: 20 },
  { key: "close", label: "Close", max: 20 },
  { key: "delivery", label: "Delivery", max: 10 },
];

const DIFF_LABEL = { easy: "Easy", medium: "Medium", hard: "Hard" };

export default function ScorecardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, update } = useStore();
  const record = state.knocks.find((k) => k.id === id);
  const [rescoring, setRescoring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!record) {
    return (
      <Screen>
        <Text style={type.title}>Knock not found</Text>
        <Button label="Back" onPress={() => router.back()} />
      </Screen>
    );
  }

  const rescore = async () => {
    setRescoring(true);
    setError(null);
    try {
      const sc = await api.score(record.id);
      update((s) => ({
        ...s,
        knocks: s.knocks.map((k) => (k.id === record.id ? { ...k, scorecard: sc, total: sc.total, outcome: sc.outcome, ending: sc.ending } : k)),
      }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRescoring(false);
    }
  };

  const sc = record.scorecard;
  const isFirst = state.knocks.length === 1;

  return (
    <Screen>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: record.outcome === "win" ? colors.win : colors.loss }]}>
          <Text style={styles.badgeText}>{record.outcome === "win" ? "WIN" : "LOSS"}</Text>
        </View>
        <Text style={[type.small, { flex: 1 }]}>{record.ending}</Text>
      </View>

      {!sc ? (
        <Card>
          <Text style={type.h2}>Not scored yet</Text>
          <Text style={type.body}>The connection dropped before we could score this knock. Your transcript is saved.</Text>
          <ErrorText message={error} />
          <Button label="Score it now" onPress={rescore} loading={rescoring} />
        </Card>
      ) : (
        <ScoreBody sc={sc} />
      )}

      <Transcript record={record} />

      {isFirst ? (
        <Card>
          <Text style={type.h2}>Progress saved on this phone</Text>
          <Text style={type.small}>Sign in with Apple or Google, to keep your history across devices, arrives with the TestFlight build. Keep knocking.</Text>
        </Card>
      ) : null}

      <Button label="Knock again" onPress={() => router.replace({ pathname: "/knock", params: { difficulty: "random", first: "0" } })} />
      <Button label="Done" variant="secondary" onPress={() => router.dismissTo("/(tabs)")} />
    </Screen>
  );
}

function ScoreBody({ sc }: { sc: Scorecard }) {
  const lostBarTurn = sc.lostTurnIndex == null ? null : sc.timeline.find((t) => t.turnIndex > sc.lostTurnIndex!)?.turnIndex ?? null;
  const bars: Bar[] = sc.timeline.map((t, i) => ({
    key: String(t.turnIndex),
    label: i === 0 ? "Open" : String(i),
    value: t.patience,
    detail: `${t.patience}/100${t.reason ? ` · ${t.reason}` : ""}`,
    highlight: t.turnIndex === lostBarTurn ? "You lost them here" : undefined,
  }));

  return (
    <>
      <Card style={{ alignItems: "center" }}>
        <Text style={styles.score} accessibilityLabel={`Score ${sc.total} out of 100`}>{sc.total}<Text style={styles.outOf}>/100</Text></Text>
        <Text style={[type.label, { color: colors.accent }]}>Try this next door</Text>
        <Text style={[type.h2, { textAlign: "center" }]}>{sc.oneFix}</Text>
      </Card>

      <Card>
        <Text style={type.label}>Who you met · {DIFF_LABEL[sc.difficulty]}</Text>
        <Text style={type.h2}>{sc.persona.profile}</Text>
        <Text style={type.body}><Text style={styles.k}>Brush-off: </Text>"{sc.persona.brushOff}"</Text>
        <Text style={type.body}><Text style={styles.k}>Real concern: </Text>{sc.persona.realConcern}</Text>
      </Card>

      <Card>
        <BarChart title="Patience" bars={bars} />
      </Card>

      {sc.tip.their_line ? (
        <Card>
          <Text style={type.label}>Where it went wrong</Text>
          <Text style={[type.body, { color: colors.muted }]}>You said: "{sc.tip.their_line}"</Text>
          <Text style={type.body}><Text style={{ color: colors.win, fontWeight: "700" }}>Try: </Text>"{sc.tip.better_line}"</Text>
          <Text style={type.small}>{sc.tip.why}</Text>
        </Card>
      ) : null}

      <Card>
        <Text style={type.label}>Breakdown</Text>
        {PARTS.map((p) => {
          const part = sc.parts[p.key];
          return (
            <View key={p.key} style={{ gap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={[type.body, { fontWeight: "600" }]}>{p.label}</Text>
                <Text style={type.body}>{part.score}/{p.max}</Text>
              </View>
              <Progress value={part.score / p.max} />
              <Text style={type.small}>{part.note}</Text>
            </View>
          );
        })}
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={[type.body, { fontWeight: "600" }]}>Trust penalty</Text>
            <Text style={[type.body, { color: sc.trustPenalty.points ? colors.loss : colors.text }]}>−{sc.trustPenalty.points}</Text>
          </View>
          {sc.trustPenalty.reasons.length
            ? sc.trustPenalty.reasons.map((r, i) => <Text key={i} style={type.small}>• {r}</Text>)
            : <Text style={type.small}>Clean: no fake urgency, false "free" claims or impersonation.</Text>}
        </View>
        <Text style={type.small}>
          You talked {Math.round(sc.deliveryStats.talkRatio * 100)}% of the time · {sc.deliveryStats.fillerCount} filler words
          {sc.deliveryStats.wordsPerMinute ? ` · ${sc.deliveryStats.wordsPerMinute} words/min` : ""}
        </Text>
      </Card>
    </>
  );
}

function Transcript({ record }: { record: KnockRecord }) {
  const player = useRef<AudioPlayer | null>(null);
  useEffect(() => () => player.current?.remove(), []);
  const lines = record.scorecard?.transcript ?? record.localTranscript;
  // Rep audio is only kept locally, matched to rep lines in order.
  const repAudio = record.localTranscript.filter((l) => l.speaker === "rep").map((l) => l.audioUri);
  let repIndex = -1;

  const playClip = async (uri: string) => {
    await playbackMode();
    player.current?.remove();
    player.current = createAudioPlayer({ uri });
    player.current.play();
  };

  return (
    <Card>
      <Text style={type.label}>Transcript</Text>
      {lines.map((l, i) => {
        const audio = l.speaker === "rep" ? repAudio[++repIndex] : undefined;
        return (
          <View key={i} style={{ flexDirection: "row", gap: space.sm, alignItems: "flex-start" }}>
            <Text style={[type.body, { flex: 1, color: l.speaker === "rep" ? colors.text : colors.muted }]}>
              <Text style={{ fontWeight: "700" }}>{l.speaker === "rep" ? "You" : "Homeowner"}: </Text>{l.text}
            </Text>
            {audio ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Play your audio" onPress={() => playClip(audio)} hitSlop={8}>
                <Text style={{ color: colors.accent, fontSize: 16 }}>▶</Text>
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: space.md },
  badge: { paddingHorizontal: space.md, paddingVertical: 6, borderRadius: 6 },
  badgeText: { color: "#0D0B0A", fontWeight: "900", letterSpacing: 1 },
  score: { fontSize: 72, fontWeight: "900", color: colors.text, letterSpacing: -2 },
  outOf: { fontSize: 24, color: colors.muted, fontWeight: "600" },
  k: { color: colors.muted, fontWeight: "700" },
});
