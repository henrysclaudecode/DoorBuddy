import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Coach } from "../components/Coach";
import { Door } from "../components/Door";
import { IndustryPicker, RolePicker } from "../components/ProfilePicker";
import { Bubble, Button, LessonHeader, Screen } from "../components/ui";
import { track } from "../lib/analytics";
import { backendConfigured } from "../lib/api";
import { lookOf, nextDoor } from "../lib/doors";
import { useStore } from "../lib/store";
import { colors, space, type } from "../lib/theme";
import { ensureMicPermission } from "../lib/useMic";

const STEPS = 4;
// The first door shown here is the one you knock on.
const FIRST_DOOR = nextDoor(null, "first-door");

/** Coach Rae asks; the answer options sit below (Duolingo onboarding). */
function CoachSays({ children, mood }: { children: string; mood?: "smile" | "cheer" }) {
  return (
    <View style={styles.coachRow}>
      <Coach size={88} mood={mood} />
      <Bubble style={{ flex: 1 }}><Text style={type.bodyBold}>{children}</Text></Bubble>
    </View>
  );
}

export default function Onboarding() {
  const { state, update } = useStore();
  const [step, setStep] = useState(0);
  const [micDenied, setMicDenied] = useState(false);
  const profile = state.profile;

  const setIndustry = (industry: string, industryLabel: string) =>
    update((s) => ({ ...s, profile: { role: s.profile?.role ?? "company", ...s.profile, industry, industryLabel } }));

  const askMic = async () => {
    const ok = await ensureMicPermission().catch(() => false);
    if (ok) setStep(3);
    else setMicDenied(true);
  };

  const firstKnock = () => {
    update((s) => ({ ...s, onboarded: true, settings: micDenied ? { ...s.settings, inputMode: "text" } : s.settings }));
    track("onboarding_completed", { industry: profile?.industry, role: profile?.role });
    router.replace("/(tabs)");
    router.push({ pathname: "/knock", params: { difficulty: "random", first: "1", paint: String(FIRST_DOOR.paint), number: String(FIRST_DOOR.number) } });
  };

  const footer =
    step === 0 ? <Button label="Continue" onPress={() => setStep(1)} disabled={!profile?.industry} /> :
    step === 1 ? <Button label="Continue" onPress={() => setStep(2)} /> :
    step === 2 ? (micDenied
      ? <Button label="Continue by typing" onPress={() => setStep(3)} />
      : <Button label="Allow microphone" icon="mic" onPress={askMic} />) :
    <Button label="Knock on the door" onPress={firstKnock} />;

  return (
    <Screen
      header={<LessonHeader closeIcon="arrow-back" onClose={step > 0 ? () => setStep(step - 1) : undefined} value={(step + 1) / STEPS} label={`Step ${step + 1} of ${STEPS}`} />}
      footer={footer}
    >
      {step === 0 && (
        <>
          <CoachSays>Hey, I'm Rae, your field coach. What do you knock for?</CoachSays>
          {!backendConfigured && <Text style={[type.small, { color: colors.loss }]}>Backend not configured: copy .env.example to .env and restart Expo</Text>}
          <IndustryPicker value={profile} onPicked={setIndustry} />
        </>
      )}

      {step === 1 && (
        <>
          <CoachSays>Who are you at the door? It changes what homeowners push on.</CoachSays>
          <RolePicker value={profile?.role} onPicked={(role) => update((s) => ({ ...s, profile: { ...s.profile!, role } }))} />
        </>
      )}

      {step === 2 && (
        <>
          <CoachSays>We practice out loud, like a real doorstep. Your mic is only on during your turn.</CoachSays>
          <View style={styles.note}>
            <Text style={type.bodyBold}>Nothing is ever recorded at real doors</Text>
            <Text style={type.small}>You talk to practice homeowners only. Your words are turned into text so they can answer, and your audio isn't saved unless you turn that on.</Text>
          </View>
          {micDenied ? <Text style={[type.small, { color: colors.loss }]}>No mic access. You can still practice by typing, and turn the mic on later in iOS Settings</Text> : null}
        </>
      )}

      {step === 3 && (
        <>
          <CoachSays mood="cheer">Someone's home. Get past the brush-off, find what's really bugging them, then ask for a time.</CoachSays>
          <View style={{ alignItems: "center", paddingTop: space.lg }}>
            <Door look={lookOf(FIRST_DOOR)} size={0.85} />
          </View>
          <Text style={[type.small, { textAlign: "center" }]}>Your first door always leans easy. No account needed.</Text>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  coachRow: { flexDirection: "row", alignItems: "center", gap: space.lg, paddingTop: space.sm },
  note: { gap: space.xs, padding: space.lg, borderRadius: 18, backgroundColor: colors.sunken },
});
