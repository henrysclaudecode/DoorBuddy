import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from "expo-audio";
import { useCallback, useRef, useState } from "react";
import { vadInit, vadStep } from "./vad";

const PRESET = { ...RecordingPresets.LOW_QUALITY, numberOfChannels: 1, isMeteringEnabled: true };
const POLL_MS = 100;
const MAX_UTTERANCE_MS = 45_000;

export interface Clip { uri: string; durationMs: number }

export async function ensureMicPermission(): Promise<boolean> {
  const res = await requestRecordingPermissionsAsync();
  return res.granted;
}

/** Playback mode: route to the speaker. Recording mode only while the mic is open. */
export async function playbackMode(): Promise<void> {
  await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
}

export function useMic() {
  const recorder = useAudioRecorder(PRESET);
  const [recording, setRecording] = useState(false);
  const [level, setLevel] = useState(0); // 0..1 for the UI meter
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };

  const start = useCallback(async (keepFile: boolean) => {
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
    await recorder.prepareToRecordAsync(keepFile ? { ...PRESET, directory: "document" } : PRESET);
    recorder.record();
    startedAt.current = Date.now();
    setRecording(true);
  }, [recorder]);

  const stop = useCallback(async (): Promise<Clip | null> => {
    clearTimer();
    if (!recorder.isRecording) {
      setRecording(false);
      return null;
    }
    await recorder.stop();
    setRecording(false);
    setLevel(0);
    await playbackMode();
    const uri = recorder.uri;
    return uri ? { uri, durationMs: Date.now() - startedAt.current } : null;
  }, [recorder]);

  /** Hold-to-talk: start now, caller calls stop(). Meter only. */
  const hold = useCallback(async (keepFile: boolean) => {
    await start(keepFile);
    clearTimer();
    timer.current = setInterval(() => {
      const m = recorder.getStatus().metering ?? -160;
      setLevel(Math.max(0, Math.min(1, (m + 60) / 60)));
    }, POLL_MS);
  }, [recorder, start]);

  /** Hands-free: records until the speaker pauses, then hands back the clip. */
  const listen = useCallback(async (keepFile: boolean, onClip: (clip: Clip | null) => void) => {
    await start(keepFile);
    let vad = vadInit();
    clearTimer();
    timer.current = setInterval(() => {
      const m = recorder.getStatus().metering ?? -160;
      setLevel(Math.max(0, Math.min(1, (m + 60) / 60)));
      const step = vadStep(vad, m, POLL_MS);
      vad = step.state;
      if (step.ended || Date.now() - startedAt.current > MAX_UTTERANCE_MS) {
        clearTimer();
        stop().then(onClip);
      }
    }, POLL_MS);
  }, [recorder, start, stop]);

  return { recording, level, hold, listen, stop };
}
