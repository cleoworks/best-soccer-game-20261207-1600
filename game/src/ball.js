// Ball: physics, dribbling, passing, shooting with aftertouch curve,
// tackling, goals. The ball is the one object every hypothesis touches.
import {
  PITCH, GOAL_DEPTH, GOAL_MOUTH, BALL_R, BALL_FRICTION, BALL_STOP,
  DRIBBLE_OFFSET, TACKLE_RANGE, TACKLE_COOLDOWN, TACKLE_SUCCESS,
  AFTERTOUCH, SHOT_CURVE_WINDOW,
} from './config.js';
import { clamp } from './random.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    vx: 0,
    vy: 0,
    carrier: null, // player object holding the ball, or null when loose
    curve: 0, // lateral accel while a shot is curving
    curveT: 0, // seconds of curve left
    curveDir: 0, // -1 / +1, set by steering during the shot
    graceT: 0, // seconds after a kick during which only the kicking team can pick up
    graceTeam: null,
    kickedBy: null, // the player who kicked; cannot re-pick until the ball is 40px away
    kickX: 0,
    kickY: 0,
    trail: [], // recent positions, drawn as the shot's visible arc
    lastTouch: 'home',
    loose: false,
  };
}

export function resetBall(ball, attackingRight = true) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.carrier = null;
  ball.curve = 0;
  ball.curveT = 0;
  ball.trail = [];
  ball.loose = false;
}

// Give the ball to a player (kickoff / after a goal / tackle steal).
export function giveBall(ball, player) {
  ball.carrier = player;
  ball.vx = 0;
  ball.vy = 0;
  ball.curve = 0;
  ball.curveT = 0;
  ball.lastTouch = player.team;
  const dir = player.team === 'home' ? 1 : -1;
  ball.x = player.x + dir * DRIBBLE_OFFSET;
  ball.y = player.y;
}

// Kick the ball in a direction. `curve` (px/s^2) bends it while curveT lasts.
// `kicker` (optional) may not re-pick the ball until it is 40 px away.
export function kick(ball, angle, speed, curve = 0, kicker = null) {
  ball.carrier = null;
  ball.loose = true;
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.curve = curve;
  ball.curveT = curve !== 0 ? SHOT_CURVE_WINDOW : 0;
  ball.kickedBy = kicker;
  ball.kickX = ball.x;
  ball.kickY = ball.y;
  // Pass protection: for a moment after the kick, only the kicking team can
  // pick the ball up — otherwise a defender standing on the passer steals
  // every pass before it leaves his foot.
  ball.graceT = 0.12;
  ball.graceTeam = ball.lastTouch;
  ball.trail = [{ x: ball.x, y: ball.y }];
}

// Steering during a curving shot: holding left/right bends the ball (aftertouch).
export function steerCurve(ball, dir) {
  if (ball.curveT > 0) ball.curveDir = dir;
}

export function updateBall(ball, dt, players) {
  if (ball.carrier) {
    // Dribble: the ball rides just ahead of its carrier.
    const c = ball.carrier;
    const moving = Math.hypot(c.vx, c.vy) > 20;
    const dir = moving ? Math.atan2(c.vy, c.vx) : (c.team === 'home' ? 0 : Math.PI);
    ball.x = c.x + Math.cos(dir) * DRIBBLE_OFFSET;
    ball.y = c.y + Math.sin(dir) * DRIBBLE_OFFSET;
    ball.vx = c.vx;
    ball.vy = c.vy;
    return 'carried';
  }

  // Loose ball: friction, curve, trail.
  if (ball.curveT > 0) {
    ball.curveT -= dt;
    const px = -ball.vy;
    const py = ball.vx;
    const len = Math.hypot(px, py) || 1;
    const bend = ball.curve * ball.curveDir;
    ball.vx += (px / len) * bend * dt;
    ball.vy += (py / len) * bend * dt;
  }
  const decay = Math.max(0, 1 - BALL_FRICTION * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (Math.hypot(ball.vx, ball.vy) < BALL_STOP) {
    ball.vx = 0;
    ball.vy = 0;
  }
  ball.trail.push({ x: ball.x, y: ball.y });
  if (ball.trail.length > 26) ball.trail.shift();

  // Bounce off the pitch walls, except inside the goal mouths.
  const top = PITCH.y + BALL_R;
  const bottom = PITCH.y + PITCH.h - BALL_R;
  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL_MOUTH / 2;
  if (ball.y < top) {
    ball.y = top;
    ball.vy = Math.abs(ball.vy);
  }
  if (ball.y > bottom) {
    ball.y = bottom;
    ball.vy = -Math.abs(ball.vy);
  }
  const left = PITCH.x + BALL_R;
  const right = PITCH.x + PITCH.w - BALL_R;
  if (ball.x < left && !inMouth) {
    ball.x = left;
    ball.vx = Math.abs(ball.vx);
  }
  if (ball.x > right && !inMouth) {
    ball.x = right;
    ball.vx = -Math.abs(ball.vx);
  }

  // Goal? The ball crossed the line inside the mouth.
  if (ball.x < PITCH.x - GOAL_DEPTH && inMouth) return 'goal-away'; // home conceded (away scored)
  if (ball.x > PITCH.x + PITCH.w + GOAL_DEPTH && inMouth) return 'goal-home';
  // Ball ran behind the goal outside the mouth: dead ball, reset to nearest spot.
  if (ball.x < PITCH.x - GOAL_DEPTH || ball.x > PITCH.x + PITCH.w + GOAL_DEPTH) {
    ball.x = clamp(ball.x, PITCH.x + 40, PITCH.x + PITCH.w - 40);
    ball.y = clamp(ball.y, PITCH.y + 40, PITCH.y + PITCH.h - 40);
    ball.vx = 0;
    ball.vy = 0;
    return 'dead';
  }

  // Loose-ball pickup: nearest player within range takes it.
  // During the kick grace window, only the kicking team may pick up.
  // The kicker himself may not re-pick until the ball is 40 px from the kick.
  if (ball.graceT > 0) ball.graceT -= dt;
  if (ball.kickedBy && Math.hypot(ball.x - ball.kickX, ball.y - ball.kickY) > 40) ball.kickedBy = null;
  let best = null;
  let bestD = 24;
  for (const p of players) {
    if (ball.graceT > 0 && ball.graceTeam && p.team !== ball.graceTeam) continue;
    if (ball.kickedBy && p === ball.kickedBy) continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) {
    giveBall(ball, best);
    return 'picked';
  }
  return 'loose';
}

// Tackle: a defender close to the carrier tries to win the ball.
export function tryTackle(ball, defender, rng) {
  if (!ball.carrier || ball.carrier.team === defender.team) return false;
  if (defender.tackleCd > 0) return false;
  const d = Math.hypot(defender.x - ball.x, defender.y - ball.y);
  if (d > TACKLE_RANGE + 6) return false;
  defender.tackleCd = TACKLE_COOLDOWN;
  if (rng() < TACKLE_SUCCESS) {
    giveBall(ball, defender);
    return true;
  }
  return false;
}
