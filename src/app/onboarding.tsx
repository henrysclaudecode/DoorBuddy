import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { Door } from "../components/Door";
import { IndustryPicker, RolePicker } from "../components/ProfilePicker";
import { Button, Screen } from "../components/ui";
import { track } from "../lib/analytics";
import { backendConfigured } from "../lib/api";
import { useStore } from "../lib/store";
import { colors, space, type } from "../lib/theme";
import { ensureMicPermission } from "../lib/useMic";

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

  return (
    <Screen>
      <Text style={type.label}>Step {step + 1} of 4</Text>
      {step === 0 && (
        <>
          <Text style={type.title}>What do you knock for?</Text>
          <Text style={type.small}>Homeowners, objections and what counts as a win all follow your industry. You can change it any time.</Text>
          {!backendConfigured && (
            <Text style={[type.small, { color: colors.loss }]}>Backend not configured: copy .env.example to .env and restart Expo.</Text>
          )}
          <IndustryPicker value={profile} onPicked={setIndustry} />
          <Button label="Next" onPress={() => setStep(1)} disabled={!profile?.industry} />
        </>
      )}
      {step === 1 && (
        <>
          <Text style={type.title}>Who are you at the door?</Text>
          <RolePicker
            value={profile?.role}
            onPicked={(role) => update((s) => ({ ...s, profile: { ...s.profile!, role } }))}
          />
          <Button label="Next" onPress={() => setStep(2)} />
          <Button label="Back" variant="ghost" onPress={() => setStep(0)} />
        </>
      )}
      {step === 2 && (
        <>
          <Text style={type.title}>You talk, they answer</Text>
          <Text style={type.body}>Practice is by voice, like a real doorstep. Your microphone is only on while it's your turn to talk. Nothing is ever recorded at real doors.</Text>
          {micDenied ? (
            <>
              <Text style={[type.small, { color: colors.loss }]}>No microphone access. You can type instead, and turn the mic on later in iOS Settings.</Text>
              <Button label="Continue with typing" onPress={() => setStep(3)} />
            </>
          ) : (
            <Button label="Allow microphone" onPress={askMic} />
          )}
          <Button label="Back" variant="ghost" onPress={() => setStep(1)} />
        </>
      )}
      {step === 3 && (
        <View style={{ gap: space.xl, alignItems: "stretch" }}>
          <Text style={type.title}>Your first door</Text>
          <Text style={type.body}>A new homeowner opens up. Get past the brush-off, find what's really bothering them, and ask for a specific time. No account needed.</Text>
          <Door open={false} size={0.8} />
          <Button label="Knock" onPress={firstKnock} />
        </View>
      )}
    </Screen>
  );
}
