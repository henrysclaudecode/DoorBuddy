import { VAD, vadInit, vadStep } from "../vad";

function run(samples: number[]) {
  let s = vadInit();
  for (let i = 0; i < samples.length; i++) {
    const r = vadStep(s, samples[i], 100);
    s = r.state;
    if (r.ended) return i;
  }
  return -1;
}

describe("vad", () => {
  it("ends after speech followed by a pause", () => {
    const quiet = Array(10).fill(-55);
    const speech = Array(15).fill(-20);
    const pause = Array(20).fill(-55);
    const endedAt = run([...quiet, ...speech, ...pause]);
    expect(endedAt).toBe(quiet.length + speech.length + VAD.endSilenceMs / 100 - 1);
  });

  it("never ends on silence alone", () => {
    expect(run(Array(100).fill(-55))).toBe(-1);
  });

  it("ignores a short click", () => {
    expect(run([...Array(10).fill(-55), -20, ...Array(30).fill(-55)])).toBe(-1);
  });

  it("does not end during short gaps between words", () => {
    const words = [...Array(5).fill(-20), ...Array(5).fill(-55), ...Array(5).fill(-20)];
    expect(run([...Array(10).fill(-55), ...words])).toBe(-1);
  });
});
