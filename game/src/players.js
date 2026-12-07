// Players: formation, movement, stamina, AI.
// One controlled outfield player (home), the rest run on simple shape-based AI:
// hold formation spots, support the carrier, press the ball, mark the danger.
import { PITCH, PLAYER_R, RUN_SPEED, SPRINT_SPEED, SPRINT_DRAIN, SPRINT_REGEN, OPPONENT_SPEED, KEEPER_SPEED } from './config.js';
import { clamp, dist, range } from './random.js';

// Formation spots as fractions of the pitch (x from own goal to opponent goal).
// Home attacks right, away attacks left.
const FORMATION = [
  { role: 'GK', x: 0.03, y: 0.5 },
  { role: 'DF', x: 0.28, y: 0.22 },
  { role: 'DF', x: 0.28, y: 0.78 },
  { role: 'MF', x: 0.55, y: 0.5 },
  { role: 'FW', x: 0.78, y: 0.5 },
];

export function makePlayer(team, idx, rng) {
  const spot = FORMATION[idx];
  return {
    team: team.key,
    idx,
    role: spot.role,
    number: team.key === 'home' ? [1, 4, 5, 8, 9][idx] : [1, 2, 3, 6, 10][idx],
    name: team.key === 'home'
      ? ['Voss', 'Kett', 'Bram', 'Ilya', 'Mara'][idx]
      : ['Falk', 'Odin', 'Rune', 'Sven', 'Erik'][idx],
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    stamina: 100,
    tackleCd: 0,
    homeX: 0,
    homeY: 0,
    jitter: range(rng, -14, 14),
  };
}

export function placeFormation(players, attackingRight) {
  for (const p of players) {
    const spot = FORMATION[p.idx];
    const fx = attackingRight ? spot.x : 1 - spot.x;
    p.homeX = PITCH.x + fx * PITCH.w;
    p.homeY = PITCH.y + spot.y * PITCH.h + (p.idx % 2 === 0 ? p.jitter : -p.jitter);
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
  }
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 2) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  const s = Math.min(speed, d / dt);
  p.vx = (dx / d) * s;
  p.vy = (dy / d) * s;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

// Clamp a player inside the pitch (keepers may step into the goal mouth).
function clampToPitch(p) {
  const m = PLAYER_R;
  p.x = clamp(p.x, PITCH.x - 6, PITCH.x + PITCH.w + 6);
  p.y = clamp(p.y, PITCH.y + m, PITCH.y + PITCH.h - m);
}

// AI for one non-controlled player. `ball` and `carrier` describe the ball state;
// `mates`/`foes` are the two teams' player lists.
export function updateAI(p, dt, ctx) {
  const { ball, carrier, mates, foes, rng } = ctx;
  const attackingRight = p.team === 'home';
  const goalX = attackingRight ? PITCH.x + PITCH.w : PITCH.x;
  const ownGoalX = attackingRight ? PITCH.x : PITCH.x + PITCH.w;
  const speed = (p.team === 'away' ? OPPONENT_SPEED : 1) * RUN_SPEED;
  p.tackleCd = Math.max(0, p.tackleCd - dt);

  if (p.role === 'GK') {
    // Keeper tracks the ball's y, stays near the goal line, dives at shots.
    const tx = ownGoalX + (attackingRight ? -14 : 14);
    let ty = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.45;
    const ballSpeed = Math.hypot(ball.vx, ball.vy);
    const ballComing = (attackingRight && ball.vx < -260) || (!attackingRight && ball.vx > 260);
    if (ballComing && Math.abs(ball.x - ownGoalX) < 260) {
      ty = ball.y; // dive line: meet the ball
      moveToward(p, tx, ty, KEEPER_SPEED * 1.25, dt);
    } else {
      moveToward(p, tx, ty, KEEPER_SPEED, dt);
    }
    clampToPitch(p);
    return;
  }

  const myTeamHasBall = carrier && carrier.team === p.team;
  if (myTeamHasBall) {
    if (carrier === p) {
      // Carrier dribbles toward the opponent goal, slightly off-centre.
      const ty = PITCH.y + PITCH.h / 2 + (p.idx % 2 === 0 ? -60 : 60);
      moveToward(p, goalX, ty, speed * 0.85, dt);
    } else {
      // Support: push up into space ahead of the ball.
      const ahead = ball.x + (attackingRight ? 90 : -90);
      const tx = clamp(p.homeX * 0.4 + ahead * 0.6, PITCH.x, PITCH.x + PITCH.w);
      const ty = clamp(p.homeY + (ball.y - p.homeY) * 0.25, PITCH.y + 20, PITCH.y + PITCH.h - 20);
      moveToward(p, tx, ty, speed * 0.8, dt);
    }
  } else {
    // Defending: nearest outfield player presses the carrier, the rest hold shape.
    let nearest = null;
    let best = Infinity;
    for (const m of mates) {
      if (m.role === 'GK') continue;
      const d = dist(m.x, m.y, ball.x, ball.y);
      if (d < best) {
        best = d;
        nearest = m;
      }
    }
    if (nearest === p) {
      moveToward(p, ball.x, ball.y, speed, dt);
    } else {
      // Mark the nearest foe / hold the line between ball and own goal.
      const foe = foes.reduce((a, b) => (dist(a.x, a.y, ball.x, ball.y) < dist(b.x, b.y, ball.x, ball.y) ? a : b));
      const mx = (ball.x + ownGoalX) / 2 + (foe.x - ball.x) * 0.15;
      const my = (ball.y + (PITCH.y + PITCH.h / 2)) / 2 + (foe.y - ball.y) * 0.15;
      const tx = clamp(p.homeX * 0.55 + mx * 0.45, PITCH.x, PITCH.x + PITCH.w);
      const ty = clamp(p.homeY * 0.55 + my * 0.45, PITCH.y + 20, PITCH.y + PITCH.h - 20);
      moveToward(p, tx, ty, speed * 0.85, dt);
    }
  }
  clampToPitch(p);
}

// The controlled player: direct input, sprint drains stamina.
export function updateControlled(p, dt, input) {
  const mv = input.moveVector();
  const wantSprint = input.sprinting() && (mv.x !== 0 || mv.y !== 0) && p.stamina > 1;
  const speed = wantSprint ? SPRINT_SPEED : RUN_SPEED;
  if (wantSprint) p.stamina = Math.max(0, p.stamina - SPRINT_DRAIN * dt);
  else p.stamina = Math.min(100, p.stamina + SPRINT_REGEN * dt);
  p.vx = mv.x * speed;
  p.vy = mv.y * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p);
}
