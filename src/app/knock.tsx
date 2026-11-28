import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Door } from "../components/Door";
import { Button, Segmented } from "../components/ui";
import { track } from "../lib/analytics";
import { api, ApiError, type KnockStart } from "../lib/api";
import { play, startAmbience, stopAmbience } from "../lib/sounds";
import { useStore } from "../lib/store";
import { colors, radius, space, type } from "../lib/theme";
import type { DifficultyPick, InputMode, KnockRecord } from "../lib/types";
import { playbackMode, useMic, type Clip } from "../lib/useMic";
import { deviceVoice } from "../lib/voice";

type Phase = "approach" | "homeowner" | "rep" | "thinking" | "closing" | "scoring" | "error";
type Line = KnockRecord["localTranscript"][number];

const MODES: { key: InputMode; label: string }[] = [
  { key: "handsfree", label: "Hands-free" },
  { key: "hold", label: "Hold to talk" },
  { key: "text", label: "Type" },
];

export default function Knock() {
  const params = useLocalSearchParams<{ difficulty?: DifficultyPick; first?: string }>();
  const { state, update } = useStore();
  const { settings, profile } = state;
  const mic = useMic();

  const [phase, setPhase] = useState<Phase>("approach");
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [caption, setCaption] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const knock = useRef<KnockStart | null>(null);
  const alive = useRef(true);
  const linesRef = useRef<Line[]>([]);
  const [homeownerName, setHomeownerName] = useState<string | null>(null);
  const modeRef = useRef(settings.inputMode);
  const settingsRef = useRef(settings);
  useEffect(() => {
    modeRef.current = settings.inputMode;
    settingsRef.current = settings;
  }, [settings]);
  const retry = useRef<(() => void) | null>(null);
  // Long-lived mic callbacks always reach the latest handler.
  const onClipRef = useRef<(clip: Clip | null) => void>(() => {});

  const addLine = (l: Line) => {
    linesRef.current = [...linesRef.current, l];
    setLines(linesRef.current);
  };

  // ---- the conversation loop ----

  const listen = () => {
    if (!alive.current) return;
    setPhase("rep");
    if (modeRef.current === "handsfree") {
      // modeRef mirrors settings so this stays correct inside long-lived callbacks.
      mic.listen(settingsRef.current.saveAudio, (clip) => onClipRef.current(clip)).catch(() => {
        setNotice("Microphone unavailable. Switched to typing.");
        update((s) => ({ ...s, settings: { ...s.settings, inputMode: "text" } }));
      });
    }
  };

  const homeownerSays = async (text: string) => {
    if (!alive.current || !knock.current) return;
    setPhase("homeowner");
    setCaption(text);
    addLine({ speaker: "homeowner", text });
    await playbackMode();
    await deviceVoice.speak(text, knock.current.voice);
  };

  const finish = async (outcome: "win" | "loss" | null, slam: boolean) => {
    if (!alive.current) return;
    await mic.stop().catch(() => null);
    setPhase("closing");
    stopAmbience();
    setOpen(false);
    Haptics.notificationAsync(outcome === "win" ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
    await play(slam ? "doorSlam" : "doorClose", settingsRef.current.sounds);
    await score();
  };

  const score = async () => {
    const k = knock.current;
    if (!k || !alive.current) return;
    setPhase("scoring");
    let record: KnockRecord;
    try {
      const sc = await api.score(k.knockId);
      record = { id: k.knockId, startedAt: k.startedAt, outcome: sc.outcome, total: sc.total, ending: sc.ending, scorecard: sc, localTranscript: linesRef.current };
      track("knock_completed", { outcome: sc.outcome, score: sc.total, difficulty: sc.difficulty, industry: profile?.industry });
    } catch {
      // Dropped connection: keep the transcript so far; scoring can be retried from History.
      record = { id: k.knockId, startedAt: k.startedAt, outcome: "loss", total: null, ending: "Connection dropped", scorecard: null, localTranscript: linesRef.current };
    }
    if (state.knocks.length === 0) track("first_knock");
    update((s) => ({ ...s, knocks: [record, ...s.knocks.filter((x) => x.id !== record.id)] }));
    if (alive.current) router.replace({ pathname: "/scorecard/[id]", params: { id: record.id } });
  };

  const sendRep = async (text: string, clip?: Clip) => {
    const k = knock.current;
    if (!k || !alive.current) return;
    const clean = text.trim();
    if (!clean) {
      setNotice("Didn't catch that. Try again.");
      listen();
      return;
    }
    setNotice(null);
    addLine({ speaker: "rep", text: clean, audioUri: settingsRef.current.saveAudio ? clip?.uri : undefined });
    setPhase("thinking");
    try {
      const r = await api.turn({ knockId: k.knockId, text: clean, durationMs: clip?.durationMs });
      if (r.reply) await homeownerSays(r.reply);
      if (r.ended) await finish(r.outcome, Boolean(r.slam));
      else listen();
    } catch (e) {
      // Remove the unsent line so a retry doesn't duplicate it.
      linesRef.current = linesRef.current.slice(0, -1);
      setLines(linesRef.current);
      showError(e, () => sendRep(clean, clip));
    }
  };

  const onClip = async (clip: Clip | null) => {
    if (!alive.current) return;
    if (!clip || clip.durationMs < 400) {
      listen();
      return;
    }
    setPhase("thinking");
    try {
      const text = await api.transcribe(clip.uri);
      await sendRep(text, clip);
    } catch (e) {
      showError(e, () => onClip(clip));
    }
  };

  useEffect(() => {
    onClipRef.current = onClip;
  });

  const showError = (e: unknown, again: () => void) => {
    if (!alive.current) return;
    setError(e instanceof ApiError ? e.message : "Something went wrong.");
    retry.current = again;
    setPhase("error");
  };

  const setMode = (inputMode: InputMode) => {
    update((s) => ({ ...s, settings: { ...s.settings, inputMode } }));
    if (phase === "rep") {
      mic.stop().then(() => {
        if (inputMode === "handsfree") listen();
      });
    }
  };

  // ---- start: knock, footsteps, door opens ----
  useEffect(() => {
    alive.current = true;
    const run = async () => {
      if (!profile) return;
      await playbackMode();
      const sounds = settingsRef.current.sounds;
      const starting = api.startKnock({
        industry: profile.industry,
        industryOther: profile.industry === "other" ? profile.industryLabel : undefined,
        role: profile.role,
        difficulty: params.difficulty ?? "random",
        firstKnock: params.first === "1",
      });
      // The knock or doorbell plays while the homeowner is being generated.
      await play(Math.random() < 0.5 ? "knock" : "doorbell", sounds);
      const k = await starting;
      knock.current = k;
      setHomeownerName(k.homeownerName);
      if (!alive.current) return;
      await play("footsteps", sounds);
      startAmbience(k.ambience, sounds);
      setOpen(true);
      await play("doorOpen", sounds);
      await homeownerSays(k.opening);
      listen();
    };
    run().catch((e) => showError(e, () => router.back()));
    return () => {
      alive.current = false;
      deviceVoice.stop();
      stopAmbience();
      mic.stop().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const walkAway = async () => {
    deviceVoice.stop();
    if (!knock.current) {
      router.back();
      return;
    }
    await finish("loss", false);
  };

  const showCaptions = settings.captions || settings.inputMode === "text";
  const status =
    phase === "approach" ? (homeownerName ? "Someone's coming…" : "Knocking…") :
    phase === "homeowner" ? `${homeownerName ?? "Homeowner"} is talking` :
    phase === "rep" ? (settings.inputMode === "handsfree" ? (mic.recording ? "Listening… just talk" : "Your turn") : "Your turn") :
    phase === "thinking" ? "…" :
    phase === "closing" ? "The door closes" :
    phase === "scoring" ? "Scoring your knock…" : "";

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <Pressable onPress={walkAway} accessibilityRole="button" hitSlop={12} disabled={phase === "scoring" || phase === "closing"}>
          <Text style={styles.walk}>Walk away</Text>
        </Pressable>
        <Text style={type.small}>{status}</Text>
      </View>

      <View style={styles.stage}>
        <Door open={open} speaking={phase === "homeowner"} size={0.9} />
        {showCaptions && caption ? (
          <View style={styles.caption}><Text style={styles.captionText}>{caption}</Text></View>
        ) : null}
      </View>

      <ScrollView style={styles.log} contentContainerStyle={{ gap: 6 }} ref={(r) => r?.scrollToEnd({ animated: true })}>
        {lines.filter((l) => l.speaker === "rep").slice(-2).map((l, i) => (
          <Text key={i} style={styles.you} numberOfLines={3}>You: {l.text}</Text>
        ))}
        {notice ? <Text style={[type.small, { color: colors.accent }]}>{notice}</Text> : null}
      </ScrollView>

      {phase === "error" ? (
        <View style={styles.controls}>
          <Text style={[type.body, { color: colors.loss }]}>{error}</Text>
          <Button label="Try again" onPress={() => { setPhase("thinking"); retry.current?.(); }} />
          {homeownerName ? <Button label="End knock and score it" variant="secondary" onPress={() => finish("loss", false)} /> : null}
        </View>
      ) : (
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.controls}>
          <Segmented options={MODES} value={settings.inputMode} onChange={setMode} />
          {settings.inputMode === "handsfree" && (
            <View style={styles.meterRow} accessibilityLabel={mic.recording ? "Listening" : "Not listening"}>
              {Array.from({ length: 16 }).map((_, i) => (
                <View key={i} style={[styles.meterBar, { opacity: mic.recording && mic.level * 16 > i ? 1 : 0.2 }]} />
              ))}
            </View>
          )}
          {settings.inputMode === "hold" && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hold to talk"
              disabled={phase !== "rep"}
              onPressIn={() => mic.hold(settings.saveAudio).catch(() => setNotice("Microphone unavailable."))}
              onPressOut={async () => onClip(await mic.stop())}
              style={[styles.hold, mic.recording && { backgroundColor: colors.loss }, phase !== "rep" && { opacity: 0.4 }]}
            >
              <Text style={styles.holdText}>{mic.recording ? "Release to send" : "Hold to talk"}</Text>
            </Pressable>
          )}
          {settings.inputMode === "text" && (
            <View style={{ flexDirection: "row", gap: space.sm }}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder={phase === "rep" ? "Say something…" : "Wait for your turn"}
                placeholderTextColor={colors.faint}
                editable={phase === "rep"}
                style={styles.input}
                returnKeyType="send"
                onSubmitEditing={() => { const t = draft; setDraft(""); sendRep(t); }}
                accessibilityLabel="Your reply"
              />
              <Button label="Send" disabled={phase !== "rep" || !draft.trim()} onPress={() => { const t = draft; setDraft(""); sendRep(t); }} />
            </View>
          )}
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0D0B0A" },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: space.lg, paddingVertical: space.md },
  walk: { color: colors.muted, fontSize: 15, fontWeight: "600" },
  stage: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.lg, paddingHorizontal: space.lg },
  caption: { backgroundColor: "rgba(0,0,0,0.55)", borderRadius: radius.md, padding: space.md, maxWidth: 360 },
  captionText: { color: colors.text, fontSize: 18, lineHeight: 25, textAlign: "center" },
  log: { maxHeight: 90, paddingHorizontal: space.lg },
  you: { color: colors.muted, fontSize: 14 },
  controls: { padding: space.lg, gap: space.md },
  meterRow: { flexDirection: "row", gap: 4, justifyContent: "center", height: 28, alignItems: "center" },
  meterBar: { width: 8, height: 24, borderRadius: 4, backgroundColor: colors.accent },
  hold: { height: 72, borderRadius: radius.lg, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" },
  holdText: { color: colors.accentText, fontSize: 18, fontWeight: "800" },
  input: { flex: 1, backgroundColor: colors.surface2, color: colors.text, borderRadius: radius.md, paddingHorizontal: space.md, fontSize: 16, minHeight: 52 },
});
