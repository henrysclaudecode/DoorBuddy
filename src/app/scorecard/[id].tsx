import { Ionicons } from "@expo/vector-icons";
import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BarChart, type Bar } from "../../components/BarChart";
import { Coach } from "../../components/Coach";
import { Door, DoorBadge } from "../../components/Door";
import { Bubble, Button, Card, ErrorText, Label, LessonBar, Screen } from "../../components/ui";
import { api } from "../../lib/api";
import { recordDoor } from "../../lib/doors";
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

const DIFFICULTY = {
  easy: { label: "Easy", line: "Warms up to an honest, relevant pitch" },
  medium: { label: "Medium", line: "Guarded. Needed a real answer to their concern" },
  hard: { label: "Hard", line: "Rarely books, even after a strong pitch" },
};

/** Status word with its color: never color alone. */
function grade(ratio: number): { word: string; color: string } {
  if (ratio >= 0.8) return { word: "Excellent", color: colors.win };
  if (ratio >= 0.6) return { word: "Good", color: colors.accent };
  if (ratio >= 0.4) return { word: "Fair", color: colors.okay };
  return { word: "Needs work", color: colors.loss };
}

/** Talk ratio target for door-to-door: let the homeowner talk. */
function talkVerdict(ratio: number): { word: string; color: string } {
  if (ratio > 0.6) return { word: "Talked too much", color: colors.loss };
  if (ratio > 0.5) return { word: "A bit high", color: colors.okay };
  if (ratio < 0.25) return { word: "Too quiet", color: colors.okay };
  return { word: "On target", color: colors.win };
}

/** Milestones from the server, or derived for older records. */
function milestonesOf(sc: Scorecard) {
  if (sc.milestones) return sc.milestones;
  const homeownerTurns = sc.transcript.filter((t) => t.speaker === "homeowner").length;
  return { pastBrushOff: sc.outcome === "win" || homeownerTurns >= 3, concernFound: sc.outcome === "win", booked: sc.outcome === "win" };
}

export default function ScorecardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, update } = useStore();
  const record = state.knocks.find((k) => k.id === id);
  const [rescoring, setRescoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [highlight, setHighlight] = useState<number | null>(null);
  // Hick's law: the four things a rep needs show first; the rest waits behind one tap.
  const [expanded, setExpanded] = useState(false);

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
  const look = recordDoor(record);
  const name = sc?.persona.name ?? record.homeownerName;
  const isFirst = state.knocks.length === 1;

  const showLine = (i: number) => {
    setTranscriptOpen(true);
    setHighlight(i);
  };

  const footer = (
    <>
      <Button label="Knock on a new door" icon="hand-left" onPress={() => router.replace({ pathname: "/knock", params: { difficulty: "random", first: "0" } })} />
      <Button label="Back home" variant="ghost" onPress={() => router.dismissTo("/(tabs)")} />
    </>
  );

  return (
    <Screen footer={footer}>
      {/* 1. Outcome: booked or rejected, and what was booked. */}
      <View style={styles.hero}>
        <Door look={look} open={win} size={0.5} />
        <View style={[styles.outcome, { backgroundColor: win ? colors.winSoft : colors.lossSoft }]}>
          <Ionicons name={win ? "checkmark-circle" : "close-circle"} size={22} color={win ? colors.win : colors.loss} />
          <Text style={[styles.outcomeText, { color: win ? colors.win : colors.loss }]}>{win ? "Booked" : "Rejected"}</Text>
        </View>
        <Text style={[type.body, { color: colors.secondary, textAlign: "center" }]}>{record.ending}</Text>
        {name ? <Text style={[type.small, { color: colors.muted }]}>{name}'s door</Text> : null}
      </View>

      {!sc ? (
        <Card>
          <Text style={type.h2}>Not scored yet</Text>
          <Text style={type.small}>The connection dropped before we could score this knock. Your transcript is saved.</Text>
          <ErrorText message={error} />
          <Button label="Score it now" onPress={rescore} loading={rescoring} />
        </Card>
      ) : (
        <ScoreBody sc={sc} win={win} look={look} onShowLine={showLine} expanded={expanded} />
      )}

      {sc ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => setExpanded(!expanded)}
          style={({ pressed }) => [styles.more, pressed && { borderBottomWidth: 2, transform: [{ translateY: 2 }] }]}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[type.bodyBold, { color: colors.accent }]}>{expanded ? "Hide the full breakdown" : "See the full breakdown"}</Text>
            {!expanded ? <Text style={[type.small, { color: colors.muted }]}>What you said, how far you got, patience, transcript</Text> : null}
          </View>
          <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={20} color={colors.accent} />
        </Pressable>
      ) : null}

      {!sc || expanded ? (
        <Transcript record={record} open={transcriptOpen} onToggle={() => setTranscriptOpen(!transcriptOpen)} highlight={highlight} />
      ) : null}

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

function ScoreBody({ sc, win, look, onShowLine, expanded }: { sc: Scorecard; win: boolean; look: ReturnType<typeof recordDoor>; onShowLine: (i: number) => void; expanded: boolean }) {
  const g = grade(sc.total / 100);
  const d = DIFFICULTY[sc.difficulty];
  const ms = milestonesOf(sc);
  const steps = [
    { label: "Past the brush-off", done: ms.pastBrushOff },
    { label: "Found the real concern", done: ms.concernFound },
    { label: "Booked", done: ms.booked },
  ];
  const stoppedAt = steps.findIndex((s) => !s.done);
  const talk = talkVerdict(sc.deliveryStats.talkRatio);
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
      {/* 2–3. Score and difficulty, kept separate from the outcome on purpose. */}
      <Card>
        <View style={styles.summaryRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Label>Your score</Label>
            <Text style={[type.number, { fontSize: 36 }]}>{sc.total}<Text style={{ fontSize: 16, color: colors.muted }}> / 100</Text></Text>
          </View>
          <Text style={[styles.gradeWord, { color: g.color }]}>{g.word}</Text>
        </View>
        <LessonBar value={sc.total / 100} color={g.color} label={`Score ${sc.total} out of 100`} />
        <Text style={[type.small, { color: colors.muted }]}>
          {win && sc.total < 60 ? "You booked it, but the pitch had gaps. An easier homeowner can say yes to a weak pitch." :
            !win && sc.total >= 70 ? "Strong pitch, still a no. Tough homeowners turn down good pitches, just like real doors." :
            "Your score rates the pitch, not the outcome."}
        </Text>
        <View style={styles.divider} />
        <View style={styles.summaryRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Label>Homeowner difficulty</Label>
            <Text style={type.h2}>{d.label}</Text>
            <Text style={[type.small, { color: colors.muted }]}>{d.line}</Text>
          </View>
          <View style={styles.diffDots} accessibilityElementsHidden>
            {["easy", "medium", "hard"].map((k, i) => (
              <View key={k} style={[styles.diffDot, { backgroundColor: i <= ["easy", "medium", "hard"].indexOf(sc.difficulty) ? colors.okay : colors.border }]} />
            ))}
          </View>
        </View>
      </Card>

      {/* 4. What to improve. */}
      <View style={styles.coachRow}>
        <Coach size={72} mood={win ? "cheer" : "smile"} />
        <Bubble style={{ flex: 1 }}>
          <Text style={[type.meta, { color: colors.accent }]}>What to improve</Text>
          <Text style={[type.bodyBold, { fontSize: 17, lineHeight: 24 }]}>{sc.oneFix}</Text>
        </Bubble>
      </View>

      {expanded ? (
        <>
      {sc.tip.their_line ? (
        <Card>
          <Label>{win ? "What could have gone better" : "Where you lost them"}</Label>
          <Pressable accessibilityRole="button" accessibilityHint="Shows this line in the transcript" onPress={() => onShowLine(sc.tip.turn_index)} style={[styles.said, { backgroundColor: colors.lossSoft }]}>
            <Ionicons name="close-circle" size={20} color={colors.loss} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[type.meta, { color: colors.loss }]}>You said{sc.tip.turn_index < sc.transcript.length ? ` · line ${sc.tip.turn_index + 1}` : ""}</Text>
              <Text style={type.body}>"{sc.tip.their_line}"</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.loss} />
          </Pressable>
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
        <Label>How far you got</Label>
        {steps.map((s, i) => (
          <View key={s.label} style={styles.stepRow}>
            <Ionicons name={s.done ? "checkmark-circle" : i === stoppedAt ? "close-circle" : "ellipse-outline"} size={22} color={s.done ? (i === 2 ? colors.win : colors.accent) : i === stoppedAt ? colors.loss : colors.borderStrong} />
            <Text style={[type.bodyBold, !s.done && { color: i === stoppedAt ? colors.loss : colors.muted }]}>{s.label}</Text>
            {i === stoppedAt ? <Text style={[type.small, { color: colors.loss }]}>Stopped here</Text> : null}
          </View>
        ))}
      </Card>

      <Card>
        <View style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
          <DoorBadge look={look} size={44} />
          <View style={{ flex: 1 }}>
            <Label>Who you met</Label>
            <Text style={type.h2}>{sc.persona.profile}</Text>
          </View>
        </View>
        <View style={styles.reveal}>
          <Text style={type.meta}>Their brush-off</Text>
          <Text style={type.body}>"{sc.persona.brushOff}"</Text>
        </View>
        <View style={[styles.reveal, { backgroundColor: colors.okaySoft }]}>
          <Text style={[type.meta, { color: colors.okay }]}>What was really on their mind</Text>
          <Text style={type.body}>{sc.persona.realConcern}</Text>
        </View>
      </Card>

      <Card><BarChart title="Their patience, line by line" bars={bars} /></Card>

      <Card>
        <Label>Score breakdown</Label>
        {PARTS.map((p) => {
          const part = sc.parts[p.key];
          const pg = grade(part.score / p.max);
          return (
            <View key={p.key} style={{ gap: 6 }} accessible accessibilityLabel={`${p.label}: ${part.score} of ${p.max}, ${pg.word}. ${part.note}`}>
              <View style={styles.partHead}>
                <Text style={[type.bodyBold, { flex: 1 }]}>{p.label}</Text>
                <Text style={[styles.partGrade, { color: pg.color }]}>{pg.word}</Text>
                <Text style={styles.partScore}>{part.score}/{p.max}</Text>
              </View>
              <LessonBar value={part.score / p.max} color={pg.color} />
              <Text style={[type.small, { color: colors.muted }]}>{part.note}</Text>
            </View>
          );
        })}
        <View style={styles.talk}>
          <Text style={[type.bodyBold, { flex: 1 }]}>You talked {Math.round(sc.deliveryStats.talkRatio * 100)}% of the time</Text>
          <Text style={[styles.partGrade, { color: talk.color }]}>{talk.word}</Text>
        </View>
        <Text style={[type.small, { color: colors.muted }]}>
          Aim for 30–50% and let the homeowner talk · {sc.deliveryStats.fillerCount} filler words{sc.deliveryStats.wordsPerMinute ? ` · ${sc.deliveryStats.wordsPerMinute} words per minute` : ""}
        </Text>
        <View style={[styles.partHead, styles.trust]}>
          <Ionicons name={sc.trustPenalty.points ? "warning" : "shield-checkmark"} size={20} color={sc.trustPenalty.points ? colors.loss : colors.win} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={type.bodyBold}>Trust {sc.trustPenalty.points ? `−${sc.trustPenalty.points}` : "clean"}</Text>
            {sc.trustPenalty.reasons.length
              ? sc.trustPenalty.reasons.map((r, i) => <Text key={i} style={type.small}>{r}</Text>)
              : <Text style={type.small}>No fake urgency, false "free" claims or impersonation</Text>}
          </View>
        </View>
      </Card>
        </>
      ) : null}
    </>
  );
}

function Transcript({ record, open, onToggle, highlight }: { record: KnockRecord; open: boolean; onToggle: () => void; highlight: number | null }) {
  const player = useRef<AudioPlayer | null>(null);
  useEffect(() => () => player.current?.remove(), []);
  const lines = record.scorecard?.transcript ?? record.localTranscript;
  const name = record.scorecard?.persona.name ?? record.homeownerName ?? "Homeowner";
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
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={styles.transcriptHead}>
        <Text style={type.bodyBold}>Transcript</Text>
        <Text style={[type.small, { color: colors.muted, flex: 1 }]}>{lines.length} lines</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={20} color={colors.muted} />
      </Pressable>
      {open && lines.map((l, i) => {
        const rep = l.speaker === "rep";
        const audio = rep ? repAudio[++repIndex] : undefined;
        const marked = i === highlight;
        return (
          <View key={i} style={[styles.line, marked && styles.lineMarked]}>
            <Text style={styles.lineNo}>{i + 1}</Text>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[type.meta, { color: rep ? colors.accent : colors.muted }]}>{rep ? "You" : name}</Text>
              <Text style={type.body}>{l.text}</Text>
            </View>
            {audio ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Play your audio" onPress={() => playClip(audio)} hitSlop={8}>
                <Ionicons name="play-circle" size={28} color={colors.accent} />
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: space.sm, paddingTop: space.sm },
  more: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg, borderRadius: radius.lg, borderWidth: 2, borderBottomWidth: 4, borderColor: colors.border },
  outcome: { flexDirection: "row", alignItems: "center", gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.sm, borderRadius: radius.pill, marginTop: space.sm },
  outcomeText: { fontFamily: font.heavy, fontSize: 24 },
  summaryRow: { flexDirection: "row", alignItems: "center", gap: space.md },
  gradeWord: { fontFamily: font.bold, fontSize: 15 },
  divider: { height: 2, backgroundColor: colors.border },
  diffDots: { flexDirection: "row", gap: 4 },
  diffDot: { width: 10, height: 22, borderRadius: 3 },
  coachRow: { flexDirection: "row", alignItems: "center", gap: space.lg },
  said: { flexDirection: "row", gap: space.sm, padding: space.md, borderRadius: radius.md, alignItems: "center" },
  stepRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  reveal: { gap: 2, padding: space.md, borderRadius: radius.md, backgroundColor: colors.sunken },
  partHead: { flexDirection: "row", alignItems: "center", gap: space.sm },
  partGrade: { fontFamily: font.bold, fontSize: 13 },
  partScore: { fontFamily: font.heavy, fontSize: 15, color: colors.text, minWidth: 44, textAlign: "right", fontVariant: ["tabular-nums"] },
  talk: { flexDirection: "row", alignItems: "center", gap: space.sm, paddingTop: space.md, borderTopWidth: 2, borderTopColor: colors.border },
  trust: { paddingTop: space.md, borderTopWidth: 2, borderTopColor: colors.border, alignItems: "flex-start" },
  transcriptHead: { flexDirection: "row", alignItems: "center", gap: space.sm },
  line: { flexDirection: "row", gap: space.sm, alignItems: "flex-start", padding: space.sm, borderRadius: radius.sm },
  lineMarked: { backgroundColor: colors.lossSoft },
  lineNo: { fontFamily: font.bold, fontSize: 12, color: colors.muted, width: 18, textAlign: "right", paddingTop: 2, fontVariant: ["tabular-nums"] },
});
