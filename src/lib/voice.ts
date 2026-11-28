import * as Speech from "expo-speech";
import type { KnockStart } from "./api";

// Homeowner voice behind one adapter. The MVP speaks with on-device voices so
// it runs free in Expo Go; a hosted adapter (see supabase/functions/tts) can
// replace `deviceVoice` later without touching the knock screen.
export interface VoiceAdapter {
  speak(text: string, voice: KnockStart["voice"]): Promise<void>;
  stop(): void;
}

const FEMALE = ["Samantha", "Ava", "Allison", "Susan", "Zoe", "Nicky", "Victoria", "Karen", "Moira", "Tessa"];
const MALE = ["Aaron", "Evan", "Nathan", "Tom", "Alex", "Fred", "Daniel", "Arthur", "Rishi", "Oliver"];

let voices: Speech.Voice[] | null = null;
async function loadVoices(): Promise<Speech.Voice[]> {
  if (voices) return voices;
  try {
    // Some platforms wait for a "voices loaded" event that may never come.
    const timeout = new Promise<Speech.Voice[]>((resolve) => setTimeout(() => resolve([]), 1500));
    const list = await Promise.race([Speech.getAvailableVoicesAsync(), timeout]);
    voices = list.filter((v) => v.language?.startsWith("en"));
  } catch {
    voices = [];
  }
  return voices;
}

function pickVoice(all: Speech.Voice[], v: KnockStart["voice"]): string | undefined {
  const names = v.gender === "female" ? FEMALE : MALE;
  const us = all.filter((x) => x.language === "en-US");
  const matches = (list: Speech.Voice[]) => list.filter((x) => names.some((n) => x.name?.includes(n)));
  const pool = matches(us).length ? matches(us) : matches(all).length ? matches(all) : us;
  if (!pool.length) return undefined;
  // Prefer enhanced voices when installed.
  pool.sort((a, b) => (b.quality === Speech.VoiceQuality.Enhanced ? 1 : 0) - (a.quality === Speech.VoiceQuality.Enhanced ? 1 : 0));
  return pool[v.id % pool.length]?.identifier;
}

// Small per-voice pitch/rate shifts so 8 homeowners sound distinct even with few installed voices.
const PITCH = [1.05, 0.9, 1.12, 0.85, 1.0, 0.95, 1.08, 0.92];
const RATE = [0.95, 1.0, 1.08, 0.94, 1.02, 1.06, 0.98, 1.0];

export const deviceVoice: VoiceAdapter = {
  async speak(text, voice) {
    const all = await loadVoices();
    const id = pickVoice(all, voice);
    await new Promise<void>((resolve) => {
      // Safety net: if the OS never reports the end (interruption, no voices),
      // don't leave the knock stuck on the homeowner's turn.
      const words = text.split(/\s+/).length;
      const fallback = setTimeout(resolve, 2500 + (words / 2.6) * 1000);
      const done = () => {
        clearTimeout(fallback);
        resolve();
      };
      Speech.speak(text, {
        language: "en-US",
        voice: id,
        pitch: PITCH[voice.id % 8],
        rate: RATE[voice.id % 8],
        onDone: done,
        onStopped: done,
        onError: done,
      });
    });
  },
  stop() {
    Speech.stop();
  },
};
