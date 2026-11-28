import { router } from "expo-router";
import { useState } from "react";
import { Alert, Text } from "react-native";
import { IndustryPicker, RolePicker } from "../../components/ProfilePicker";
import { Button, Card, ErrorText, Screen, Segmented, Stepper, ToggleRow } from "../../components/ui";
import { api, backendConfigured, supabase } from "../../lib/api";
import { setDailyReminder } from "../../lib/reminders";
import { useStore } from "../../lib/store";
import { type } from "../../lib/theme";
import type { InputMode, Settings as S } from "../../lib/types";

const MODES: { key: InputMode; label: string }[] = [
  { key: "handsfree", label: "Hands-free" },
  { key: "hold", label: "Hold to talk" },
  { key: "text", label: "Type" },
];

const hourLabel = (h: number) => `${((h + 11) % 12) + 1}${h < 12 ? "am" : "pm"}`;

export default function Settings() {
  const { state, update, reset } = useStore();
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const set = (patch: Partial<S>) => update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));

  const toggleReminders = async (on: boolean) => {
    const ok = await setDailyReminder(on, state.settings.reminderHour).catch(() => false);
    if (on && !ok) setError("Notifications are off for this app in iOS Settings.");
    else set({ reminders: on });
  };

  const changeHour = async (h: number) => {
    set({ reminderHour: h });
    if (state.settings.reminders) await setDailyReminder(true, h).catch(() => {});
  };

  const confirmDelete = () =>
    Alert.alert("Delete everything?", "This erases your knocks, scores, goals and settings from this phone and our server. It can't be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: deleteAll },
    ]);

  const deleteAll = async () => {
    setDeleting(true);
    setError(null);
    try {
      if (backendConfigured) {
        await api.deleteAccount();
        await supabase.auth.signOut().catch(() => {});
      }
      await setDailyReminder(false, 0).catch(() => {});
      await reset();
      router.replace("/onboarding");
    } catch (e) {
      setError(`Couldn't delete server data: ${(e as Error).message}`);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Screen>
      <Text style={type.title}>Settings</Text>

      <Card>
        <Text style={type.label}>Industry</Text>
        <IndustryPicker
          value={state.profile}
          onPicked={(industry, industryLabel) => update((s) => ({ ...s, profile: { ...s.profile!, industry, industryLabel } }))}
        />
        <Text style={type.label}>Role</Text>
        <RolePicker value={state.profile?.role} onPicked={(role) => update((s) => ({ ...s, profile: { ...s.profile!, role } }))} />
      </Card>

      <Card>
        <Text style={type.label}>How you talk</Text>
        <Segmented options={MODES} value={state.settings.inputMode} onChange={(inputMode) => set({ inputMode })} />
        <Text style={type.small}>Hands-free waits for you to pause. Hold to talk works best in noisy places. Typing still gets a spoken reply, with captions.</Text>
        <ToggleRow label="Sounds" hint="Knocks, footsteps, dogs, TVs and doors" value={state.settings.sounds} onChange={(sounds) => set({ sounds })} />
        <ToggleRow label="Captions" value={state.settings.captions} onChange={(captions) => set({ captions })} />
        <ToggleRow label="Save audio" hint="Keep your side of each knock on this phone so you can replay it. Off by default." value={state.settings.saveAudio} onChange={(saveAudio) => set({ saveAudio })} />
      </Card>

      <Card>
        <Text style={type.label}>Weekly goals</Text>
        <Stepper label="Knocks per week" value={state.goals.sessions} min={1} max={50} onChange={(sessions) => update((s) => ({ ...s, goals: { ...s.goals, sessions } }))} />
        <Stepper label="Approval rate" value={state.goals.approval} min={5} max={100} step={5} format={(v) => `${v}%`} onChange={(approval) => update((s) => ({ ...s, goals: { ...s.goals, approval } }))} />
        <ToggleRow label="Daily reminder" hint="At most one a day. No streaks." value={state.settings.reminders} onChange={toggleReminders} />
        {state.settings.reminders ? (
          <Stepper label="Remind me at" value={state.settings.reminderHour} min={6} max={22} format={hourLabel} onChange={changeHour} />
        ) : null}
      </Card>

      <Card>
        <Text style={type.label}>Privacy</Text>
        <Text style={type.small}>We store text transcripts and scores, never real doorsteps. Audio stays on this phone, and only if you turn on Save audio.</Text>
        <ErrorText message={error} />
        <Button label="Delete all my data" variant="secondary" onPress={confirmDelete} loading={deleting} />
      </Card>
    </Screen>
  );
}
