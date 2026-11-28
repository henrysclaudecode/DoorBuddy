import { router } from "expo-router";
import { useState } from "react";
import { Alert, Text } from "react-native";
import { IndustryPicker, INDUSTRY_ICONS, RolePicker } from "../../components/ProfilePicker";
import { ErrorText, ListGroup, ListRow, OptionRow, Screen, Sheet, StepperControl, Toggle } from "../../components/ui";
import { api, backendConfigured, supabase } from "../../lib/api";
import { setDailyReminder } from "../../lib/reminders";
import { useStore } from "../../lib/store";
import { type } from "../../lib/theme";
import type { InputMode, Settings as S } from "../../lib/types";

const MODES: { key: InputMode; label: string; description: string }[] = [
  { key: "handsfree", label: "Hands-free", description: "Just talk. We send when you pause." },
  { key: "hold", label: "Hold to talk", description: "Best in noisy places." },
  { key: "text", label: "Type", description: "Homeowners still answer by voice, with captions." },
];

const hourLabel = (h: number) => `${((h + 11) % 12) + 1}${h < 12 ? "am" : "pm"}`;

export default function Settings() {
  const { state, update, reset } = useStore();
  const [sheet, setSheet] = useState<"industry" | "role" | "mode" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const set = (patch: Partial<S>) => update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  const p = state.profile;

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
      <Text style={type.hero}>Settings</Text>

      <ListGroup title="Practice">
        <ListRow icon={INDUSTRY_ICONS[p?.industry ?? "other"] ?? "briefcase-outline"} label="Industry" value={p?.industryLabel} onPress={() => setSheet("industry")} />
        <ListRow icon="person-outline" label="Role" value={p?.role === "owner" ? "Owner" : "Company rep"} onPress={() => setSheet("role")} last />
      </ListGroup>

      <ListGroup title="At the door">
        <ListRow icon="mic-outline" label="How you talk" value={MODES.find((m) => m.key === state.settings.inputMode)?.label} onPress={() => setSheet("mode")} />
        <ListRow icon="volume-high-outline" label="Sounds" hint="Knocks, footsteps, dogs, doors" right={<Toggle label="Sounds" value={state.settings.sounds} onChange={(sounds) => set({ sounds })} />} />
        <ListRow icon="text-outline" label="Captions" right={<Toggle label="Captions" value={state.settings.captions} onChange={(captions) => set({ captions })} />} />
        <ListRow icon="save-outline" label="Save audio" hint="Replay your side of each knock. Stays on this phone." right={<Toggle label="Save audio" value={state.settings.saveAudio} onChange={(saveAudio) => set({ saveAudio })} />} last />
      </ListGroup>

      <ListGroup title="Weekly goals" footer="Booking rate is booked doors ÷ knocks this week. Practice homeowners are tough, so 20% is a good start. Reminders: at most one a day, no streaks.">
        <ListRow icon="flag-outline" label="Knocks" right={<StepperControl label="knocks per week" value={state.goals.sessions} min={1} max={50} onChange={(sessions) => update((s) => ({ ...s, goals: { ...s.goals, sessions } }))} />} />
        <ListRow icon="trending-up-outline" label="Booking rate" right={<StepperControl label="booking rate goal" value={state.goals.approval} min={5} max={100} step={5} format={(v) => `${v}%`} onChange={(approval) => update((s) => ({ ...s, goals: { ...s.goals, approval } }))} />} />
        <ListRow icon="notifications-outline" label="Daily reminder" right={<Toggle label="Daily reminder" value={state.settings.reminders} onChange={toggleReminders} />} last={!state.settings.reminders} />
        {state.settings.reminders ? (
          <ListRow icon="time-outline" label="Remind me at" right={<StepperControl label="reminder time" value={state.settings.reminderHour} min={6} max={22} format={hourLabel} onChange={changeHour} />} last />
        ) : null}
      </ListGroup>

      <ListGroup title="Privacy" footer="We keep text transcripts and scores, never real doorsteps.">
        <ListRow icon="trash-outline" label={deleting ? "Deleting…" : "Delete all my data"} destructive onPress={deleting ? undefined : confirmDelete} last />
      </ListGroup>
      <ErrorText message={error} />

      <Sheet visible={sheet === "industry"} onClose={() => setSheet(null)} title="Industry">
        <IndustryPicker value={p} onPicked={(industry, industryLabel) => { update((s) => ({ ...s, profile: { ...s.profile!, industry, industryLabel } })); if (industry !== "other") setSheet(null); }} />
      </Sheet>
      <Sheet visible={sheet === "role"} onClose={() => setSheet(null)} title="Role">
        <RolePicker value={p?.role} onPicked={(role) => { update((s) => ({ ...s, profile: { ...s.profile!, role } })); setSheet(null); }} />
      </Sheet>
      <Sheet visible={sheet === "mode"} onClose={() => setSheet(null)} title="How you talk">
        {MODES.map((m) => (
          <OptionRow key={m.key} title={m.label} description={m.description} selected={m.key === state.settings.inputMode} onPress={() => { set({ inputMode: m.key }); setSheet(null); }} />
        ))}
      </Sheet>
    </Screen>
  );
}
