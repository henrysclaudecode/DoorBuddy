import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Coach } from "../components/Coach";
import { DoorBadge } from "../components/Door";
import { router } from "expo-router";
import { Bubble, Button, ErrorText, FeedbackPanel, LessonBar, LessonHeader, Screen } from "../components/ui";
import { Waveform } from "../components/Waveform";
import { track } from "../lib/analytics";
import { api } from "../lib/api";
import { DRILL_SECONDS, DRILLS_PER_DAY, dailyDrills } from "../lib/content";
import { doorFor } from "../lib/doors";
import { dateKey } from "../lib/stats";
import { useStore } from "../lib/store";
import { colors, font, radius, space, type } from "../lib/theme";
import type { DrillResult } from "../lib/types";
import { playbackMode, useMic } from "../lib/useMic";
import { deviceVoice } from "../lib/voice";

const DRILL_VOICE = { id: 1, gender: "male" as const, accent: "Midwestern" };
const now = () => Date.now();
const RESULT = {
  strong: { tone: "win" as const, title: "Strong answer", icon: "checkmark-circle" as const, color: colors.win },
  okay: { tone: "okay" as const, title: "Okay answer", icon: "remove-circle" as const, color: colors.okay },
  weak: { tone: "loss" as const, title: "Needs work", icon: "close-circle" as const, color: colors.loss },
};

export default function Drills() {
  const { state, update } = useStore();
  const mic = useMic();
  const today = dateKey(new Date());
  const results = state.drills.date === today ? state.drills.results : [];
  const deck = dailyDrills(state.profile?.industry ?? "other", today);
  const [stage, setStage] = useState<"ready" | "answering" | "rating" | "rated">("ready");
  const [secondsLeft, setSecondsLeft] = useState(DRILL_SECONDS);
  const [typed, setTyped] = useState("");
  const [typing, setTyping] = useState(state.settings.inputMode === "text");
  const [last, setLast] = useState<DrillResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const index = stage === "rated" ? results.length - 1 : results.length;
  const objection = deck[Math.min(index, deck.length - 1)];
  const look = doorFor(`${today}-${index}`);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); deviceVoice.stop(); mic.stop().catch(() => {}); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => {
    setError(null);
    setStage("answering");
    setSecondsLeft(DRILL_SECONDS);
    await playbackMode();
    await deviceVoice.speak(objection, DRILL_VOICE);
    const started = now();
    if (!typing) await mic.hold(false).catch(() => { setTyping(true); setError("Microphone unavailable, type instead"); });
    timer.current = setInterval(() => {
      const left = DRILL_SECONDS - Math.floor((now() - started) / 1000);
      setSecondsLeft(Math.max(0, left));
      if (left <= 0) submit();
    }, 250);
  };

  const submit = async () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setStage("rating");
    try {
      let answer = typed.trim();
      const clip = await mic.stop();
      if (!typing) answer = clip ? await api.transcribe(clip.uri) : "";
      const r = await api.rateDrill({ industry: state.profile?.industryLabel ?? "home services", role: state.profile?.role ?? "company", objection, answer });
      const result: DrillResult = { objection, answer, ...r };
      setLast(result);
      setTyped("");
      setStage("rated");
      update((s) => ({ ...s, drills: { date: today, results: [...(s.drills.date === today ? s.drills.results : []), result] } }));
      track("drill_completed", { rating: r.rating });
    } catch (e) {
      setError((e as Error).message);
      setStage("ready");
    }
  };

  // All done today.
  if (results.length >= DRILLS_PER_DAY && stage !== "rated") {
    const strong = results.filter((r) => r.rating === "strong").length;
    return (
      <Screen header={<LessonHeader closeIcon="arrow-back" onClose={() => router.back()} value={1} color={colors.win} label="All drills done" />}>
        <View style={styles.done}>
          <Coach size={120} mood="cheer" />
          <Text style={[type.hero, { textAlign: "center" }]}>Drills done for today</Text>
          <Text style={[type.body, { color: colors.secondary, textAlign: "center" }]}>{strong} strong answer{strong === 1 ? "" : "s"} out of {DRILLS_PER_DAY}. Five new objections tomorrow.</Text>
        </View>
        <View style={{ gap: space.sm }}>
          {results.map((r, i) => (
            <View key={i} style={styles.resultRow}>
              <Ionicons name={RESULT[r.rating].icon} size={22} color={RESULT[r.rating].color} />
              <Text style={[type.body, { flex: 1 }]} numberOfLines={2}>"{r.objection}"</Text>
            </View>
          ))}
        </View>
        <Text style={[type.small, { textAlign: "center", color: colors.muted }]}>Drills never count toward your booking rate</Text>
      </Screen>
    );
  }

  const progress = (results.length + (stage === "rated" ? 0 : 0)) / DRILLS_PER_DAY;
  const footer =
    stage === "rated" && last ? (
      <FeedbackPanel tone={RESULT[last.rating].tone} title={RESULT[last.rating].title} action="Continue" onAction={() => { setLast(null); setStage("ready"); }}>
        <Text style={type.body}>{last.feedback}</Text>
        {last.example ? <Text style={[type.bodyBold, { color: RESULT[last.rating].color }]}>Try: "{last.example}"</Text> : null}
      </FeedbackPanel>
    ) : stage === "answering" ? (
      <Button label="Check" onPress={submit} disabled={typing && !typed.trim()} />
    ) : stage === "rating" ? (
      <Button label="Checking" onPress={() => {}} loading />
    ) : null;

  return (
    <Screen header={<LessonHeader closeIcon="arrow-back" onClose={() => router.back()} value={progress} label={`${results.length} of ${DRILLS_PER_DAY} drills done`} />} footer={footer}>
      <View style={{ gap: space.xs }}>
        <Text style={[type.meta, { color: colors.accent }]}>Drill {index + 1} of {DRILLS_PER_DAY}</Text>
        <Text style={type.title}>Answer the homeowner</Text>
      </View>

      {stage === "ready" ? (
        <View style={styles.center}>
          <Pressable accessibilityRole="button" accessibilityLabel="Play the objection" onPress={start} style={({ pressed }) => [styles.speaker, pressed && { borderBottomWidth: 3, transform: [{ translateY: 3 }] }]}>
            <Ionicons name="volume-high" size={56} color="#FFFFFF" />
          </Pressable>
          <Text style={[type.small, { textAlign: "center" }]}>Tap to hear what they say, then answer{"\n"}out loud within {DRILL_SECONDS} seconds</Text>
        </View>
      ) : (
        <>
          <View style={styles.objectionRow}>
            <DoorBadge look={look} size={56} />
            <Bubble style={{ flex: 1 }} onSpeaker={() => deviceVoice.speak(objection, DRILL_VOICE)}>
              <Text style={[type.bodyBold, { fontSize: 18, lineHeight: 25 }]}>{objection}</Text>
            </Bubble>
          </View>

          {stage === "answering" ? (
            <View style={{ gap: space.lg }}>
              <View style={{ gap: space.xs }}>
                <LessonBar value={secondsLeft / DRILL_SECONDS} color={secondsLeft <= 5 ? colors.loss : colors.okay} label={`${secondsLeft} seconds left`} />
                <Text style={[type.meta, { textAlign: "right", fontVariant: ["tabular-nums"] }]}>{secondsLeft}s</Text>
              </View>
              {typing ? (
                <TextInput value={typed} onChangeText={setTyped} placeholder="Type your answer" placeholderTextColor={colors.muted} multiline autoFocus style={styles.input} />
              ) : (
                <View style={[styles.mic, mic.recording && styles.micLive]} accessible accessibilityLabel={mic.recording ? "Listening" : "Microphone starting"}>
                  <Ionicons name="mic" size={26} color="#FFFFFF" />
                  <Waveform active={mic.recording} level={mic.level} />
                </View>
              )}
              <Pressable accessibilityRole="button" onPress={() => { if (!typing) mic.stop().catch(() => {}); setTyping(!typing); }} hitSlop={8} style={{ alignSelf: "center" }}>
                <Text style={styles.link}>{typing ? "Use my voice next time" : "Can't speak now"}</Text>
              </Pressable>
            </View>
          ) : null}
          {last?.answer && stage === "rated" ? <View style={styles.youBubble}><Text style={type.body}>{last.answer}</Text></View> : null}
        </>
      )}
      <ErrorText message={error} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", gap: space.xl, paddingTop: space.xxl },
  speaker: { width: 136, height: 128, borderRadius: 28, backgroundColor: colors.accent, borderBottomWidth: 6, borderBottomColor: colors.accentEdge, alignItems: "center", justifyContent: "center" },
  objectionRow: { flexDirection: "row", alignItems: "center", gap: space.lg },
  mic: { alignSelf: "center", width: 200, height: 72, borderRadius: 20, backgroundColor: colors.accent, borderBottomWidth: 5, borderBottomColor: colors.accentEdge, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.md },
  micLive: { backgroundColor: colors.win, borderBottomColor: colors.winEdge },
  link: { fontFamily: font.bold, fontSize: 14, color: colors.muted },
  input: { backgroundColor: colors.sunken, color: colors.text, borderRadius: radius.md, borderWidth: 2, borderColor: colors.border, padding: space.lg, minHeight: 110, fontSize: 16, fontFamily: font.regular, textAlignVertical: "top" },
  youBubble: { alignSelf: "flex-end", maxWidth: "85%", backgroundColor: colors.accentSoft, borderRadius: radius.lg, borderBottomRightRadius: 6, padding: space.md },
  done: { alignItems: "center", gap: space.md, paddingTop: space.lg },
  resultRow: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 2, borderColor: colors.border },
});
