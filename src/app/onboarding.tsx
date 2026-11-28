import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Door } from "../components/Door";
import { IndustryPicker, RolePicker } from "../components/ProfilePicker";
import { Button, Label, Screen, TopProgress } from "../components/ui";
import { track } from "../lib/analytics";
import { backendConfigured } from "../lib/api";
import { useStore } from "../lib/store";
import { colors, space, type } from "../lib/theme";
import { ensureMicPermission } from "../lib/useMic";

const STEPS = 4;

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
    router.push({ pathname: "/knock", params: { difficulty: "random", first: "1" } });
  };

  const footer =
    step === 0 ? <Button label="Continue" onPress={() => setStep(1)} disabled={!profile?.industry} /> :
    step === 1 ? <Button label="Continue" onPress={() => setStep(2)} /> :
    step === 2 ? (micDenied
      ? <Button label="Continue by typing" onPress={() => setStep(3)} />
      : <><Button label="Allow microphone" icon="mic" onPress={askMic} /><Button label="Not now, I'll type" variant="ghost" onPress={() => { setMicDenied(true); setStep(3); }} /></>) :
    <Button label="Knock" variant="accent" onPress={firstKnock} />;

  return (
    <Screen footer={footer}>
      <TopProgress step={step} total={STEPS} onBack={step > 0 ? () => setStep(step - 1) : undefined} />

      {step === 0 && (
        <>
          <View style={styles.head}>
            <Text style={type.title}>What do you knock for?</Text>
            <Text style={type.small}>Homeowners, objections and what counts as a win all follow your industry. Change it any time.</Text>
          </View>
          {!backendConfigured && <Text style={[type.small, { color: colors.loss }]}>Backend not configured: copy .env.example to .env and restart Expo.</Text>}
          <IndustryPicker value={profile} onPicked={setIndustry} />
        </>
      )}

      {step === 1 && (
        <>
          <View style={styles.head}>
            <Text style={type.title}>Who are you at the door?</Text>
            <Text style={type.small}>It changes what homeowners push on.</Text>
          </View>
          <RolePicker value={profile?.role} onPicked={(role) => update((s) => ({ ...s, profile: { ...s.profile!, role } }))} />
        </>
      )}

      {step === 2 && (
        <View style={styles.center}>
          <View style={styles.micOrb}><Ionicons name="mic" size={44} color={colors.accent} /></View>
          <Text style={[type.title, { textAlign: "center" }]}>You talk.{"\n"}They answer.</Text>
          <Text style={[type.body, { textAlign: "center", color: colors.muted }]}>
            Practice happens out loud, like a real doorstep. The mic is only on during your turn, and nothing is ever recorded at real doors.
          </Text>
          {micDenied ? <Text style={[type.small, { color: colors.loss, textAlign: "center" }]}>No mic access. You can type instead and turn the mic on later in iOS Settings.</Text> : null}
        </View>
      )}

      {step === 3 && (
        <View style={styles.center}>
          <Door open={false} size={0.8} />
          <Label color={colors.accent}>Your first door</Label>
          <Text style={[type.title, { textAlign: "center" }]}>Someone's home.</Text>
          <Text style={[type.body, { textAlign: "center", color: colors.muted }]}>
            Get past the brush-off, find what's really bothering them, then ask for a specific time. No account needed.
          </Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.sm, marginTop: space.sm },
  center: { alignItems: "center", gap: space.lg, paddingTop: space.xxl },
  micOrb: { width: 120, height: 120, borderRadius: 60, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(242,163,58,0.35)" },
});
