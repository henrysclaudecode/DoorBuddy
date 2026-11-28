import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import type { DifficultyPick, DrillResult, Role, Scorecard } from "./types";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const backendConfigured = Boolean(url && anonKey);

export const supabase = createClient(url || "http://localhost:54321", anonKey || "missing", {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

export class ApiError extends Error {
  constructor(message: string, public status = 0) {
    super(message);
  }
}

/** MVP: every device gets an anonymous Supabase user. Real sign-in arrives with the dev build. */
async function accessToken(): Promise<string> {
  if (!backendConfigured) {
    throw new ApiError("Backend not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env.");
  }
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.access_token;
  const { data: signedIn, error } = await supabase.auth.signInAnonymously();
  if (error || !signedIn.session) throw new ApiError(error?.message ?? "Couldn't start a session");
  return signedIn.session.access_token;
}

export async function userId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

async function call<T>(name: string, body: BodyInit, json = true, timeoutMs = 30_000): Promise<T> {
  const token = await accessToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${url}/functions/v1/${name}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: anonKey,
        ...(json ? { "Content-Type": "application/json" } : {}),
      },
      body,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError((data as { error?: string }).error ?? `Request failed (${res.status})`, res.status);
    return data as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError("Connection problem. Check your signal and try again.");
  } finally {
    clearTimeout(timer);
  }
}

export interface KnockStart {
  knockId: string;
  startedAt: string;
  opening: string;
  voice: { id: number; gender: "female" | "male"; accent: string };
  ambience: "none" | "dog" | "tv";
  homeownerName: string;
  homeowner?: { name: string; age: number; gender: "female" | "male"; mood: "friendly" | "rushed" | "suspicious" | "hostile" };
}

export interface TurnReply {
  reply: string | null;
  ended: boolean;
  outcome: "win" | "loss" | null;
  ending: string | null;
  slam?: boolean;
  concernRevealed?: boolean;
}

export const api = {
  startKnock: (p: { industry: string; industryOther?: string; role: Role; difficulty: DifficultyPick; firstKnock: boolean }) =>
    call<KnockStart>("knock-start", JSON.stringify(p)),
  turn: (p: { knockId: string; text: string; durationMs?: number }) =>
    call<TurnReply>("knock-turn", JSON.stringify(p)),
  score: (knockId: string) => call<Scorecard>("knock-score", JSON.stringify({ knockId }), true, 60_000),
  validateIndustry: (text: string) =>
    call<{ ok: boolean; label: string; reason: string }>("validate-industry", JSON.stringify({ text })),
  rateDrill: (p: { industry: string; role: Role; objection: string; answer: string }) =>
    call<Omit<DrillResult, "objection" | "answer">>("drill-rate", JSON.stringify(p)),
  deleteAccount: () => call<{ deleted: boolean }>("delete-account", "{}"),

  async transcribe(uri: string): Promise<string> {
    const form = new FormData();
    const name = uri.split("/").pop() || "speech.m4a";
    // React Native's FormData accepts { uri, name, type } file parts.
    form.append("audio", { uri, name, type: name.endsWith(".webm") ? "audio/webm" : "audio/m4a" } as unknown as Blob);
    const { text } = await call<{ text: string }>("transcribe", form, false);
    return text;
  },
};
