// Tiny WebAudio synth — whistle, kick thump, goal cheer. No audio assets.
// Everything is guarded: no AudioContext exists until the first user gesture,
// and headless screenshot runs simply skip sound. Cheer uses filtered noise
// (not a recording) so the entry stays fully self-contained.
let ctx = null;
let crowdGain = null;

export function initAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.0;
    crowdGain.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type, vol, when = 0) {
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    /* audio is decoration; never break the game */
  }
}

export function playKick(power = 1) {
  tone(140 + 60 * power, 0.09, 'sine', 0.25);
  tone(70, 0.12, 'triangle', 0.2);
}

export function playWhistle(long = false) {
  tone(2350, 0.18, 'square', 0.08);
  tone(2350, long ? 0.5 : 0.18, 'square', 0.08, 0.22);
}

export function playClick() {
  tone(880, 0.05, 'sine', 0.12);
}

// Crowd swell: filtered noise rising for ~1.5 s, then fading.
export function playCheer() {
  if (!ctx || !crowdGain) return;
  try {
    const dur = 1.6;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const g = ctx.createGain();
    const t0 = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(t0);
  } catch {
    /* decoration only */
  }
}
