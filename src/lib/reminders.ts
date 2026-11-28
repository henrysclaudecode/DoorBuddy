import * as Notifications from "expo-notifications";

// Opt-in, at most one a day, no streak guilt. Local notifications work in Expo Go.
const ID = "fitd-daily-reminder";

export async function setDailyReminder(enabled: boolean, hour: number): Promise<boolean> {
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => {});
  if (!enabled) return true;
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title: "A door's waiting", body: "One practice knock keeps you sharp for the real ones." },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0 },
  });
  return true;
}
