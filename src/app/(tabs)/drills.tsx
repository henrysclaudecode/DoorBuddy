import { useEffect, useRef, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { Button, Card, ErrorText, Progress, Screen } from "../../components/ui";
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
const RATING_COLOR = { strong: colors.win, okay: colors.accent, weak: colors.loss };

export default function Drills() {
  const { state, update } = useStore();
  const mic = useMic();
  const today = dateKey(new Date());
  const results = state.drills.date === today ? state.drills.results : [];
  const deck = dailyDrills(state.profile?.industry ?? "other", today);
  const index = results.length;
  const objection = deck[index];

  const [stage, setStage] = useState<"ready" | "answering" | "rating" | "rated">("ready");
  const [secondsLeft, setSecondsLeft] = useState(DRILL_SECONDS);
  const [typed, setTyped] = useState("");
  const [last, setLast] = useState<DrillResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const typing = state.settings.inputMode === "text";

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); deviceVoice.stop(); mic.stop().catch(() => {}); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => {
    setError(null);
    setLast(null);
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

  return (
    <Screen>
      <Text style={type.title}>Daily drills</Text>
      <Text style={type.small}>Hear an objection, answer out loud within {DRILL_SECONDS} seconds. Drills never count toward your approval rate.</Text>
      <Progress value={results.length / DRILLS_PER_DAY} />

      {last && stage === "rated" ? (
        <Card>
          <Text style={[type.label, { color: RATING_COLOR[last.rating] }]}>{last.rating}</Text>
          <Text style={type.body}>{last.feedback}</Text>
          {last.example ? <Text style={[type.body, { color: colors.muted }]}>Example: "{last.example}"</Text> : null}
        </Card>
      ) : null}

      {index >= DRILLS_PER_DAY ? (
        <Card>
          <Text style={type.h2}>Done for today</Text>
          <Text style={type.small}>Five new objections tomorrow.</Text>
        </Card>
      ) : (
        <Card>
          <Text style={type.label}>Card {index + 1} of {DRILLS_PER_DAY}</Text>
          {stage === "ready" || stage === "rated" ? (
            <>
              <Text style={type.body}>Tap play to hear the homeowner. The clock starts when they finish.</Text>
              <Button label={stage === "rated" ? "Next objection" : "Play objection"} onPress={start} />
            </>
          ) : (
            <>
              <Text style={[type.h2, { fontStyle: "italic" }]}>"{objection}"</Text>
              {stage === "answering" ? (
                <>
                  <Text style={{ color: secondsLeft <= 5 ? colors.loss : colors.accent, fontSize: 40, fontWeight: "900", textAlign: "center" }} accessibilityLabel={`${secondsLeft} seconds left`}>{secondsLeft}</Text>
                  {typing ? (
                    <TextInput
                      value={typed}
                      onChangeText={setTyped}
                      placeholder="Your answer"
                      placeholderTextColor={colors.faint}
                      multiline
                      style={{ backgroundColor: colors.surface2, color: colors.text, borderRadius: radius.md, padding: space.md, minHeight: 80, fontSize: 16 }}
                    />
                  ) : (
                    <Text style={[type.small, { textAlign: "center" }]}>{mic.recording ? "Listening… answer out loud" : ""}</Text>
                  )}
                  <Button label="Done" onPress={submit} />
                </>
              ) : (
                <View style={{ paddingVertical: space.md }}><Text style={type.small}>Rating your answer…</Text></View>
              )}
            </>
          )}
          <ErrorText message={error} />
        </Card>
      )}
    </Screen>
  );
}
