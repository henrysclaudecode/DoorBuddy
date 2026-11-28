import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ring } from "../../components/Ring";
import { Button, ErrorText, Label, Screen } from "../../components/ui";
import { Waveform } from "../../components/Waveform";
import { track } from "../../lib/analytics";
import { api } from "../../lib/api";
import { DRILL_SECONDS, DRILLS_PER_DAY, dailyDrills } from "../../lib/content";
import { dateKey } from "../../lib/stats";
import { useStore } from "../../lib/store";
import { colors, radius, space, type } from "../../lib/theme";
import type { DrillResult } from "../../lib/types";
import { playbackMode, useMic } from "../../lib/useMic";
import { deviceVoice } from "../../lib/voice";

const DRILL_VOICE = { id: 1, gender: "male" as const, accent: "Midwestern" };
const now = () => Date.now();
const RATING = {
  strong: { color: colors.win, icon: "checkmark-circle" as const, word: "Strong" },
  okay: { color: colors.accent, icon: "remove-circle" as const, word: "Okay" },
  weak: { color: colors.loss, icon: "close-circle" as const, word: "Weak" },
};

export default function Drills() {
  const { state, update } = useStore();
  const mic = useMic();
  const today = dateKey(new Date());
  const results = state.drills.date === today ? state.drills.results : [];
  const deck = dailyDrills(state.profile?.industry ?? "other", today);
  const [stage, setStage] = useState<"ready" | "answering" | "rating" | "rated">(results.length ? "rated" : "ready");
  const [secondsLeft, setSecondsLeft] = useState(DRILL_SECONDS);
  const [typed, setTyped] = useState("");
  const [last, setLast] = useState<DrillResult | null>(results[results.length - 1] ?? null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const typing = state.settings.inputMode === "text";

  // Showing a rated card keeps the index on it until "Next".
  const index = stage === "rated" && last ? results.length - 1 : results.length;
  const objection = deck[Math.min(index, deck.length - 1)];
  const allDone = results.length >= DRILLS_PER_DAY && stage !== "rated";

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); deviceVoice.stop(); mic.stop().catch(() => {}); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => {
    setLast(null);
    setStage("ready");
  };

  const start = async () => {
    setError(null);
    await playbackMode();
    await deviceVoice.speak(objection, DRILL_VOICE);
    setStage("answering");
    setSecondsLeft(DRILL_SECONDS);
    const started = now();
    if (!typing) await mic.hold(false).catch(() => setError("Microphone unavailable. Switch to typing in Settings."));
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
      if (!typing) {
        const clip = await mic.stop();
        answer = clip ? await api.transcribe(clip.uri) : "";
      }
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

  // Results (Quizlet "You're learning!").
  if (allDone) {
    const strong = results.filter((r) => r.rating === "strong").length;
    return (
      <Screen>
        <View style={styles.doneHead}>
          <Label color={colors.accent} center>Daily drills</Label>
          <Ring value={1} size={150} stroke={12} color={colors.win} label="All 5 drills done">
            <Ionicons name="checkmark" size={56} color={colors.win} />
          </Ring>
          <Text style={[type.title, { textAlign: "center" }]}>Done for today</Text>
          <Text style={[type.body, { color: colors.muted, textAlign: "center" }]}>{strong} strong answer{strong === 1 ? "" : "s"} out of {DRILLS_PER_DAY}. Five new objections tomorrow.</Text>
        </View>
        <View style={{ gap: space.sm }}>
          {results.map((r, i) => (
            <View key={i} style={styles.resultRow}>
              <Ionicons name={RATING[r.rating].icon} size={20} color={RATING[r.rating].color} />
              <Text style={[type.body, { flex: 1 }]} numberOfLines={2}>"{r.objection}"</Text>
              <Text style={[type.small, { color: RATING[r.rating].color, fontWeight: "700" }]}>{RATING[r.rating].word}</Text>
            </View>
          ))}
        </View>
      </Screen>
    );
  }

  const footer =
    stage === "ready" ? <Button label="Play objection" icon="play" onPress={start} /> :
    stage === "answering" ? <Button label="Done answering" onPress={submit} disabled={typing && !typed.trim()} /> :
    stage === "rated" ? <Button label={results.length >= DRILLS_PER_DAY ? "See today's results" : "Next objection"} onPress={next} /> :
    <Button label="Rating…" onPress={() => {}} loading />;

  return (
    <Screen footer={footer}>
      <View style={styles.topRow}>
        <Text style={type.title}>Drills</Text>
        <Text style={[type.body, { color: colors.muted, fontWeight: "700" }]}>{index + 1} of {DRILLS_PER_DAY}</Text>
      </View>
      <View style={styles.dots}>
        {Array.from({ length: DRILLS_PER_DAY }).map((_, i) => (
          <View key={i} style={[styles.dot, { backgroundColor: i < results.length ? colors.accent : i === index ? colors.text : colors.border }]} />
        ))}
      </View>

      {/* One big card (Headway). */}
      <View style={styles.card}>
        <Label>Homeowner says</Label>
        {stage === "ready" ? (
          <View style={styles.hidden}>
            <Pressable accessibilityRole="button" accessibilityLabel="Play objection" onPress={start} style={styles.play}>
              <Ionicons name="play" size={34} color={colors.ctaText} />
            </Pressable>
            <Text style={[type.small, { textAlign: "center" }]}>Listen, then answer out loud.{"\n"}You get {DRILL_SECONDS} seconds.</Text>
          </View>
        ) : (
          <Text style={styles.objection}>"{objection}"</Text>
        )}

        {stage === "answering" ? (
          <View style={{ alignItems: "center", gap: space.lg }}>
            <Ring value={secondsLeft / DRILL_SECONDS} size={96} stroke={8} color={secondsLeft <= 5 ? colors.loss : colors.accent} label={`${secondsLeft} seconds left`}>
              <Text style={[type.number, { fontSize: 30 }]}>{secondsLeft}</Text>
            </Ring>
            {typing ? (
              <TextInput
                value={typed}
                onChangeText={setTyped}
                placeholder="Type your answer"
                placeholderTextColor={colors.faint}
                multiline
                autoFocus
                style={styles.input}
              />
            ) : (
              <Waveform mode={mic.recording ? "rep" : "idle"} level={mic.level} />
            )}
          </View>
        ) : null}

        {stage === "rating" ? <Text style={[type.small, { textAlign: "center" }]}>Rating your answer…</Text> : null}

        {stage === "rated" && last ? (
          <View style={{ gap: space.md }}>
            <View style={styles.ratingRow}>
              <Ionicons name={RATING[last.rating].icon} size={22} color={RATING[last.rating].color} />
              <Text style={[type.h2, { color: RATING[last.rating].color }]}>{RATING[last.rating].word}</Text>
            </View>
            {last.answer ? <Text style={[type.small, { fontStyle: "italic" }]}>You: "{last.answer}"</Text> : null}
            <Text style={type.body}>{last.feedback}</Text>
            {last.example ? (
              <View style={styles.example}>
                <Label>Try saying</Label>
                <Text style={[type.body, { fontWeight: "600" }]}>"{last.example}"</Text>
              </View>
            ) : null}
          </View>
        ) : null}
        <ErrorText message={error} />
      </View>
      <Text style={[type.small, { textAlign: "center" }]}>Drills never count toward your approval rate.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  dots: { flexDirection: "row", gap: 6 },
  dot: { flex: 1, height: 4, borderRadius: 2 },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.xl, gap: space.xl, minHeight: 360, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  hidden: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.lg },
  play: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.cta, alignItems: "center", justifyContent: "center" },
  objection: { color: colors.text, fontSize: 26, lineHeight: 34, fontWeight: "700", letterSpacing: -0.4 },
  input: { alignSelf: "stretch", backgroundColor: colors.surface2, color: colors.text, borderRadius: radius.md, padding: space.md, minHeight: 90, fontSize: 16 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  example: { backgroundColor: colors.surface2, borderRadius: radius.md, padding: space.md, gap: 6 },
  doneHead: { alignItems: "center", gap: space.md, paddingTop: space.lg },
  resultRow: { flexDirection: "row", alignItems: "center", gap: space.md, backgroundColor: colors.surface, borderRadius: radius.md, padding: space.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
});
