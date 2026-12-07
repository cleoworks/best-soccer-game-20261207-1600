// Rendering: stadium, pitch, players, ball, HUD and every screen.
// Canvas 2D only, no images. Fonts are bundled @font-face families
// 'HarbourDisplay' (condensed extra-bold) and 'HarbourBody'.
import { CANVAS_W, CANVAS_H, HUD_H, PITCH, GOAL_DEPTH, GOAL_MOUTH, PALETTE, PLAYER_R, BALL_R, TEAMS } from './config.js';
import { drawCrowd, drawConfetti, drawFloodlights } from './crowd.js';

const DISPLAY = '"HarbourDisplay", "Arial Narrow", sans-serif';
const BODY = '"HarbourBody", Arial, sans-serif';

function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function drawStadium(ctx, crowd, time) {
  // Night stands behind everything.
  ctx.fillStyle = '#0B1F16';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawFloodlights(ctx);
  drawCrowd(ctx, crowd, time);
}

export function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.pitchA : PALETTE.pitchB;
    ctx.fillRect(x + (i * w) / stripes, y, w / stripes + 1, h);
  }
  // Edge shadow.
  ctx.strokeStyle = PALETTE.grassEdge;
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
  // Markings.
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes + six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(bx, bx + dir * 130), y + h / 2 - 130, 130, 260);
    ctx.strokeRect(Math.min(bx, bx + dir * 54), y + h / 2 - 84, 54, 168);
    ctx.beginPath();
    ctx.arc(bx + dir * 96, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(bx + dir * 96, y + h / 2, 62, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy, a0, a1] of [
    [x, y, 0, Math.PI / 2],
    [x + w, y, Math.PI / 2, Math.PI],
    [x + w, y + h, Math.PI, (3 * Math.PI) / 2],
    [x, y + h, (3 * Math.PI) / 2, Math.PI * 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 16, a0, a1);
    ctx.stroke();
  }
  // Corner flags (brass-line icons, drawn as small flags).
  ctx.fillStyle = PALETTE.amber;
  for (const [cx, cy] of [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]) {
    ctx.fillRect(cx - 1, cy - 16, 2, 16);
    ctx.beginPath();
    ctx.moveTo(cx + 1, cy - 16);
    ctx.lineTo(cx + 12, cy - 12);
    ctx.lineTo(cx + 1, cy - 8);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawGoals(ctx) {
  const { x, y, w, h } = PITCH;
  const cy = y + h / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? x - GOAL_DEPTH : x + w;
    // Net: dark box with a light mesh.
    ctx.fillStyle = 'rgba(242, 237, 227, 0.10)';
    ctx.fillRect(gx, cy - GOAL_MOUTH / 2, GOAL_DEPTH, GOAL_MOUTH);
    ctx.strokeStyle = 'rgba(242, 237, 227, 0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (i * GOAL_DEPTH) / 5, cy - GOAL_MOUTH / 2);
      ctx.lineTo(gx + (i * GOAL_DEPTH) / 5, cy + GOAL_MOUTH / 2);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, cy - GOAL_MOUTH / 2 + (i * GOAL_MOUTH) / 6);
      ctx.lineTo(gx + GOAL_DEPTH, cy - GOAL_MOUTH / 2 + (i * GOAL_MOUTH) / 6);
      ctx.stroke();
    }
    // Amber posts + crossbar.
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side === 0 ? x : x + w, cy - GOAL_MOUTH / 2);
    ctx.lineTo(gx, cy - GOAL_MOUTH / 2);
    ctx.lineTo(gx, cy + GOAL_MOUTH / 2);
    ctx.lineTo(side === 0 ? x : x + w, cy + GOAL_MOUTH / 2);
    ctx.stroke();
  }
}

function drawPlayer(ctx, p, controlled) {
  const team = p.team === 'home' ? TEAMS.home : TEAMS.away;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 6, PLAYER_R + 2, PLAYER_R * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (controlled) {
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Kit circle: keeper wears salt white, outfield wears the team kit.
  ctx.fillStyle = p.role === 'GK' ? PALETTE.salt : team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.role === 'GK' ? team.kit : team.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.stroke();
  // Facing tick.
  const moving = Math.hypot(p.vx, p.vy) > 20;
  const ang = moving ? Math.atan2(p.vy, p.vx) : p.team === 'home' ? 0 : Math.PI;
  ctx.strokeStyle = p.role === 'GK' ? team.kit : team.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(ang) * (PLAYER_R - 3), p.y + Math.sin(ang) * (PLAYER_R - 3));
  ctx.lineTo(p.x + Math.cos(ang) * (PLAYER_R + 5), p.y + Math.sin(ang) * (PLAYER_R + 5));
  ctx.stroke();
  // Number.
  ctx.fillStyle = p.role === 'GK' ? '#101010' : p.team === 'home' ? '#101010' : PALETTE.salt;
  ctx.font = `bold 11px ${BODY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);
  // Stamina bar above the controlled player.
  if (controlled) {
    const bw = 44;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - bw / 2, p.y - PLAYER_R - 14, bw, 6);
    ctx.fillStyle = p.stamina > 30 ? PALETTE.amber : '#D94F3D';
    ctx.fillRect(p.x - bw / 2 + 1, p.y - PLAYER_R - 13, (bw - 2) * (p.stamina / 100), 4);
  }
}

function drawBallTrail(ctx, ball) {
  // Curved-shot trail: the visible arc of an aftertouch shot.
  if (ball.trail.length > 1) {
    for (let i = 0; i < ball.trail.length; i++) {
      const t = ball.trail[i];
      const a = (i / ball.trail.length) * 0.45;
      ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, BALL_R * (0.35 + 0.45 * (i / ball.trail.length)), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBall(ctx, ball) {
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 5, BALL_R, BALL_R * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ball: white with dark patches, reads at speed.
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#101010';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#101010';
  for (const [dx, dy] of [[-3, -3], [4, 1], [-1, 4]]) {
    ctx.beginPath();
    ctx.arc(ball.x + dx, ball.y + dy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawHUD(ctx, state) {
  // Scoreboard: amber-on-black stadium board, centre-top.
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, CANVAS_W, HUD_H);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(0, HUD_H - 3, CANVAS_W, 3);
  ctx.textBaseline = 'middle';
  // Home (left).
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `700 22px ${DISPLAY}`;
  ctx.textAlign = 'right';
  ctx.fillText('HARBOUR LIGHTS', 480, 26);
  // Away (right).
  ctx.fillStyle = '#7AC0C4';
  ctx.textAlign = 'left';
  ctx.fillText('NORTH ROVERS', 800, 26);
  // Score, centre.
  ctx.fillStyle = PALETTE.salt;
  ctx.font = `700 34px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${state.score.home}  –  ${state.score.away}`, 640, 28);
  // Clock + half, below the score.
  ctx.font = `700 15px ${DISPLAY}`;
  ctx.fillStyle = PALETTE.amber;
  const half = state.clock < 60 ? '1ST HALF' : '2ND HALF';
  ctx.fillText(`${fmtClock(state.clock)}   ·   ${state.phase === 'fulltime' ? 'FULL TIME' : half}`, 640, 54);
  // Small "HFC vs NVR" tags at the ends.
  ctx.font = `700 13px ${BODY}`;
  ctx.fillStyle = 'rgba(242,237,227,0.6)';
  ctx.textAlign = 'left';
  ctx.fillText('HFC', 24, 26);
  ctx.textAlign = 'right';
  ctx.fillText('NVR', CANVAS_W - 24, 26);
}

export function drawEntities(ctx, state) {
  // The shot trail goes down first, so a curving pass never covers a player.
  drawBallTrail(ctx, state.ball);
  for (const p of state.playersAway) drawPlayer(ctx, p, false);
  for (const p of state.playersHome) drawPlayer(ctx, p, p === state.controlled);
  drawBall(ctx, state.ball);
  // Confetti last: it falls over the pitch, not under it.
  drawConfetti(ctx, state.crowd);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,10,10,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

export function drawTitle(ctx, state) {
  // Light veil only: the kickoff behind the title must stay readable —
  // the cover sells the match, the title must not hide it.
  ctx.fillStyle = 'rgba(8, 20, 12, 0.55)';
  ctx.fillRect(0, HUD_H, CANVAS_W, CANVAS_H - HUD_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `700 26px ${DISPLAY}`;
  ctx.fillText('HARBOUR DUSK STADIUM  ·  2-MINUTE MATCH', 640, 190);
  ctx.fillStyle = PALETTE.salt;
  ctx.font = `700 84px ${DISPLAY}`;
  ctx.fillText('HARBOUR LIGHTS FC', 640, 270);
  ctx.fillStyle = '#7AC0C4';
  ctx.font = `700 40px ${DISPLAY}`;
  ctx.fillText('vs  NORTH ROVERS', 640, 330);
  ctx.fillStyle = PALETTE.salt;
  ctx.font = `400 20px ${BODY}`;
  ctx.fillText('Pass with a click. Shoot with Space. Bend it with A / D. Sprint with Shift.', 640, 400);
  ctx.fillText('Tackle with X. Switch player with Q. Pause with P.', 640, 430);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `700 30px ${DISPLAY}`;
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (blink) ctx.fillText('PRESS ENTER TO KICK OFF', 640, 500);
}

export function drawHalftime(ctx, state) {
  panel(ctx, 440, 250, 400, 180);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `700 44px ${DISPLAY}`;
  ctx.fillText('HALF TIME', 640, 300);
  ctx.fillStyle = PALETTE.salt;
  ctx.font = `700 34px ${DISPLAY}`;
  ctx.fillText(`${state.score.home}  –  ${state.score.away}`, 640, 355);
  ctx.fillStyle = 'rgba(242,237,227,0.75)';
  ctx.font = `400 18px ${BODY}`;
  ctx.fillText('Second half kicks off in a moment…', 640, 400);
}

export function drawGoalBanner(ctx, state) {
  // Dark pill behind the banner so the text never fights the pitch markings.
  ctx.fillStyle = 'rgba(10,10,10,0.55)';
  ctx.fillRect(400, 205, 480, 240);
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 2;
  ctx.strokeRect(400, 205, 480, 240);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const pop = 1 + 0.12 * Math.sin(state.goalT * 10);
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(pop, pop);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `700 96px ${DISPLAY}`;
  ctx.fillText('GOAL!', 0, 0);
  ctx.restore();
  ctx.fillStyle = PALETTE.salt;
  ctx.font = `700 28px ${DISPLAY}`;
  const last = state.scorers[state.scorers.length - 1];
  ctx.fillText(last ? `${last.name}  ·  ${last.team === 'home' ? 'HARBOUR LIGHTS' : 'NORTH ROVERS'}` : '', 640, 370);
  ctx.font = `700 40px ${DISPLAY}`;
  ctx.fillText(`${state.score.home}  –  ${state.score.away}`, 640, 420);
}

export function drawFulltime(ctx, state) {
  panel(ctx, 330, 150, 620, 420);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `700 52px ${DISPLAY}`;
  ctx.fillText('FULL TIME', 640, 195);
  ctx.fillStyle = PALETTE.salt;
  ctx.font = `700 56px ${DISPLAY}`;
  ctx.fillText(`${state.score.home}  –  ${state.score.away}`, 640, 255);
  ctx.fillStyle = 'rgba(242,237,227,0.85)';
  ctx.font = `400 19px ${BODY}`;
  const line = state.scorers.length === 0
    ? 'No goals — a goalless draw at the harbour.'
    : `Goals: ${state.scorers.map((s) => `${s.name} ${s.minute}'`).join('  ·  ')}`;
  ctx.fillText(line, 640, 305);
  // Stats rows with bars.
  const rows = [
    ['Shots', state.stats.shotsHome, state.stats.shotsAway],
    ['Passes', state.stats.passesHome, state.stats.passesAway],
    ['Possession %', state.stats.possHomePct, state.stats.possAwayPct],
  ];
  let y = 350;
  for (const [label, a, b] of rows) {
    ctx.fillStyle = 'rgba(242,237,227,0.75)';
    ctx.font = `400 18px ${BODY}`;
    ctx.textAlign = 'right';
    ctx.fillText(String(a), 560, y);
    ctx.textAlign = 'center';
    ctx.fillText(label, 640, y);
    ctx.textAlign = 'left';
    ctx.fillText(String(b), 720, y);
    // Bars: amber (home) grows left from centre, teal (away) grows right.
    const total = a + b || 1;
    ctx.fillStyle = PALETTE.amber;
    ctx.fillRect(640 - 8 - (150 * a) / total, y + 14, (150 * a) / total, 7);
    ctx.fillStyle = '#2E7F86';
    ctx.fillRect(648, y + 14, (150 * b) / total, 7);
    y += 44;
  }
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `700 22px ${DISPLAY}`;
  ctx.fillText('PRESS R TO PLAY AGAIN', 640, 540);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8, 20, 12, 0.7)';
  ctx.fillRect(0, HUD_H, CANVAS_W, CANVAS_H - HUD_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.salt;
  ctx.font = `700 52px ${DISPLAY}`;
  ctx.fillText('PAUSED', 640, 340);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = `700 22px ${DISPLAY}`;
  ctx.fillText('PRESS P TO RESUME  ·  R TO RESTART', 640, 395);
}

export function drawHint(ctx, state) {
  if (state.clock > 12 || state.phase !== 'play') return;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(242,237,227,0.9)';
  ctx.font = `400 16px ${BODY}`;
  ctx.fillText('Click to pass  ·  Space to shoot  ·  Hold A / D to bend the shot  ·  Shift to sprint', 640, 700);
}
