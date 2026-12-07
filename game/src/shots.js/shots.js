// Deterministic staged states for screenshots (?shot=start|play|goal|end&seed=N).
// Each shot sets the whole match state explicitly — no input, no randomness
// beyond the fixed seed — so a re-shoot reproduces the same frame.
import { PITCH, MATCH_SECONDS } from './config.js';
import { placeFormation } from './players.js';
import { giveBall, kick } from './ball.js';
import { celebrate } from './crowd.js';

function setScore(state, home, away) {
  state.score.home = home;
  state.score.away = away;
}

export function applyShot(state, shot, rng) {
  const { playersHome, playersAway, ball, crowd } = state;
  placeFormation(playersHome, true);
  placeFormation(playersAway, false);

  if (shot === 'start') {
    // Cover: kickoff. Every C1 element visible — pitch, two goals, two teams,
    // ball at the centre spot, scoreboard 0–0, clock 00:00.
    state.phase = 'title';
    state.clock = 0;
    setScore(state, 0, 0);
    state.scorers = [];
    giveBall(ball, playersHome[4]); // home striker takes the kickoff
    ball.x = PITCH.x + PITCH.w / 2;
    ball.y = PITCH.y + PITCH.h / 2;
    // The striker stands at the centre spot with the ball, facing the
    // away striker — the kickoff itself must read in the cover.
    playersHome[4].x = PITCH.x + PITCH.w / 2 - 24;
    playersHome[4].y = PITCH.y + PITCH.h / 2;
    playersAway[4].x = PITCH.x + PITCH.w / 2 + 60;
    playersAway[4].y = PITCH.y + PITCH.h / 2;
    state.controlled = playersHome[4];
    return;
  }

  if (shot === 'play') {
    // Build-up: a curved through-pass is travelling from midfield to the
    // striker, with its arc trail visible. Clock 00:47, still 0–0.
    state.phase = 'play';
    state.clock = 47;
    setScore(state, 0, 0);
    state.scorers = [];
    // Spread the teams up the pitch, as if a move is building.
    playersHome[3].x = PITCH.x + PITCH.w * 0.52;
    playersHome[3].y = PITCH.y + PITCH.h * 0.62;
    playersHome[4].x = PITCH.x + PITCH.w * 0.8;
    playersHome[4].y = PITCH.y + PITCH.h * 0.38;
    playersAway[3].x = PITCH.x + PITCH.w * 0.62;
    playersAway[3].y = PITCH.y + PITCH.h * 0.5;
    playersAway[4].x = PITCH.x + PITCH.w * 0.74;
    playersAway[4].y = PITCH.y + PITCH.h * 0.62;
    // The pass: from the midfielder, curving toward the striker.
    ball.x = playersHome[3].x;
    ball.y = playersHome[3].y;
    ball.carrier = null;
    ball.loose = true;
    kick(ball, -0.5, 560, 420);
    ball.curveDir = 1;
    // Nudge the ball a step ahead of the passer so the passer stays visible
    // behind it instead of being covered by the ball.
    ball.x += 26;
    ball.y -= 14;
    ball.trail = [];
    for (let i = 0; i < 18; i++) {
      ball.trail.push({ x: ball.x - i * 9, y: ball.y + i * 3.2 });
    }
    state.controlled = playersHome[4];
    return;
  }

  if (shot === 'goal') {
    // Goal moment: the ball has just crossed the right goal line, the crowd
    // is mid-wave, confetti is falling, GOAL! is on the board. 1–0, 01:12.
    state.phase = 'goal';
    state.clock = 72;
    state.goalT = 0.6;
    setScore(state, 1, 0);
    state.scorers = [{ team: 'home', name: 'Mara', minute: 72 }];
    ball.x = PITCH.x + PITCH.w + 14;
    ball.y = PITCH.y + PITCH.h / 2 - 10;
    ball.vx = 0;
    ball.vy = 0;
    ball.carrier = null;
    ball.loose = false;
    ball.trail = [];
    for (let i = 0; i < 12; i++) {
      ball.trail.push({ x: ball.x - i * 16, y: ball.y + i * 2 });
    }
    playersHome[4].x = PITCH.x + PITCH.w * 0.86;
    playersHome[4].y = PITCH.y + PITCH.h / 2 - 60;
    celebrate(crowd, rng);
    crowd.waveT = 0.6;
    // Scatter the confetti mid-flight over the pitch (not just at the top),
    // so the celebration reads in a frozen frame.
    for (const c of crowd.confetti) {
      c.y = 150 + ((c.y * 7 + c.x) % 330);
    }
    state.controlled = playersHome[4];
    return;
  }

  if (shot === 'end') {
    // Full time: the final whistle has gone, 2–1, stats panel on screen.
    state.phase = 'fulltime';
    state.clock = MATCH_SECONDS;
    setScore(state, 2, 1);
    state.scorers = [
      { team: 'home', name: 'Mara', minute: 34 },
      { team: 'away', name: 'Sven', minute: 58 },
      { team: 'home', name: 'Ilya', minute: 105 },
    ];
    state.stats.shotsHome = 9;
    state.stats.shotsAway = 6;
    state.stats.passesHome = 41;
    state.stats.passesAway = 33;
    state.stats.possHomePct = 58;
    state.stats.possAwayPct = 42;
    giveBall(ball, playersHome[4]);
    ball.x = PITCH.x + PITCH.w / 2;
    ball.y = PITCH.y + PITCH.h / 2;
    state.controlled = playersHome[4];
    return;
  }

  // Unknown shot: fall back to the kickoff cover.
  applyShot(state, 'start', rng);
}
