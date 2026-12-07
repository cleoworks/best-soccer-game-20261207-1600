// Harbour Lights FC — main loop and match state machine.
// Title → play → (goal celebrations, half time) → full time.
// The game is 5v5, 2 minutes, keyboard + mouse, deterministic under ?seed=.
import { CANVAS_W, CANVAS_H, MATCH_SECONDS, HALF_SECONDS, HALFTIME_PAUSE, GOAL_PAUSE, PASS_SPEED, SHOT_SPEED, AFTERTOUCH, PITCH, DEFAULT_SEED } from './config.js';
import { mulberry32, clamp } from './random.js';
import { Input } from './input.js';
import { makePlayer, placeFormation, updateAI, updateControlled } from './players.js';
import { makeBall, resetBall, giveBall, kick, steerCurve, updateBall, tryTackle } from './ball.js';
import { makeCrowd, celebrate, updateCrowd } from './crowd.js';
import { initAudio, playKick, playWhistle, playCheer, playClick } from './audio.js';
import { drawStadium, drawPitch, drawGoals, drawEntities, drawHUD, drawTitle, drawHalftime, drawGoalBanner, drawFulltime, drawPause, drawHint } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = parseInt(params.get('seed') || String(DEFAULT_SEED), 10) || DEFAULT_SEED;
const shot = params.get('shot');
const rng = mulberry32(seed);

const input = new Input(canvas);

const state = {
  phase: 'title', // title | play | goal | halftime | fulltime | paused
  prevPhase: 'play',
  time: 0,
  clock: 0,
  score: { home: 0, away: 0 },
  scorers: [],
  stats: { shotsHome: 0, shotsAway: 0, passesHome: 0, passesAway: 0, possHome: 0, possAway: 0, possHomePct: 50, possAwayPct: 50 },
  playersHome: [],
  playersAway: [],
  ball: makeBall(),
  crowd: makeCrowd(rng),
  controlled: null,
  goalT: 0,
  halfT: 0,
  passTeam: null, // team that kicked the last pass (for pass-completion stats)
  shotMode: Boolean(shot),
};

for (let i = 0; i < 5; i++) {
  state.playersHome.push(makePlayer({ key: 'home' }, i, rng));
  state.playersAway.push(makePlayer({ key: 'away' }, i, rng));
}
placeFormation(state.playersHome, true);
placeFormation(state.playersAway, false);
// Opening kickoff: the home striker takes the ball from the centre spot.
state.playersHome[4].x = PITCH.x + PITCH.w / 2 - 24;
state.playersHome[4].y = PITCH.y + PITCH.h / 2;
state.playersAway[4].x = PITCH.x + PITCH.w / 2 + 60;
state.playersAway[4].y = PITCH.y + PITCH.h / 2;
giveBall(state.ball, state.playersHome[4]);
state.controlled = state.playersHome[4];

if (shot) applyShot(state, shot, rng);

function allPlayers() {
  return [...state.playersHome, ...state.playersAway];
}

function nearestHomeOutfielder(x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.playersHome) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best || state.playersHome[3];
}

function kickoff(concededBy) {
  // The team that conceded kicks off: their midfielder takes the ball
  // from the centre spot, facing the other striker.
  resetBall(state.ball);
  const team = concededBy === 'home' ? state.playersAway : state.playersHome;
  const other = concededBy === 'home' ? state.playersHome : state.playersAway;
  placeFormation(state.playersHome, true);
  placeFormation(state.playersAway, false);
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  team[3].x = cx - 24;
  team[3].y = cy;
  other[4].x = cx + 60;
  other[4].y = cy;
  giveBall(state.ball, team[3]);
  state.controlled = team[3].team === 'home' ? team[3] : state.playersHome[3];
  state.passTeam = null;
}

function onGoal(scoringTeam) {
  state.score[scoringTeam] += 1;
  const scorer = state.ball.lastTouch === scoringTeam
    ? nearestHomeOutfielder(state.ball.x, state.ball.y)
    : state.playersAway[4];
  const minute = Math.max(1, Math.floor(state.clock / 60) + 1);
  state.scorers.push({ team: scoringTeam, name: scoringTeam === 'home' ? scorer.name : 'Sven', minute });
  celebrate(state.crowd, rng);
  playCheer();
  state.phase = 'goal';
  state.goalT = 0;
}

function finishPossessionStats() {
  const total = state.stats.possHome + state.stats.possAway || 1;
  state.stats.possHomePct = Math.round((state.stats.possHome / total) * 100);
  state.stats.possAwayPct = 100 - state.stats.possHomePct;
}

function update(dt) {
  state.time += dt;
  updateCrowd(state.crowd, dt);

  if (state.phase === 'title') {
    if (input.pressed('enter') || input.clicked()) {
      initAudio();
      playClick();
      playWhistle();
      state.phase = 'play';
    }
    input.endFrame();
    return;
  }

  if (state.phase === 'paused') {
    if (input.pressed('p') || input.pressed('escape')) state.phase = state.prevPhase;
    if (input.pressed('r')) restartMatch();
    input.endFrame();
    return;
  }

  if (state.phase === 'goal') {
    state.goalT += dt;
    if (state.goalT >= GOAL_PAUSE) {
      const concededBy = state.score.home > state.score.away ? 'away' : 'home';
      // The team that just conceded restarts; infer from the last scorer.
      const last = state.scorers[state.scorers.length - 1];
      kickoff(last ? (last.team === 'home' ? 'away' : 'home') : concededBy);
      state.phase = 'play';
    }
    input.endFrame();
    return;
  }

  if (state.phase === 'halftime') {
    state.halfT += dt;
    if (state.halfT >= HALFTIME_PAUSE) {
      kickoff('away');
      state.phase = 'play';
    }
    input.endFrame();
    return;
  }

  if (state.phase === 'fulltime') {
    if (input.pressed('r')) restartMatch();
    input.endFrame();
    return;
  }

  // ---- phase 'play' ----
  state.clock += dt;
  if (state.clock >= MATCH_SECONDS) {
    state.clock = MATCH_SECONDS;
    finishPossessionStats();
    playWhistle(true);
    state.phase = 'fulltime';
    input.endFrame();
    return;
  }
  if (state.clock >= HALF_SECONDS && state.clock - dt < HALF_SECONDS) {
    playWhistle();
    state.phase = 'halftime';
    state.halfT = 0;
    input.endFrame();
    return;
  }

  if (input.pressed('p') || input.pressed('escape')) {
    state.prevPhase = 'play';
    state.phase = 'paused';
    input.endFrame();
    return;
  }
  if (input.pressed('r')) {
    restartMatch();
    input.endFrame();
    return;
  }

  const ball = state.ball;
  const carrier = ball.carrier;

  // Auto-select: control the carrier, else the nearest outfielder to the ball.
  if (carrier && carrier.team === 'home') state.controlled = carrier;
  else if (!carrier || carrier.team === 'away') state.controlled = nearestHomeOutfielder(ball.x, ball.y);
  if (input.pressed('q') || input.pressed('tab')) {
    const order = [...state.playersHome].filter((p) => p.role !== 'GK')
      .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
    const i = order.indexOf(state.controlled);
    state.controlled = order[(i + 1) % order.length];
  }

  // Player actions.
  const ctrl = state.controlled;
  if (ctrl) {
    updateControlled(ctrl, dt, input);
    // Aftertouch: while a shot is curving, A/D bends it.
    if (ball.curveT > 0) {
      if (input.keys.has('a') || input.keys.has('arrowleft')) steerCurve(ball, -1);
      if (input.keys.has('d') || input.keys.has('arrowright')) steerCurve(ball, 1);
    }
    // Tackle when defending.
    if (input.pressed('x') && carrier && carrier.team === 'away') {
      if (tryTackle(ball, ctrl, rng)) playKick(0.6);
    }
    // Pass with a click (toward the cursor), shoot with Space.
    if (carrier === ctrl) {
      if (input.clicked()) {
        const mates = state.playersHome.filter((p) => p !== ctrl && p.role !== 'GK');
        // Best receiver: the mate in the clicked direction. A mate behind the
        // carrier never wins over open space — clicking forward with nobody
        // ahead plays a through-ball toward the cursor instead of a blind
        // back-pass across the press.
        const clickAng = Math.atan2(input.mouse.clickY - ctrl.y, input.mouse.clickX - ctrl.x);
        const clickDx = Math.cos(clickAng);
        const clickDy = Math.sin(clickAng);
        let bestMate = null;
        let bestDiff = Infinity;
        for (const m of mates) {
          const dx = m.x - ctrl.x;
          const dy = m.y - ctrl.y;
          const len = Math.hypot(dx, dy) || 1;
          const dot = (dx / len) * clickDx + (dy / len) * clickDy;
          if (dot <= 0.2) continue; // behind the carrier: not a receiver
          const ma = Math.atan2(dy, dx);
          let diff = Math.abs(ma - clickAng);
          if (diff > Math.PI) diff = Math.PI * 2 - diff;
          diff -= m.role === 'FW' ? 0.15 : 0; // slight preference for the striker
          if (diff < bestDiff) {
            bestDiff = diff;
            bestMate = m;
          }
        }
        state.passTeam = 'home';
        if (bestMate) {
          const pa = Math.atan2(bestMate.y - ctrl.y, bestMate.x - ctrl.x);
          kick(ball, pa, PASS_SPEED, 0, ctrl);
        } else {
          // Through-ball into the space the player pointed at.
          kick(ball, clickAng, PASS_SPEED, 0, ctrl);
        }
        playKick(0.7);
      } else if (input.pressed(' ')) {
        // Shoot at the opponent goal; aim slightly toward the cursor's height.
        const gy = PITCH.y + PITCH.h / 2 + clamp((input.mouse.y - (PITCH.y + PITCH.h / 2)) * 0.4, -50, 50);
        const sa = Math.atan2(gy - ctrl.y, PITCH.x + PITCH.w - ctrl.x);
        state.stats.shotsHome += 1;
        state.passTeam = null;
        kick(ball, sa, SHOT_SPEED, AFTERTOUCH, ctrl);
        ball.curveDir = 0;
        playKick(1);
      }
    }
  }

  // AI for everyone except the controlled player.
  const ctxAI = { ball, carrier, rng };
  for (const p of state.playersHome) {
    if (p === ctrl) continue;
    updateAI(p, dt, { ...ctxAI, mates: state.playersHome, foes: state.playersAway });
  }
  for (const p of state.playersAway) {
    updateAI(p, dt, { ...ctxAI, mates: state.playersAway, foes: state.playersHome });
  }

  // Possession clock.
  if (ball.carrier) {
    if (ball.carrier.team === 'home') state.stats.possHome += dt;
    else state.stats.possAway += dt;
  }

  // Ball physics + goals + pickups.
  const result = updateBall(ball, dt, allPlayers());
  if (result === 'goal-home') onGoal('home');
  else if (result === 'goal-away') onGoal('away');
  else if (result === 'picked' && state.passTeam) {
    // A pass only counts when a teammate collects it first; an opponent
    // picking it up ends the pass attempt without counting it.
    if (ball.carrier && ball.carrier.team === state.passTeam) {
      if (state.passTeam === 'home') state.stats.passesHome += 1;
      else state.stats.passesAway += 1;
    }
    state.passTeam = null;
  }

  // Simple away AI shooting: when an away carrier gets close, shoot.
  const awayCarrier = ball.carrier && ball.carrier.team === 'away' ? ball.carrier : null;
  if (awayCarrier && awayCarrier.x < PITCH.x + 320 && rng() < dt * 0.55) {
    const gy = PITCH.y + PITCH.h / 2 + (rng() - 0.5) * 90;
    const sa = Math.atan2(gy - awayCarrier.y, PITCH.x - awayCarrier.x);
    state.stats.shotsAway += 1;
    kick(ball, sa, SHOT_SPEED * 0.92, 0, awayCarrier);
    playKick(0.9);
  }

  input.endFrame();
}

function restartMatch() {
  state.phase = 'title';
  state.clock = 0;
  state.score = { home: 0, away: 0 };
  state.scorers = [];
  state.stats = { shotsHome: 0, shotsAway: 0, passesHome: 0, passesAway: 0, possHome: 0, possAway: 0, possHomePct: 50, possAwayPct: 50 };
  placeFormation(state.playersHome, true);
  placeFormation(state.playersAway, false);
  state.playersHome[4].x = PITCH.x + PITCH.w / 2 - 24;
  state.playersHome[4].y = PITCH.y + PITCH.h / 2;
  state.playersAway[4].x = PITCH.x + PITCH.w / 2 + 60;
  state.playersAway[4].y = PITCH.y + PITCH.h / 2;
  giveBall(state.ball, state.playersHome[4]);
  state.controlled = state.playersHome[4];
  state.passTeam = null;
}

function render() {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawStadium(ctx, state.crowd, state.time);
  drawPitch(ctx);
  drawGoals(ctx);
  drawEntities(ctx, state);
  drawHUD(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'halftime') drawHalftime(ctx, state);
  else if (state.phase === 'goal') drawGoalBanner(ctx, state);
  else if (state.phase === 'fulltime') drawFulltime(ctx, state);
  else if (state.phase === 'paused') drawPause(ctx);
  if (state.phase === 'play') drawHint(ctx, state);
}

// Fixed timestep so a seeded run is reproducible.
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!state.shotMode) {
    acc += dt;
    while (acc >= STEP) {
      update(STEP);
      acc -= STEP;
    }
  } else {
    // Screenshot mode: freeze the staged state exactly as shots.js set it.
    // Time and crowd do not advance, so the wave, confetti and the blinking
    // prompt stay at their staged values instead of ageing out.
  }
  render();
  requestAnimationFrame(frame);
}

// Expose a tiny handle for the playtest harness.
window.__harbour = { state, restartMatch };
requestAnimationFrame(frame);
