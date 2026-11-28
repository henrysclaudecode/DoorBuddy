import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { DrillResult, Goals, KnockRecord, Profile, Settings } from "./types";

const KEY = "fitd/state/v1";

export interface AppState {
  profile: Profile | null;
  onboarded: boolean; // finished onboarding incl. permissions
  settings: Settings;
  goals: Goals;
  knocks: KnockRecord[]; // newest first
  drills: { date: string; results: DrillResult[] };
}

export const DEFAULT_STATE: AppState = {
  profile: null,
  onboarded: false,
  settings: { sounds: true, captions: true, saveAudio: false, inputMode: "handsfree", reminders: false, reminderHour: 18 },
  goals: { sessions: 3, approval: 20 },
  knocks: [],
  drills: { date: "", results: [] },
};

interface Store {
  ready: boolean;
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
  reset: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as Partial<AppState>;
        setState({
          ...DEFAULT_STATE,
          ...saved,
          settings: { ...DEFAULT_STATE.settings, ...saved.settings },
          goals: { ...DEFAULT_STATE.goals, ...saved.goals },
        });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const update = useCallback((fn: (s: AppState) => AppState) => setState(fn), []);
  const reset = useCallback(async () => {
    await AsyncStorage.removeItem(KEY);
    setState(DEFAULT_STATE);
  }, []);

  const value = useMemo(() => ({ ready, state, update, reset }), [ready, state, update, reset]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}
