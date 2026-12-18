// audio.js — all sound is synthesized with WebAudio: card whooshes, hits,
// chimes, fanfares, and a gentle pentatonic music loop. No audio files.
// The context is created on the first user gesture (browser autoplay rules).

let ctx = null;
let master = null;
let musicTimer = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startMusic();
  } catch { ctx = null; }
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function tone(freq, { type = 'sine', dur = 0.2, vol = 0.2, delay = 0, slide = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.18, vol = 0.15, delay = 0, freq = 900 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, (ctx.sampleRate * dur) | 0);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  playCard() { noise({ dur: 0.16, vol: 0.12, freq: 1400 }); tone(520, { type: 'triangle', dur: 0.1, vol: 0.06, slide: 240 }); },
  hit(big = false) {
    tone(big ? 90 : 130, { type: 'sine', dur: 0.28, vol: 0.32, slide: -60 });
    noise({ dur: 0.12, vol: 0.16, freq: 500 });
  },
  shield() { tone(740, { type: 'triangle', dur: 0.22, vol: 0.14 }); tone(1108, { type: 'triangle', dur: 0.3, vol: 0.1, delay: 0.06 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, { type: 'sine', dur: 0.35, vol: 0.12, delay: i * 0.09 })); },
  draw() { noise({ dur: 0.1, vol: 0.07, freq: 2200 }); },
  combo() { [880, 1174, 1568].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.25, vol: 0.13, delay: i * 0.07 })); },
  turn() { tone(392, { type: 'triangle', dur: 0.18, vol: 0.1 }); tone(587, { type: 'triangle', dur: 0.24, vol: 0.1, delay: 0.1 }); },
  denied() { tone(180, { type: 'square', dur: 0.12, vol: 0.05 }); },
  win() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.5, vol: 0.16, delay: i * 0.16 })); },
  loss() { [392, 349, 311, 261].forEach((f, i) => tone(f, { type: 'sine', dur: 0.6, vol: 0.16, delay: i * 0.28 })); },
};

// A slow music-box loop in D pentatonic, quiet enough to duel over.
const MELODY = [587, 0, 880, 740, 0, 659, 587, 0, 494, 587, 0, 740, 880, 0, 740, 659];
const BASS = [147, 0, 0, 0, 175, 0, 0, 0, 131, 0, 0, 0, 147, 0, 0, 0];
function startMusic() {
  let step = 0;
  const tick = () => {
    if (!ctx) return;
    const note = MELODY[step % MELODY.length];
    const bass = BASS[step % BASS.length];
    if (note) tone(note, { type: 'sine', dur: 1.1, vol: 0.045 });
    if (bass) tone(bass, { type: 'triangle', dur: 1.6, vol: 0.05 });
    step += 1;
    musicTimer = setTimeout(tick, 620);
  };
  tick();
}

export function stopMusic() {
  if (musicTimer) clearTimeout(musicTimer);
  musicTimer = null;
}
