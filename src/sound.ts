// Each surface has a noise band, an impact pitch and its own resonances.
const materials: [number, number, number[], number][] = [
  [3100, 95, [], 0.13],
  [1600, 165, [615, 963], 0.105],
  [780, 107, [244], 0.085],
  [2250, 195, [845, 1410], 0.18],
  [2700, 265, [1120, 1840], 0.25],
  [5100, 390, [1740, 2630, 3950], 0.32],
];
let ctx: AudioContext | null = null,
  out: DynamicsCompressorNode,
  noise: AudioBuffer;
export function prepareSound() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      out = ctx.createDynamicsCompressor();
      out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let n = 0; n < samples.length; n++)
        samples[n] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  } catch {
    ctx = null;
  }
}
export function silence() {
  ctx?.suspend().catch(() => {});
}
export function hitSound(level: number, hit: number) {
  if (!ctx) return;
  const audio = ctx;
  const [band, pitch, rings, tail] = materials[level];
  const now = ctx.currentTime,
    broken = hit === 2;
  function note(
    start: number,
    hz: number,
    length: number,
    volume: number,
    grain = false,
    fall = 1,
  ) {
    const source = grain
      ? audio.createBufferSource()
      : audio.createOscillator();
    const gain = audio.createGain();
    if ("buffer" in source) {
      source.buffer = noise;
      const filter = audio.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = hz;
      filter.Q.value = 0.8;
      source.connect(filter).connect(gain);
    } else {
      source.frequency.setValueAtTime(hz, start);
      source.frequency.exponentialRampToValueAtTime(hz * fall, start + length);
      source.connect(gain);
    }
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    gain.connect(out);
    if ("buffer" in source) source.start(start, Math.random() * 0.5);
    else source.start(start);
    source.stop(start + length);
  }
  const scale = (1 + hit * 0.045) * (1 + Math.random() * 0.05);
  note(now, pitch * scale, 0.12, 0.23, false, 0.35);
  note(now, band, 0.12, 0.42, true);
  rings.forEach((freq, i) => note(now, freq * scale, tail, 0.085 / (1 + i)));
  if (broken) note(now, 105, 0.35, 0.28, false, 0.25);
  const count = broken ? 13 : level === 0 ? 5 : 2;
  for (let j = 0; j < count; j++) {
    const t =
      now + 0.012 + j * (broken ? 0.027 : 0.014) + Math.random() * 0.013;
    const factor = 0.58 + Math.random() * 0.8;
    const amp = (1 - j / count) * (broken ? 0.36 : 0.15);
    note(t, band * factor, 0.05 + tail * 0.35, amp, true);
    if (broken && rings.length)
      note(t, rings[j % rings.length] * factor, tail, amp * 0.26);
  }
}
