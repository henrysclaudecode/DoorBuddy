import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Door } from "../components/Door";
import { Button, FeedbackPanel } from "../components/ui";
import type { HomeownerLook } from "../components/Homeowner";
import { Waveform } from "../components/Waveform";
import { track } from "../lib/analytics";
import { api, ApiError, type KnockStart } from "../lib/api";
import { lookOf, nextDoor } from "../lib/doors";
import { play, startAmbience, stopAmbience } from "../lib/sounds";
import { useStore } from "../lib/store";
import { colors, font, radius, space, type } from "../lib/theme";
import type { DifficultyPick, InputMode, KnockRecord } from "../lib/types";
import { playbackMode, useMic, type Clip } from "../lib/useMic";
import { deviceVoice } from "../lib/voice";

type Phase = "approach" | "homeowner" | "rep" | "thinking" | "closing" | "result" | "error";
type Line = KnockRecord["localTranscript"][number];

// Live milestones on the lesson bar. Patience itself stays hidden until the scorecard.
const MILESTONES = ["Past the brush-off", "Found the real concern", "Booked"] as const;
const MOOD_LINE = { friendly: "Seems friendly", rushed: "Looks rushed", suspicious: "Looks suspicious", hostile: "Looks annoyed" };

export default function Knock() {
  const params = useLocalSearchParams<{ difficulty?: DifficultyPick; first?: string; paint?: string; number?: string }>();
  const { state, update } = useStore();
  const { settings, profile } = state;
  const mic = useMic();

  const [phase, setPhase] = useState<Phase>("approach");
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [homeownerName, setHomeownerName] = useState<string | null>(null);
  // The door picked on home (a new color every knock); fall back to picking one here.
  const [doorRef] = useState(() =>
    params.paint != null && params.number != null
      ? { paint: Number(params.paint), number: Number(params.number) }
      : nextDoor(state.knocks[0]?.door ?? null, `knock-${state.knocks.length}`),
  );
  const doorLook = lookOf(doorRef);
  const [person, setPerson] = useState<HomeownerLook | null>(null);
  const logRef = useRef<ScrollViewInstance | null>(null);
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
    addLine({ speaker: "homeowner", text });
    await playbackMode();
    await deviceVoice.speak(text, knock.current.voice);
  };

  /** Scores in the background while the result panel shows; resolves to the record id. */
  const startScoring = (): Promise<string> => {
    const k = knock.current!;
    return (async () => {
      let record: KnockRecord;
      try {
        const sc = await api.score(k.knockId);
        record = { id: k.knockId, startedAt: k.startedAt, outcome: sc.outcome, total: sc.total, ending: sc.ending, scorecard: sc, door: doorRef, homeownerName: k.homeownerName, localTranscript: linesRef.current };
        track("knock_completed", { outcome: sc.outcome, score: sc.total, difficulty: sc.difficulty, industry: profile?.industry });
      } catch {
        // Dropped connection: keep the transcript; scoring can be retried from the scorecard.
        record = { id: k.knockId, startedAt: k.startedAt, outcome: "loss", total: null, ending: "Connection dropped", scorecard: null, door: doorRef, homeownerName: k.homeownerName, localTranscript: linesRef.current };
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
      if (k.homeowner) setPerson({ age: k.homeowner.age, gender: k.homeowner.gender, mood: k.homeowner.mood });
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
  const name = homeownerName ?? "They";
  const status =
    phase === "approach" ? (homeownerName ? "Someone's coming to the door" : "Knocking") :
    phase === "homeowner" ? `${name} is talking` :
    phase === "rep" ? (mode === "handsfree" ? (mic.recording ? "Listening, just talk" : "Your turn") : mode === "hold" ? "Hold the button and talk" : "Your turn to type") :
    phase === "thinking" ? `${name} is thinking` :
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
        <Pressable accessibilityRole="button" accessibilityLabel="Walk away (counts as rejected)" onPress={walkAway} disabled={busy} hitSlop={12} style={{ opacity: busy ? 0.3 : 1 }}>
          <Ionicons name="close" size={28} color={colors.muted} />
        </Pressable>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={type.h2} numberOfLines={1}>{homeownerName ? `${homeownerName}'s door` : "Knock knock"}</Text>
          <Text style={[type.small, { color: colors.muted }]} accessibilityLiveRegion="polite">{status}</Text>
        </View>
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
      </View>

      {/* Labeled milestone path: what you've achieved at this door so far. */}
      <View style={styles.steps} accessibilityLabel={`Milestones reached: ${reached} of 3`}>
        {MILESTONES.map((m, i) => {
          const done = reached > i;
          const fresh = toast === m;
          return (
            <View key={m} style={[styles.step, done && styles.stepDone, fresh && styles.stepFresh]}>
              <Ionicons name={done ? "checkmark-circle" : "ellipse-outline"} size={16} color={done ? (i === 2 ? colors.win : colors.accent) : colors.borderStrong} />
              <Text style={[styles.stepText, done && { color: i === 2 ? colors.win : colors.accent }]} numberOfLines={2}>{m}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.doorRow}>
        <Door look={doorLook} open={open} speaking={phase === "homeowner"} size={0.56} person={person ?? undefined} />
        {person ? (
          <View style={styles.who}>
            <Text style={type.bodyBold}>{homeownerName}</Text>
            <Text style={[type.small, { color: colors.muted }]}>{MOOD_LINE[person.mood]}</Text>
          </View>
        ) : null}
      </View>

      {/* Live transcript fills the space between the door and the controls. */}
      <ScrollView ref={logRef} style={styles.log} contentContainerStyle={styles.logContent} onContentSizeChange={() => logRef.current?.scrollToEnd({ animated: true })}>
        {lines.map((l, i) =>
          l.speaker === "homeowner" ? (
            <View key={i} style={styles.homeBubble}>
              {showCaptions ? <Text style={styles.homeText}>{l.text}</Text> : (
                <Pressable accessibilityRole="button" accessibilityLabel={`Hear ${name} again`} onPress={() => knock.current && deviceVoice.speak(l.text, knock.current.voice)} style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
                  <Ionicons name="volume-high" size={18} color={colors.accent} /><Text style={[styles.homeText, { color: colors.muted }]}>{name} said something</Text>
                </Pressable>
              )}
            </View>
          ) : (
            <View key={i} style={styles.repBubble}><Text style={styles.repText}>{l.text}</Text></View>
          ),
        )}
        {phase === "thinking" ? <View style={styles.homeBubble}><Text style={[styles.homeText, { color: colors.muted }]}>…</Text></View> : null}
        {notice ? <Text style={[type.small, { color: colors.accent, textAlign: "center" }]}>{notice}</Text> : null}
      </ScrollView>

      {phase === "result" && result ? (
        <FeedbackPanel
          tone={result.outcome === "win" ? "win" : "loss"}
          title={result.outcome === "win" ? "Booked" : "Rejected"}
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
                <Pressable onPress={() => setMode(mode === "hold" ? "handsfree" : "hold")} accessibilityRole="button" hitSlop={8}>
                  <Text style={styles.link}>{mode === "hold" ? "Go hands-free" : "Hold to talk"}</Text>
                </Pressable>
                <Text style={styles.dot}>·</Text>
                <Pressable onPress={() => setMode("text")} accessibilityRole="button" hitSlop={8}><Text style={styles.link}>Type instead</Text></Pressable>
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
  top: { flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.lg, paddingTop: space.sm },
  cc: { width: 40, height: 30, borderRadius: 8, borderWidth: 2, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  ccText: { fontFamily: font.heavy, fontSize: 12, color: colors.muted },
  steps: { flexDirection: "row", gap: space.xs, paddingHorizontal: space.lg, paddingTop: space.md },
  step: { flex: 1, flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 6, paddingHorizontal: 6, borderRadius: radius.sm, borderWidth: 2, borderColor: colors.border },
  stepDone: { borderColor: colors.accentSoft, backgroundColor: colors.accentSoft },
  stepFresh: { borderColor: colors.accent },
  stepText: { flex: 1, fontFamily: font.bold, fontSize: 11, lineHeight: 14, color: colors.muted },
  doorRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: space.lg, paddingTop: space.md },
  who: { paddingBottom: space.xl, gap: 2, maxWidth: 140 },
  log: { flex: 1, marginTop: space.sm },
  logContent: { paddingHorizontal: space.lg, paddingVertical: space.sm, gap: space.sm, flexGrow: 1, justifyContent: "flex-end" },
  homeBubble: { alignSelf: "flex-start", maxWidth: "85%", backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border, borderRadius: radius.lg, borderBottomLeftRadius: 6, paddingHorizontal: space.md, paddingVertical: 10 },
  homeText: { fontFamily: font.bold, fontSize: 16, lineHeight: 22, color: colors.text },
  repBubble: { alignSelf: "flex-end", maxWidth: "85%", backgroundColor: colors.accentSoft, borderRadius: radius.lg, borderBottomRightRadius: 6, paddingHorizontal: space.md, paddingVertical: 10 },
  repText: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: colors.text },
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
