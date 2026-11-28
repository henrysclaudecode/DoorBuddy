import { type AudioPlayer, createAudioPlayer } from "expo-audio";

const FILES = {
  knock: require("../../assets/sounds/knock.wav"),
  doorbell: require("../../assets/sounds/doorbell.wav"),
  footsteps: require("../../assets/sounds/footsteps.wav"),
  doorOpen: require("../../assets/sounds/door_open.wav"),
  doorClose: require("../../assets/sounds/door_close.wav"),
  doorSlam: require("../../assets/sounds/door_slam.wav"),
  dog: require("../../assets/sounds/dog.wav"),
  tv: require("../../assets/sounds/tv.wav"),
};
const DURATION_MS: Record<SoundName, number> = {
  knock: 1400, doorbell: 2200, footsteps: 2400, doorOpen: 900, doorClose: 600, doorSlam: 600, dog: 4000, tv: 5000,
};
export type SoundName = keyof typeof FILES;

const players: Partial<Record<SoundName, AudioPlayer>> = {};
function player(name: SoundName): AudioPlayer {
  players[name] ??= createAudioPlayer(FILES[name]);
  return players[name]!;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Plays a one-shot and resolves when it should be done. No-op when sounds are off. */
export async function play(name: SoundName, enabled: boolean): Promise<void> {
  if (!enabled) return;
  try {
    const p = player(name);
    p.loop = false;
    p.volume = 1;
    await p.seekTo(0);
    p.play();
  } catch {
    // Missing audio shouldn't break a knock.
  }
  await wait(DURATION_MS[name]);
}

export function startAmbience(name: "dog" | "tv" | "none", enabled: boolean): void {
  if (!enabled || name === "none") return;
  try {
    const p = player(name);
    p.loop = true;
    p.volume = name === "tv" ? 0.12 : 0.18;
    p.play();
  } catch {}
}

export function stopAmbience(): void {
  for (const n of ["dog", "tv"] as const) {
    try {
      players[n]?.pause();
    } catch {}
  }
}
