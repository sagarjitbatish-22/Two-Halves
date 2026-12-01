// Tiny synthesized sound effects (Web Audio). Created lazily on first use after a click.
let ctx: AudioContext | null = null;
function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}
function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.15) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.value = freq;
  const t = a.currentTime + start;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
}
export const sfx = {
  correct: () => { tone(660, 0, 0.2); tone(990, 0.1, 0.3); },
  wrong: () => tone(160, 0, 0.25, "square", 0.08),
  tick: () => tone(1200, 0, 0.05, "square", 0.04),
  complete: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.6, "triangle", 0.14)),
  timeUp: () => { tone(300, 0, 0.4, "sawtooth", 0.08); tone(200, 0.3, 0.6, "sawtooth", 0.08); },
};
