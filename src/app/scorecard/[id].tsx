import { Ionicons } from "@expo/vector-icons";
import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BarChart, type Bar } from "../../components/BarChart";
import { Coach } from "../../components/Coach";
import { Door, DoorBadge } from "../../components/Door";
import { Bubble, Button, Card, ErrorText, Label, LessonBar, Screen, StatTile } from "../../components/ui";
import { api } from "../../lib/api";
import { doorFor } from "../../lib/doors";
import { useStore } from "../../lib/store";
import { colors, font, radius, space, type } from "../../lib/theme";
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

/** Status word with its color: never color alone. */
function grade(ratio: number): { word: string; color: string } {
  if (ratio >= 0.8) return { word: "Excellent", color: colors.win };
  if (ratio >= 0.6) return { word: "Good", color: colors.accent };
  if (ratio >= 0.4) return { word: "Fair", color: colors.okay };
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
      update((s) => ({ ...s, knocks: s.knocks.map((k) => (k.id === record.id ? { ...k, scorecard: sc, total: sc.total, outcome: sc.outcome, ending: sc.ending } : k)) }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRescoring(false);
    }
  };

  const sc = record.scorecard;
  const win = record.outcome === "win";
  const look = doorFor(record.id);
  const isFirst = state.knocks.length === 1;

  const footer = (
    <>
      <Button label="Knock on the next door" onPress={() => router.replace({ pathname: "/knock", params: { difficulty: "random", first: "0" } })} />
      <Button label="Back to my street" variant="ghost" onPress={() => router.dismissTo("/(tabs)")} />
    </>
  );

  return (
    <Screen footer={footer}>
      {/* Lesson complete (Duolingo): illustration, title, colored stat tiles. */}
      <View style={styles.hero}>
        <Door look={look} open={win} size={0.62} />
        <Text style={[type.hero, { color: win ? colors.win : colors.text, textAlign: "center" }]}>{win ? `No. ${look.number} booked` : `No. ${look.number} closed`}</Text>
        <Text style={[type.body, { color: colors.secondary, textAlign: "center" }]}>{record.ending}</Text>
      </View>

      {!sc ? (
        <Card>
          <Text style={type.h2}>Not scored yet</Text>
          <Text style={type.small}>The connection dropped before we could score this knock. Your transcript is saved.</Text>
          <ErrorText message={error} />
          <Button label="Score it now" onPress={rescore} loading={rescoring} />
        </Card>
      ) : (
        <ScoreBody sc={sc} win={win} />
      )}

      <Transcript record={record} />

      {isFirst ? (
        <Card style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
          <Ionicons name="phone-portrait-outline" size={24} color={colors.accent} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={type.bodyBold}>Progress saved on this phone</Text>
            <Text style={type.small}>Sign in with Apple or Google, to sync across devices, comes with the TestFlight build.</Text>
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

function ScoreBody({ sc, win }: { sc: Scorecard; win: boolean }) {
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
        <StatTile label="Score" value={String(sc.total)} suffix="/100" color={win ? colors.win : colors.accent} icon="star" />
        <StatTile label="Homeowner" value={DIFF_LABEL[sc.difficulty]} color={colors.okay} icon="person" />
        <StatTile label="You talked" value={String(Math.round(sc.deliveryStats.talkRatio * 100))} suffix="%" color={colors.secondary} icon="chatbubble" />
      </View>

      {/* The coach delivers the one fix. */}
      <View style={styles.coachRow}>
        <Coach size={76} mood={win ? "cheer" : "smile"} />
        <Bubble style={{ flex: 1 }}>
          <Text style={[type.meta, { color: colors.accent }]}>Try this next door</Text>
          <Text style={[type.bodyBold, { fontSize: 17, lineHeight: 24 }]}>{sc.oneFix}</Text>
        </Bubble>
      </View>

      <Card>
        <View style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
          <DoorBadge look={doorFor(sc.knockId)} size={48} />
          <View style={{ flex: 1 }}>
            <Label>Who you met</Label>
            <Text style={type.h2}>{sc.persona.profile}</Text>
          </View>
        </View>
        <View style={styles.reveal}>
          <Text style={type.meta}>Brush-off</Text>
          <Text style={type.body}>"{sc.persona.brushOff}"</Text>
        </View>
        <View style={[styles.reveal, { backgroundColor: colors.okaySoft }]}>
          <Text style={[type.meta, { color: colors.okay }]}>Real concern</Text>
          <Text style={type.body}>{sc.persona.realConcern}</Text>
        </View>
      </Card>

      <Card><BarChart title="Patience" bars={bars} /></Card>

      {sc.tip.their_line ? (
        <Card>
          <Label>Where it went wrong</Label>
          <View style={[styles.said, { backgroundColor: colors.lossSoft }]}>
            <Ionicons name="close-circle" size={20} color={colors.loss} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[type.meta, { color: colors.loss }]}>You said</Text>
              <Text style={type.body}>"{sc.tip.their_line}"</Text>
            </View>
          </View>
          <View style={[styles.said, { backgroundColor: colors.winSoft }]}>
            <Ionicons name="checkmark-circle" size={20} color={colors.win} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[type.meta, { color: colors.win }]}>Try instead</Text>
              <Text style={type.bodyBold}>"{sc.tip.better_line}"</Text>
            </View>
          </View>
          <Text style={type.small}>{sc.tip.why}</Text>
        </Card>
      ) : null}

      <Card>
        <Label>Score breakdown</Label>
        {PARTS.map((p) => {
          const part = sc.parts[p.key];
          const g = grade(part.score / p.max);
          return (
            <View key={p.key} style={{ gap: 6 }} accessible accessibilityLabel={`${p.label}: ${part.score} of ${p.max}, ${g.word}. ${part.note}`}>
              <View style={styles.partHead}>
                <Text style={[type.bodyBold, { flex: 1 }]}>{p.label}</Text>
                <Text style={[styles.grade, { color: g.color }]}>{g.word}</Text>
                <Text style={styles.partScore}>{part.score}/{p.max}</Text>
              </View>
              <LessonBar value={part.score / p.max} color={g.color} />
              <Text style={[type.small, { color: colors.muted }]}>{part.note}</Text>
            </View>
          );
        })}
        <View style={[styles.partHead, styles.trust]}>
          <Ionicons name={sc.trustPenalty.points ? "warning" : "shield-checkmark"} size={20} color={sc.trustPenalty.points ? colors.loss : colors.win} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={type.bodyBold}>Trust {sc.trustPenalty.points ? `−${sc.trustPenalty.points}` : "clean"}</Text>
            {sc.trustPenalty.reasons.length
              ? sc.trustPenalty.reasons.map((r, i) => <Text key={i} style={type.small}>{r}</Text>)
              : <Text style={type.small}>No fake urgency, false "free" claims or impersonation</Text>}
          </View>
        </View>
        <Text style={[type.small, { color: colors.muted }]}>
          {sc.deliveryStats.fillerCount} filler words{sc.deliveryStats.wordsPerMinute ? ` · ${sc.deliveryStats.wordsPerMinute} words per minute` : ""}
        </Text>
      </Card>
    </>
  );
}

function Transcript({ record }: { record: KnockRecord }) {
  const [open, setOpen] = useState(false);
  const player = useRef<AudioPlayer | null>(null);
  useEffect(() => () => player.current?.remove(), []);
  const lines = record.scorecard?.transcript ?? record.localTranscript;
  // Rep audio lives only on this phone, matched to rep lines in order.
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
        <Text style={type.bodyBold}>Transcript</Text>
        <Text style={[type.small, { color: colors.muted, flex: 1 }]}>{lines.length} lines</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={20} color={colors.muted} />
      </Pressable>
      {open && lines.map((l, i) => {
        const rep = l.speaker === "rep";
        const audio = rep ? repAudio[++repIndex] : undefined;
        return (
          <View key={i} style={[styles.bubbleRow, rep && { justifyContent: "flex-end" }]}>
            {audio ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Play your audio" onPress={() => playClip(audio)} hitSlop={8}>
                <Ionicons name="play-circle" size={28} color={colors.accent} />
              </Pressable>
            ) : null}
            <View style={[styles.bubble, rep ? styles.bubbleRep : styles.bubbleHome]}>
              <Text style={[type.body, { fontSize: 15 }]}>{l.text}</Text>
            </View>
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: space.sm, paddingTop: space.md },
  tiles: { flexDirection: "row", gap: space.sm },
  coachRow: { flexDirection: "row", alignItems: "center", gap: space.lg },
  reveal: { gap: 2, padding: space.md, borderRadius: radius.md, backgroundColor: colors.sunken },
  said: { flexDirection: "row", gap: space.sm, padding: space.md, borderRadius: radius.md, alignItems: "flex-start" },
  partHead: { flexDirection: "row", alignItems: "center", gap: space.sm },
  grade: { fontFamily: font.bold, fontSize: 13 },
  partScore: { fontFamily: font.heavy, fontSize: 15, color: colors.text, minWidth: 44, textAlign: "right", fontVariant: ["tabular-nums"] },
  trust: { paddingTop: space.md, borderTopWidth: 2, borderTopColor: colors.border, alignItems: "flex-start" },
  transcriptHead: { flexDirection: "row", alignItems: "center", gap: space.sm },
  bubbleRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  bubble: { maxWidth: "82%", paddingHorizontal: space.md, paddingVertical: 10, borderRadius: radius.lg },
  bubbleHome: { backgroundColor: colors.sunken, borderBottomLeftRadius: 6 },
  bubbleRep: { backgroundColor: colors.accentSoft, borderBottomRightRadius: 6 },
});
