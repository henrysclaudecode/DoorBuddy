import { Ionicons } from "@expo/vector-icons";
import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BarChart, type Bar } from "../../components/BarChart";
import { Ring } from "../../components/Ring";
import { Button, Card, ErrorText, Label, Screen, StatTile } from "../../components/ui";
import { api } from "../../lib/api";
import { useStore } from "../../lib/store";
import { colors, radius, space, type } from "../../lib/theme";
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

/** Status word + color for a part (Neo Financial "score factors"): never color alone. */
function grade(ratio: number): { word: string; color: string } {
  if (ratio >= 0.8) return { word: "Excellent", color: colors.win };
  if (ratio >= 0.6) return { word: "Good", color: colors.text };
  if (ratio >= 0.4) return { word: "Fair", color: colors.accent };
  return { word: "Needs work", color: colors.loss };
}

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
  const win = record.outcome === "win";
  const isFirst = state.knocks.length === 1;

  const footer = (
    <>
      <Button label="Knock again" variant="accent" onPress={() => router.replace({ pathname: "/knock", params: { difficulty: "random", first: "0" } })} />
      <Button label="Done" variant="ghost" onPress={() => router.dismissTo("/(tabs)")} />
    </>
  );

  return (
    <Screen footer={footer}>
      {/* Outcome header (Brilliant "Lesson complete" + Cal AI ring). */}
      <View style={styles.header}>
        <Label color={win ? colors.win : colors.loss} center>{win ? "Booked" : "Door closed"}</Label>
        {sc ? (
          <Ring value={sc.total / 100} size={176} stroke={14} color={win ? colors.win : colors.accent} label={`Score ${sc.total} out of 100`}>
            <Text style={[type.number, { fontSize: 56 }]}>{sc.total}</Text>
            <Text style={type.small}>out of 100</Text>
          </Ring>
        ) : (
          <View style={styles.unscored}><Ionicons name="cloud-offline-outline" size={44} color={colors.muted} /></View>
        )}
        <Text style={[type.body, { textAlign: "center", color: colors.muted }]}>{record.ending}</Text>
      </View>

      {!sc ? (
        <Card>
          <Text style={type.h2}>Not scored yet</Text>
          <Text style={type.small}>The connection dropped before we could score this knock. Your transcript is saved.</Text>
          <ErrorText message={error} />
          <Button label="Score it now" onPress={rescore} loading={rescoring} />
        </Card>
      ) : (
        <ScoreBody sc={sc} />
      )}

      <Transcript record={record} />

      {isFirst ? (
        <Card style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
          <Ionicons name="phone-portrait-outline" size={22} color={colors.accent} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[type.body, { fontWeight: "700" }]}>Progress saved on this phone</Text>
            <Text style={type.small}>Sign in with Apple or Google, to sync across devices, comes with the TestFlight build.</Text>
          </View>
        </Card>
      ) : null}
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
      <View style={styles.tiles}>
        <StatTile label="Level" value={DIFF_LABEL[sc.difficulty]} />
        <StatTile label="You talked" value={String(Math.round(sc.deliveryStats.talkRatio * 100))} suffix="%" />
        <StatTile label="Fillers" value={String(sc.deliveryStats.fillerCount)} />
      </View>

      <Card style={styles.fix}>
        <Label color={colors.accent}>Try this next door</Label>
        <Text style={[type.h2, { fontSize: 21, lineHeight: 27 }]}>{sc.oneFix}</Text>
      </Card>

      <Card>
        <Label>Who you met</Label>
        <Text style={type.h2}>{sc.persona.profile}</Text>
        <View style={styles.quoteRow}>
          <Ionicons name="hand-left-outline" size={16} color={colors.muted} />
          <Text style={[type.body, { flex: 1 }]}><Text style={styles.k}>Brush-off  </Text>"{sc.persona.brushOff}"</Text>
        </View>
        <View style={styles.quoteRow}>
          <Ionicons name="eye-outline" size={16} color={colors.muted} />
          <Text style={[type.body, { flex: 1 }]}><Text style={styles.k}>Real concern  </Text>{sc.persona.realConcern}</Text>
        </View>
      </Card>

      <Card>
        <BarChart title="Patience" bars={bars} />
      </Card>

      {/* What went wrong (Meetup) as a you-said / try-instead pair. */}
      {sc.tip.their_line ? (
        <Card>
          <Label>Where it went wrong</Label>
          <View style={[styles.said, { borderLeftColor: colors.loss }]}>
            <Text style={type.small}>You said</Text>
            <Text style={[type.body, { color: colors.muted }]}>"{sc.tip.their_line}"</Text>
          </View>
          <View style={[styles.said, { borderLeftColor: colors.win }]}>
            <Text style={type.small}>Try instead</Text>
            <Text style={[type.body, { fontWeight: "600" }]}>"{sc.tip.better_line}"</Text>
          </View>
          <Text style={type.small}>{sc.tip.why}</Text>
        </Card>
      ) : null}

      {/* Score factors (Neo Financial). */}
      <View style={{ gap: space.sm }}>
        <View style={{ paddingHorizontal: space.xs }}><Label>Score factors</Label></View>
        {PARTS.map((p) => {
          const part = sc.parts[p.key];
          const g = grade(part.score / p.max);
          return (
            <View key={p.key} style={[styles.factor, { borderLeftColor: g.color }]} accessible accessibilityLabel={`${p.label}: ${part.score} of ${p.max}, ${g.word}. ${part.note}`}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={type.small}>{p.label}</Text>
                <Text style={[type.number, { fontSize: 20 }]}>{part.score}<Text style={{ fontSize: 13, color: colors.muted }}>/{p.max}</Text></Text>
                <Text style={type.small} numberOfLines={2}>{part.note}</Text>
              </View>
              <Text style={[styles.grade, { color: g.color }]}>● {g.word}</Text>
            </View>
          );
        })}
        <View style={[styles.factor, { borderLeftColor: sc.trustPenalty.points ? colors.loss : colors.win }]}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={type.small}>Trust penalty</Text>
            <Text style={[type.number, { fontSize: 20, color: sc.trustPenalty.points ? colors.loss : colors.text }]}>−{sc.trustPenalty.points}</Text>
            {sc.trustPenalty.reasons.length
              ? sc.trustPenalty.reasons.map((r, i) => <Text key={i} style={type.small}>{r}</Text>)
              : <Text style={type.small}>No fake urgency, false "free" claims or impersonation.</Text>}
          </View>
          <Text style={[styles.grade, { color: sc.trustPenalty.points ? colors.loss : colors.win }]}>● {sc.trustPenalty.points ? "Deducted" : "Clean"}</Text>
        </View>
      </View>
    </>
  );
}

function Transcript({ record }: { record: KnockRecord }) {
  const [open, setOpen] = useState(false);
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
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={styles.transcriptHead}>
        <Label>Transcript · {lines.length} lines</Label>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={colors.muted} />
      </Pressable>
      {open && lines.map((l, i) => {
        const audio = l.speaker === "rep" ? repAudio[++repIndex] : undefined;
        const rep = l.speaker === "rep";
        return (
          <View key={i} style={[styles.bubbleRow, rep && { justifyContent: "flex-end" }]}>
            <View style={[styles.bubble, rep ? styles.bubbleRep : styles.bubbleHome]}>
              <Text style={[type.body, { fontSize: 15 }, rep && { color: colors.ctaText }]}>{l.text}</Text>
            </View>
            {audio ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Play your audio" onPress={() => playClip(audio)} hitSlop={8}>
                <Ionicons name="play-circle" size={26} color={colors.accent} />
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", gap: space.md, paddingTop: space.lg },
  unscored: { width: 176, height: 176, borderRadius: 88, borderWidth: 14, borderColor: colors.surface2, alignItems: "center", justifyContent: "center" },
  tiles: { flexDirection: "row", gap: space.sm },
  fix: { backgroundColor: colors.accentSoft, borderColor: "rgba(242,163,58,0.35)" },
  k: { color: colors.muted, fontWeight: "700" },
  quoteRow: { flexDirection: "row", gap: space.sm, alignItems: "flex-start" },
  said: { borderLeftWidth: 3, paddingLeft: space.md, gap: 2 },
  factor: { flexDirection: "row", alignItems: "center", gap: space.md, backgroundColor: colors.surface, borderRadius: radius.md, padding: space.md, borderLeftWidth: 4, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  grade: { fontSize: 12, fontWeight: "700" },
  transcriptHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  bubbleRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  bubble: { maxWidth: "82%", paddingHorizontal: space.md, paddingVertical: 10, borderRadius: 18 },
  bubbleHome: { backgroundColor: colors.surface2, borderBottomLeftRadius: 6 },
  bubbleRep: { backgroundColor: colors.cta, borderBottomRightRadius: 6 },
});
