import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Door } from "../components/Door";
import { Button, Label, OptionRow, Sheet } from "../components/ui";
import { Waveform } from "../components/Waveform";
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

const MODES: { key: InputMode; label: string; description: string }[] = [
  { key: "handsfree", label: "Hands-free", description: "Just talk. We send when you pause." },
  { key: "hold", label: "Hold to talk", description: "Best in noisy places." },
  { key: "text", label: "Type", description: "When you can't talk out loud. They still answer by voice." },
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
  const [modePicker, setModePicker] = useState(false);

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
    setModePicker(false);
    if (inputMode === settings.inputMode) return;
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
  const busy = phase === "scoring" || phase === "closing";
  const yourTurn = phase === "rep";
  const status =
    phase === "approach" ? (homeownerName ? "Someone's coming to the door" : "Knocking…") :
    phase === "homeowner" ? "Talking" :
    phase === "rep" ? (settings.inputMode === "handsfree" ? (mic.recording ? "Listening… just talk" : "Your turn") : "Your turn") :
    phase === "thinking" ? "Thinking…" :
    phase === "closing" ? "The door closes" :
    phase === "scoring" ? "Scoring your knock…" : "Connection problem";
  const wave = phase === "homeowner" ? "homeowner" : yourTurn && mic.recording ? "rep" : phase === "thinking" || phase === "approach" ? "thinking" : "idle";
  const lastRep = [...lines].reverse().find((l) => l.speaker === "rep");
  const mode = MODES.find((m) => m.key === settings.inputMode)!;

  const sendDraft = () => {
    const t = draft;
    setDraft("");
    sendRep(t);
  };

  // Center mic: hands-free = tap to send now; hold = press and hold; text = back to hands-free.
  const micProps =
    settings.inputMode === "hold"
      ? {
        onPressIn: () => { mic.hold(settings.saveAudio).catch(() => setNotice("Microphone unavailable.")); },
        onPressOut: async () => onClip(await mic.stop()),
        accessibilityLabel: "Hold to talk",
      }
      : settings.inputMode === "handsfree"
        ? { onPress: async () => { if (mic.recording) onClip(await mic.stop()); }, accessibilityLabel: "Send now" }
        : { onPress: () => setMode("handsfree"), accessibilityLabel: "Switch to hands-free" };

  return (
    <LinearGradient colors={["#1B2632", "#07090B"]} locations={[0, 0.7]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        {/* Call header (Meta AI voice call): who, and what's happening. No timer, per the PRD. */}
        <View style={styles.top}>
          <View style={{ width: 40 }} />
          <View style={{ alignItems: "center", flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>{homeownerName ?? "Front door"}</Text>
            <Text style={type.small} accessibilityLiveRegion="polite">{status}</Text>
          </View>
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: settings.captions }}
            accessibilityLabel="Captions"
            onPress={() => update((s) => ({ ...s, settings: { ...s.settings, captions: !s.settings.captions } }))}
            style={[styles.cc, settings.captions && { backgroundColor: colors.text }]}
            hitSlop={8}
          >
            <Text style={[styles.ccText, settings.captions && { color: colors.ctaText }]}>CC</Text>
          </Pressable>
        </View>

        <View style={styles.stage}>
          <View style={styles.halo} />
          <Door open={open} speaking={phase === "homeowner"} size={0.72} />
          <Waveform mode={wave} level={mic.level} />
        </View>

        {/* Live captions (Mindtrip interview). */}
        <View style={styles.captions}>
          {showCaptions && caption ? <Text style={styles.captionText}>{caption}</Text> : null}
          {lastRep ? <Text style={styles.you} numberOfLines={2}>You: {lastRep.text}</Text> : null}
          {notice ? <Text style={[type.small, { color: colors.accent }]}>{notice}</Text> : null}
        </View>

        {phase === "error" ? (
          <View style={styles.controls}>
            <Text style={[type.body, { color: colors.loss, textAlign: "center" }]}>{error}</Text>
            <Button label="Try again" onPress={() => { setPhase("thinking"); retry.current?.(); }} />
            {homeownerName ? <Button label="End knock and score it" variant="secondary" onPress={() => finish("loss", false)} /> : null}
          </View>
        ) : (
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.controls}>
            {settings.inputMode === "text" ? (
              <View style={styles.inputRow}>
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  placeholder={yourTurn ? "Say something…" : "Wait for your turn"}
                  placeholderTextColor={colors.faint}
                  editable={yourTurn}
                  style={styles.input}
                  returnKeyType="send"
                  onSubmitEditing={sendDraft}
                  accessibilityLabel="Your reply"
                />
                <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={!yourTurn || !draft.trim()} onPress={sendDraft} style={[styles.send, (!yourTurn || !draft.trim()) && { opacity: 0.35 }]}>
                  <Ionicons name="arrow-up" size={20} color={colors.ctaText} />
                </Pressable>
              </View>
            ) : null}

            <Pressable onPress={() => setModePicker(true)} accessibilityRole="button" accessibilityLabel={`Talk mode: ${mode.label}. Change`} style={styles.modeChip} disabled={busy}>
              <Text style={type.small}>{settings.inputMode === "hold" ? (mic.recording ? "Release to send" : "Hold the mic to talk") : settings.inputMode === "handsfree" ? (mic.recording ? "Tap the mic to send now" : mode.label) : "Typing"}</Text>
              <Ionicons name="chevron-up" size={14} color={colors.muted} />
            </Pressable>

            {/* Control pill (Meta AI): keyboard · mic · end. */}
            <View style={styles.pill}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={settings.inputMode === "text" ? "Stop typing" : "Type instead"}
                onPress={() => setMode(settings.inputMode === "text" ? "handsfree" : "text")}
                style={[styles.pillBtn, settings.inputMode === "text" && { backgroundColor: colors.text }]}
                disabled={busy}
              >
                <Ionicons name="keypad" size={22} color={settings.inputMode === "text" ? colors.ctaText : colors.text} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={!yourTurn && !(settings.inputMode === "text")}
                {...micProps}
                style={[styles.mic, mic.recording && { backgroundColor: colors.accent }, !yourTurn && settings.inputMode !== "text" && { opacity: 0.4 }]}
              >
                <Ionicons name={mic.recording ? "mic" : settings.inputMode === "text" ? "mic-outline" : "mic"} size={30} color={mic.recording ? "#1A1207" : colors.text} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Walk away" onPress={walkAway} disabled={busy} style={[styles.pillBtn, { backgroundColor: colors.loss }]}>
                <Ionicons name="close" size={26} color="#fff" />
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        )}

        <Sheet visible={modePicker} onClose={() => setModePicker(false)} title="How you talk">
          {MODES.map((m) => (
            <OptionRow key={m.key} title={m.label} description={m.description} selected={m.key === settings.inputMode} onPress={() => setMode(m.key)} />
          ))}
          <View style={{ paddingTop: space.sm }}><Label>Walking away counts as a loss</Label></View>
        </Sheet>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", paddingHorizontal: space.lg, paddingTop: space.sm },
  name: { color: colors.text, fontSize: 17, fontWeight: "700" },
  cc: { width: 40, height: 28, borderRadius: 8, borderWidth: 1.5, borderColor: colors.text, alignItems: "center", justifyContent: "center" },
  ccText: { color: colors.text, fontWeight: "800", fontSize: 12 },
  stage: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.xl },
  halo: { position: "absolute", width: 320, height: 320, borderRadius: 160, backgroundColor: "rgba(242,163,58,0.06)" },
  captions: { paddingHorizontal: space.xl, gap: space.sm, minHeight: 110, justifyContent: "flex-end" },
  captionText: { color: colors.text, fontSize: 22, lineHeight: 30, fontWeight: "600", letterSpacing: -0.3 },
  you: { color: colors.faint, fontSize: 15, lineHeight: 20 },
  controls: { padding: space.lg, gap: space.md, alignItems: "stretch" },
  modeChip: { alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 6, paddingHorizontal: space.md },
  pill: { alignSelf: "center", flexDirection: "row", alignItems: "center", gap: space.xl, paddingVertical: space.md, paddingHorizontal: space.xl, borderRadius: radius.pill, backgroundColor: "rgba(255,255,255,0.08)" },
  pillBtn: { width: 54, height: 54, borderRadius: 27, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.1)" },
  mic: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.16)" },
  inputRow: { flexDirection: "row", gap: space.sm, alignItems: "center" },
  input: { flex: 1, backgroundColor: "rgba(255,255,255,0.08)", color: colors.text, borderRadius: radius.pill, paddingHorizontal: space.lg, fontSize: 16, minHeight: 50 },
  send: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.cta, alignItems: "center", justifyContent: "center" },
});
