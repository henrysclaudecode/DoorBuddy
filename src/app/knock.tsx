import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Door } from "../components/Door";
import { Bubble, Button, FeedbackPanel, LessonHeader } from "../components/ui";
import { Waveform } from "../components/Waveform";
import { track } from "../lib/analytics";
import { api, ApiError, type KnockStart } from "../lib/api";
import { doorFor, NEUTRAL_DOOR } from "../lib/doors";
import { play, startAmbience, stopAmbience } from "../lib/sounds";
import { useStore } from "../lib/store";
import { colors, font, radius, space, type } from "../lib/theme";
import type { DifficultyPick, InputMode, KnockRecord } from "../lib/types";
import { playbackMode, useMic, type Clip } from "../lib/useMic";
import { deviceVoice } from "../lib/voice";

type Phase = "approach" | "homeowner" | "rep" | "thinking" | "closing" | "result" | "error";
type Line = KnockRecord["localTranscript"][number];

// Live milestones on the lesson bar. Patience itself stays hidden until the scorecard.
const MILESTONES = ["Past the brush-off", "Real concern found", "Booked"] as const;

export default function Knock() {
  const params = useLocalSearchParams<{ difficulty?: DifficultyPick; first?: string }>();
  const { state, update } = useStore();
  const { settings, profile } = state;
  const mic = useMic();

  const [phase, setPhase] = useState<Phase>("approach");
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [caption, setCaption] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [homeownerName, setHomeownerName] = useState<string | null>(null);
  const [doorLook, setDoorLook] = useState(NEUTRAL_DOOR);
  const [reached, setReached] = useState(0); // milestones reached, 0..3
  const [toast, setToast] = useState<string | null>(null);
  const [result, setResult] = useState<{ outcome: "win" | "loss"; ending: string } | null>(null);
  const [scoring, setScoring] = useState(false);

  const knock = useRef<KnockStart | null>(null);
  const alive = useRef(true);
  const linesRef = useRef<Line[]>([]);
  const reachedRef = useRef(0);
  const scorePromise = useRef<Promise<string> | null>(null);
  const modeRef = useRef(settings.inputMode);
  const settingsRef = useRef(settings);
  useEffect(() => {
    modeRef.current = settings.inputMode;
    settingsRef.current = settings;
  }, [settings]);
  const retry = useRef<(() => void) | null>(null);
  const onClipRef = useRef<(clip: Clip | null) => void>(() => {});

  const addLine = (l: Line) => {
    linesRef.current = [...linesRef.current, l];
    setLines(linesRef.current);
  };

  const reach = (n: number) => {
    if (n <= reachedRef.current) return;
    reachedRef.current = n;
    setReached(n);
    setToast(MILESTONES[n - 1]);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setTimeout(() => alive.current && setToast(null), 2600);
  };

  // ---- the conversation loop ----

  const listen = () => {
    if (!alive.current) return;
    setPhase("rep");
    if (modeRef.current === "handsfree") {
      mic.listen(settingsRef.current.saveAudio, (clip) => onClipRef.current(clip)).catch(() => {
        setNotice("Microphone unavailable, switched to typing");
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

  const replay = async () => {
    if (!knock.current || !caption || phase !== "rep") return;
    await mic.stop().catch(() => null);
    await deviceVoice.speak(caption, knock.current.voice);
    listen();
  };

  /** Scores in the background while the result panel shows; resolves to the record id. */
  const startScoring = (): Promise<string> => {
    const k = knock.current!;
    return (async () => {
      let record: KnockRecord;
      try {
        const sc = await api.score(k.knockId);
        record = { id: k.knockId, startedAt: k.startedAt, outcome: sc.outcome, total: sc.total, ending: sc.ending, scorecard: sc, localTranscript: linesRef.current };
        track("knock_completed", { outcome: sc.outcome, score: sc.total, difficulty: sc.difficulty, industry: profile?.industry });
      } catch {
        // Dropped connection: keep the transcript; scoring can be retried from the scorecard.
        record = { id: k.knockId, startedAt: k.startedAt, outcome: "loss", total: null, ending: "Connection dropped", scorecard: null, localTranscript: linesRef.current };
      }
      if (state.knocks.length === 0) track("first_knock");
      update((s) => ({ ...s, knocks: [record, ...s.knocks.filter((x) => x.id !== record.id)] }));
      return record.id;
    })();
  };

  const finish = async (outcome: "win" | "loss", ending: string, slam: boolean) => {
    if (!alive.current || !knock.current) return;
    await mic.stop().catch(() => null);
    setPhase("closing");
    if (outcome === "win") reach(3);
    scorePromise.current = startScoring();
    stopAmbience();
    setOpen(false);
    Haptics.notificationAsync(outcome === "win" ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
    await play(slam ? "doorSlam" : "doorClose", settingsRef.current.sounds);
    if (!alive.current) return;
    setResult({ outcome, ending });
    setPhase("result");
  };

  const continueToScore = async () => {
    if (!scorePromise.current) return;
    setScoring(true);
    const id = await scorePromise.current;
    if (alive.current) router.replace({ pathname: "/scorecard/[id]", params: { id } });
  };

  const sendRep = async (text: string, clip?: Clip) => {
    const k = knock.current;
    if (!k || !alive.current) return;
    const clean = text.trim();
    if (!clean) {
      setNotice("Didn't catch that, try again");
      listen();
      return;
    }
    setNotice(null);
    addLine({ speaker: "rep", text: clean, audioUri: settingsRef.current.saveAudio ? clip?.uri : undefined });
    setPhase("thinking");
    try {
      const r = await api.turn({ knockId: k.knockId, text: clean, durationMs: clip?.durationMs });
      const repTurns = linesRef.current.filter((l) => l.speaker === "rep").length;
      if (!r.ended && repTurns >= 2) reach(1);
      if (r.concernRevealed) { reach(1); reach(2); }
      if (r.reply) await homeownerSays(r.reply);
      if (r.ended) await finish(r.outcome ?? "loss", r.ending ?? "The door closed", Boolean(r.slam));
      else listen();
    } catch (e) {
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
    setError(e instanceof ApiError ? e.message : "Something went wrong");
    retry.current = again;
    setPhase("error");
  };

  const setMode = (inputMode: InputMode) => {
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
      setDoorLook(doorFor(k.knockId));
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
    await finish("loss", "You walked away from the door", false);
  };

  const mode = settings.inputMode;
  const yourTurn = phase === "rep";
  const busy = phase === "closing" || phase === "result";
  const showCaptions = settings.captions || mode === "text";
  const lastRep = [...lines].reverse().find((l) => l.speaker === "rep");
  const status =
    phase === "approach" ? (homeownerName ? "Someone's coming to the door" : "Knocking") :
    phase === "homeowner" ? `${homeownerName ?? "They"} is talking` :
    phase === "rep" ? (mode === "handsfree" ? (mic.recording ? "Listening, just talk" : "Your turn") : mode === "hold" ? "Hold the button and talk" : "Your turn") :
    phase === "thinking" ? `${homeownerName ?? "They"} is thinking` :
    phase === "closing" ? "The door closes" : "";

  const sendDraft = () => {
    const t = draft;
    setDraft("");
    sendRep(t);
  };

  const micHandlers =
    mode === "hold"
      ? {
        onPressIn: () => { mic.hold(settings.saveAudio).catch(() => setNotice("Microphone unavailable")); },
        onPressOut: async () => onClip(await mic.stop()),
        accessibilityLabel: "Hold to talk",
      }
      : { onPress: async () => { if (mic.recording) onClip(await mic.stop()); }, accessibilityLabel: mic.recording ? "Send now" : "Microphone" };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <View style={{ height: 22, justifyContent: "flex-end", paddingLeft: 42 }}>
          {toast ? <Text style={styles.toast} accessibilityLiveRegion="polite">{toast}</Text> : null}
        </View>
        <LessonHeader
          onClose={busy ? undefined : walkAway}
          value={reached / 3}
          checkpoints={2}
          label={`Milestones: ${reached} of 3`}
          right={
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: settings.captions }}
              accessibilityLabel="Captions"
              onPress={() => update((s) => ({ ...s, settings: { ...s.settings, captions: !s.settings.captions } }))}
              style={[styles.cc, settings.captions && { borderColor: colors.accent, backgroundColor: colors.accentSoft }]}
              hitSlop={8}
            >
              <Text style={[styles.ccText, settings.captions && { color: colors.accent }]}>CC</Text>
            </Pressable>
          }
        />
      </View>

      <View style={styles.body}>
        <View style={{ gap: 2 }}>
          <Text style={type.title}>{homeownerName ? `No. ${doorLook.number} · ${homeownerName}` : "Knock knock"}</Text>
          <Text style={[type.small, { color: colors.muted }]} accessibilityLiveRegion="polite">{status}</Text>
        </View>

        <View style={styles.stage}>
          {showCaptions && caption ? (
            <Bubble tail="bottom" onSpeaker={yourTurn ? replay : undefined} style={styles.homeBubble}>
              <Text style={styles.caption}>{caption}</Text>
            </Bubble>
          ) : null}
          <Door look={doorLook} open={open} speaking={phase === "homeowner"} size={0.78} />
        </View>

        {lastRep ? (
          <View style={styles.youBubble}><Text style={styles.youText} numberOfLines={3}>{lastRep.text}</Text></View>
        ) : null}
        {notice ? <Text style={[type.small, { color: colors.accent, textAlign: "center" }]}>{notice}</Text> : null}
      </View>

      {phase === "result" && result ? (
        <FeedbackPanel
          tone={result.outcome === "win" ? "win" : "loss"}
          title={result.outcome === "win" ? "Booked" : "Door closed"}
          action="See your scorecard"
          onAction={continueToScore}
          loading={scoring}
        >
          <Text style={[type.bodyBold, { color: result.outcome === "win" ? colors.win : colors.loss }]}>{result.ending}</Text>
        </FeedbackPanel>
      ) : phase === "error" ? (
        <View style={styles.controls}>
          <Text style={[type.body, { color: colors.loss, textAlign: "center" }]}>{error}</Text>
          <Button label="Try again" onPress={() => { setPhase("thinking"); retry.current?.(); }} />
          {homeownerName ? <Button label="End knock and score it" variant="secondary" onPress={() => finish("loss", "Connection dropped", false)} /> : null}
        </View>
      ) : (
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.controls}>
          {mode === "text" ? (
            <View style={styles.inputRow}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder={yourTurn ? "Say something" : "Wait for your turn"}
                placeholderTextColor={colors.muted}
                editable={yourTurn}
                style={styles.input}
                returnKeyType="send"
                onSubmitEditing={sendDraft}
                accessibilityLabel="Your reply"
              />
              <Button label="Send" onPress={sendDraft} disabled={!yourTurn || !draft.trim()} style={{ paddingHorizontal: space.lg }} />
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              disabled={!yourTurn || busy}
              {...micHandlers}
              style={({ pressed }) => [styles.mic, mic.recording && styles.micLive, (!yourTurn || busy) && styles.micOff, pressed && yourTurn && { borderBottomWidth: 2, transform: [{ translateY: 3 }] }]}
            >
              <Ionicons name="mic" size={26} color={!yourTurn ? colors.muted : "#FFFFFF"} />
              <Waveform active={mic.recording} level={mic.level} color={!yourTurn ? colors.borderStrong : "#FFFFFF"} />
            </Pressable>
          )}
          <View style={styles.links}>
            {mode === "text" ? (
              <Pressable onPress={() => setMode("handsfree")} accessibilityRole="button" hitSlop={8}><Text style={styles.link}>Use my voice</Text></Pressable>
            ) : (
              <>
                <Pressable onPress={() => setMode("text")} accessibilityRole="button" hitSlop={8}><Text style={styles.link}>Can't speak now</Text></Pressable>
                <Text style={styles.dot}>·</Text>
                <Pressable onPress={() => setMode(mode === "hold" ? "handsfree" : "hold")} accessibilityRole="button" hitSlop={8}>
                  <Text style={styles.link}>{mode === "hold" ? "Go hands-free" : "Hold to talk"}</Text>
                </Pressable>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { paddingHorizontal: space.lg, paddingTop: space.xs },
  toast: { fontFamily: font.bold, fontSize: 13, color: colors.accent },
  cc: { width: 40, height: 30, borderRadius: 8, borderWidth: 2, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  ccText: { fontFamily: font.heavy, fontSize: 12, color: colors.muted },
  body: { flex: 1, paddingHorizontal: space.lg, paddingTop: space.md, gap: space.md },
  stage: { flex: 1, alignItems: "center", justifyContent: "flex-end", gap: space.lg, paddingBottom: space.sm },
  homeBubble: { alignSelf: "stretch" },
  caption: { fontFamily: font.bold, fontSize: 18, lineHeight: 25, color: colors.text },
  youBubble: { alignSelf: "flex-end", maxWidth: "85%", backgroundColor: colors.accentSoft, borderRadius: radius.lg, borderBottomRightRadius: 6, paddingHorizontal: space.lg, paddingVertical: space.md },
  youText: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: colors.text },
  controls: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.lg, gap: space.md, borderTopWidth: 2, borderTopColor: colors.border },
  mic: { alignSelf: "center", width: 200, height: 72, borderRadius: 20, backgroundColor: colors.accent, borderBottomWidth: 5, borderBottomColor: colors.accentEdge, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.md },
  micLive: { backgroundColor: colors.win, borderBottomColor: colors.winEdge },
  micOff: { backgroundColor: colors.sunken, borderBottomColor: colors.border },
  links: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: space.sm },
  link: { fontFamily: font.bold, fontSize: 14, color: colors.muted },
  dot: { color: colors.border, fontSize: 14 },
  inputRow: { flexDirection: "row", gap: space.sm, alignItems: "center" },
  input: { flex: 1, backgroundColor: colors.sunken, color: colors.text, borderRadius: radius.md, borderWidth: 2, borderColor: colors.border, paddingHorizontal: space.lg, fontSize: 16, minHeight: 52, fontFamily: font.regular },
});
