// Mentari Acres — audio.js
// One job: every sound, synthesized live with WebAudio. No audio files, no network.
// The synth wakes on the first user gesture; headless runs without audio simply stay silent.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  try {
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch { /* silent */ }
}

// Short filtered-noise burst: the splash of the watering can.
function splash(dur = 0.28, vol = 0.12) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  try {
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    const gain = ac.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  } catch { /* silent */ }
}

export const Sfx = {
  unlock() { ensureCtx(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
  toggleMute() { muted = !muted; return muted; },
  isMuted() { return muted; },
  click() { tone(660, 0.07, 'triangle', 0.08); },
  plant() { tone(320, 0.12, 'sine', 0.12, 0, 520); tone(520, 0.1, 'sine', 0.08, 0.06); },
  water() { splash(0.3, 0.14); tone(880, 0.08, 'sine', 0.04, 0.05, 1200); },
  harvest() { tone(523, 0.1, 'triangle', 0.12); tone(659, 0.1, 'triangle', 0.12, 0.07); tone(784, 0.16, 'triangle', 0.12, 0.14); },
  coin() { tone(988, 0.09, 'square', 0.05); tone(1319, 0.14, 'square', 0.05, 0.08); },
  error() { tone(180, 0.16, 'sawtooth', 0.06, 0, 120); },
  orderDone() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.11, i * 0.09)); },
  dayEnd() { [392, 330, 262].forEach((f, i) => tone(f, 0.18, 'sine', 0.09, i * 0.11)); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.12)); },
};
