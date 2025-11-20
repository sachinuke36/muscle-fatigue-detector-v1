// function rand(min: number, max: number) {
//   return Math.random() * (max - min) + min;
// }

// function createEmgGenerator(
//   opts: {
//     sampleRate?: number;
//     baseAmplitude?: number;
//     noise?: number;
//     fatigueBurstAmplitude?: number;
//     fatigueBurstProb?: number;
//   } = {}
// ) {
//   const {
//     sampleRate = 50, // samples per second
//     baseAmplitude = 0.3,
//     noise = 0.05,
//     fatigueBurstAmplitude = 1.0,
//     fatigueBurstProb = 0.01, // chance each sample to start a fatigue burst
//   } = opts;

//   let t = 0;
//   let inBurst = false;
//   let burstRemaining = 0;

//   return function nextSample() {
//     t += 1 / sampleRate;
//     // base muscle activity as a sine-ish signal
//     const base = baseAmplitude * Math.abs(Math.sin(2 * Math.PI * 1 * t));
//     const n = rand(-noise, noise);

//     if (!inBurst && Math.random() < fatigueBurstProb) {
//       inBurst = true;
//       burstRemaining = Math.floor(rand(40, 120)); // burst length in samples
//     }

//     let burst = 0;
//     if (inBurst) {
//       burst = fatigueBurstAmplitude * (0.6 + Math.random() * 0.4);
//       burstRemaining -= 1;
//       if (burstRemaining <= 0) {
//         inBurst = false;
//       }
//     }

//     const value = Math.max(0, base + n + burst);
//     return { value, t: Date.now() };
//   };
// }

// export { createEmgGenerator };





// utils/emgSimulator.ts

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

export function createEmgGenerator(opts: {
  channels?: number;
  sampleRate?: number;
  baseAmplitude?: number;
  noise?: number;
  fatigueBurstAmplitude?: number;
  fatigueBurstProb?: number;
} = {}) {
  const {
    channels = 4,
    sampleRate = 50,
    baseAmplitude = 0.3,
    noise = 0.05,
    fatigueBurstAmplitude = 1.0,
    fatigueBurstProb = 0.01,
  } = opts;

  let t = 0;

  // per-channel fatigue burst state
  const inBurst = Array(channels).fill(false);
  const burstRemaining = Array(channels).fill(0);

  return function nextSample() {
    t += 1 / sampleRate;

    const values: number[] = [];

    for (let ch = 0; ch < channels; ch++) {
      const base = baseAmplitude * Math.abs(Math.sin(2 * Math.PI * 1 * t));
      const n = rand(-noise, noise);

      // random chance for burst
      if (!inBurst[ch] && Math.random() < fatigueBurstProb) {
        inBurst[ch] = true;
        burstRemaining[ch] = Math.floor(rand(40, 120)); // 1–2.4 seconds
      }

      let burst = 0;
      if (inBurst[ch]) {
        burst = fatigueBurstAmplitude * (0.6 + Math.random() * 0.4);
        burstRemaining[ch]--;
        if (burstRemaining[ch] <= 0) inBurst[ch] = false;
      }

      const value = Math.max(0, base + n + burst);
      values.push(value);
    }

    return { values, t: Date.now() };
  };
}
