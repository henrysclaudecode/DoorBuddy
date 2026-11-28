// Tiny end-of-speech detector over recorder metering (dBFS), so hands-free
// mode works in Expo Go without native speech recognition.
export interface VadState {
  floor: number; // adaptive noise floor
  speechMs: number;
  silenceMs: number;
  heard: boolean;
}

export const VAD = {
  speechAboveFloorDb: 14,
  silenceAboveFloorDb: 8,
  minSpeechMs: 300,
  endSilenceMs: 1300,
};

export function vadInit(): VadState {
  return { floor: -50, speechMs: 0, silenceMs: 0, heard: false };
}

/** Feed one metering sample; returns the new state and whether the utterance ended. */
export function vadStep(s: VadState, db: number, dtMs: number): { state: VadState; ended: boolean } {
  const level = Number.isFinite(db) ? Math.max(-90, db) : -90;
  // Floor follows quiet quickly and loud slowly.
  const floor = level < s.floor ? s.floor + (level - s.floor) * 0.3 : s.floor + (level - s.floor) * 0.01;
  const loud = level > floor + VAD.speechAboveFloorDb;
  const quiet = level < floor + VAD.silenceAboveFloorDb;
  const speechMs = loud ? s.speechMs + dtMs : s.speechMs;
  const heard = s.heard || speechMs >= VAD.minSpeechMs;
  const silenceMs = heard && quiet ? s.silenceMs + dtMs : loud ? 0 : s.silenceMs;
  return { state: { floor, speechMs, silenceMs, heard }, ended: heard && silenceMs >= VAD.endSilenceMs };
}
