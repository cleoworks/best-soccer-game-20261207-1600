// Crowd + confetti: the stands around the pitch, the wave on a goal,
// and the confetti that falls over a celebration. Pure decoration, seeded.
import { CANVAS_W, CANVAS_H, PITCH, PALETTE } from './config.js';
import { range, pick } from './random.js';

const CROWD_COLORS = ['#E8A33D', '#F2EDE3', '#0F3A3E', '#C96A3B', '#7A9BA8', '#D94F3D', '#8FAE8B'];

export function makeCrowd(rng) {
  const dots = [];
  // Top + bottom stands.
  for (let x = 16; x < CANVAS_W - 16; x += 17) {
    for (const y of [74, 88, 102]) dots.push({ x: x + range(rng, -4, 4), y, c: pick(rng, CROWD_COLORS), ph: range(rng, 0, 6.28) });
    for (const y of [640, 654, 668, 682, 696]) dots.push({ x: x + range(rng, -4, 4), y, c: pick(rng, CROWD_COLORS), ph: range(rng, 0, 6.28) });
  }
  // Left + right stands (between the goal mouths' height, clear of the goals).
  for (let y = 150; y < CANVAS_H - 40; y += 17) {
    for (const x of [18, 36, 54]) dots.push({ x, y: y + range(rng, -4, 4), c: pick(rng, CROWD_COLORS), ph: range(rng, 0, 6.28) });
    for (const x of [CANVAS_W - 54, CANVAS_W - 36, CANVAS_W - 18]) dots.push({ x, y: y + range(rng, -4, 4), c: pick(rng, CROWD_COLORS), ph: range(rng, 0, 6.28) });
  }
  return { dots, confetti: [], waveT: -1 };
}

// Start the wave + confetti burst when a goal is scored.
export function celebrate(crowd, rng) {
  crowd.waveT = 0;
  crowd.confetti = [];
  for (let i = 0; i < 160; i++) {
    crowd.confetti.push({
      x: range(rng, PITCH.x, PITCH.x + PITCH.w),
      y: range(rng, 70, 200),
      vx: range(rng, -30, 30),
      vy: range(rng, 60, 160),
      c: pick(rng, ['#E8A33D', '#F2EDE3', '#D94F3D', '#7A9BA8']),
      s: range(rng, 4, 8),
      rot: range(rng, 0, 6.28),
      vr: range(rng, -4, 4),
    });
  }
}

export function updateCrowd(crowd, dt) {
  if (crowd.waveT >= 0) crowd.waveT += dt;
  for (const c of crowd.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
  }
  crowd.confetti = crowd.confetti.filter((c) => c.y < CANVAS_H + 10);
}

export function drawCrowd(ctx, crowd, time) {
  const wave = crowd.waveT >= 0 && crowd.waveT < 2.4;
  for (const d of crowd.dots) {
    let y = d.y;
    if (wave) {
      // The wave travels left to right across the stands.
      const phase = (d.x / CANVAS_W) * Math.PI * 2 - crowd.waveT * 5;
      y += Math.sin(phase) * 7 * Math.max(0, 1 - crowd.waveT / 2.4);
    } else {
      y += Math.sin(time * 2 + d.ph) * 1.2; // idle sway
    }
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, y, 4.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Confetti draws AFTER the pitch and players, or the pitch would cover it.
export function drawConfetti(ctx, crowd) {
  for (const c of crowd.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.c;
    ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2);
    ctx.restore();
  }
}

// Floodlight masts in the four corners of the stadium, drawn behind the stands.
export function drawFloodlights(ctx) {
  ctx.strokeStyle = PALETTE.salt;
  ctx.fillStyle = PALETTE.amber;
  const masts = [
    [26, 70],
    [CANVAS_W - 26, 70],
    [26, CANVAS_H - 26],
    [CANVAS_W - 26, CANVAS_H - 26],
  ];
  for (const [x, y] of masts) {
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x, y - 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y - 8, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}
