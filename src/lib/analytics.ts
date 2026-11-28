import AsyncStorage from "@react-native-async-storage/async-storage";
import { userId } from "./api";

// The 6 beta numbers: onboarding completed, first knock, knocks per week,
// win rate, week-4 return (app_opened), paywall views (once added).
// Uses PostHog's capture HTTP API so it runs in Expo Go with no native module.
const KEY = process.env.EXPO_PUBLIC_POSTHOG_KEY;
const HOST = process.env.EXPO_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";

type Event = "onboarding_completed" | "first_knock" | "knock_completed" | "drill_completed" | "app_opened" | "paywall_viewed";

async function distinctId(): Promise<string> {
  const uid = await userId();
  if (uid) return uid;
  let local = await AsyncStorage.getItem("fitd/anon-id");
  if (!local) {
    local = `anon-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    await AsyncStorage.setItem("fitd/anon-id", local);
  }
  return local;
}

export function track(event: Event, properties: Record<string, unknown> = {}): void {
  if (!KEY) return;
  distinctId()
    .then((id) =>
      fetch(`${HOST}/i/v0/e/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ api_key: KEY, event, distinct_id: id, properties, timestamp: new Date().toISOString() }),
      })
    )
    .catch(() => {});
}
