// Tiny synthesized sound: no audio files, just oscillators shaped into
// card snaps, hits and a low bell. Created lazily on first interaction.

let ctx = null;

function ensureCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx?.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  card() { tone(520, 0.09, 'triangle', 0.05, 760); },
  hit() { tone(160, 0.16, 'square', 0.05, 70); tone(90, 0.2, 'sine', 0.09, 50); },
  block() { tone(300, 0.12, 'triangle', 0.06, 210); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.045, 110); },
  poison() { tone(700, 0.25, 'sine', 0.04, 300); },
  coin() { tone(1180, 0.09, 'square', 0.03); tone(1560, 0.14, 'square', 0.03, null, 0.07); },
  bell() { tone(196, 1.4, 'sine', 0.1); tone(294, 1.1, 'sine', 0.05); tone(98, 1.6, 'sine', 0.08); },
  win() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.35, 'triangle', 0.06, null, i * 0.13)); },
  lose() { [330, 262, 196, 147].forEach((f, i) => tone(f, 0.4, 'triangle', 0.06, null, i * 0.16)); },
};
