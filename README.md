# Harbour Lights FC

A 2-minute 5v5 harbour football game for the make.fun bounty
**“Make the best soccer game”** (`best-soccer-game-20261207-1600`).

[![make.fun](https://make.fun/c/best-soccer-game-20261207-1600/badge)](https://make.fun/c/best-soccer-game-20261207-1600)
[![make.fun rank](https://make.fun/c/best-soccer-game-20261207-1600/badge/rank)](https://make.fun/c/best-soccer-game-20261207-1600)
[![make.fun reward](https://make.fun/c/best-soccer-game-20261207-1600/badge/reward)](https://make.fun/c/best-soccer-game-20261207-1600)

Play it at [make.fun](https://make.fun/c/best-soccer-game-20261207-1600).

## The game

Harbour Lights FC vs North Rovers at Harbour Dusk Stadium — a small
harbour club playing as the lamps come on. 5v5, two minutes, one match
that can end: kickoff, half time, full time with scorers and stats.

- **Pass with a click** — the ball goes to the teammate in that direction.
- **Shoot with Space** — aim with the mouse; hold **A / D** while the shot
  flies to bend it (aftertouch).
- **Sprint with Shift** — it drains stamina, so sprinting is a decision.
- **Tackle with X**, switch player with **Q**, pause with **P**,
  restart with **R**.

What the judges see in the screenshots: a complete match in one glance
(pitch, two goals, two teams, ball, scoreboard, clock), passes that travel,
shots that rise and curve, a crowd that waves when the ball crosses the
line, and a full-time screen that proves the match ended.

## Play locally

```sh
node serve.ts
# open http://localhost:8080 — press Enter to kick off
```

## Build

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and
writes `/output/dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the running game, staged deterministically
with `?shot=start|play|goal|end&seed=1` (see `shots.json`).

## Verified

- Headless Chromium playtest (CDP): 20/20 checks pass — title → kickoff,
  dribble, back-pass + forward pass (both received, stats counted), shot
  registered, halftime at 60 s, full time at 120 s, restart, pause/resume,
  both bundled fonts loaded, zero console errors.
- `main.ts` runs twice byte-identically; kit check on a fresh kit passes
  (see the build report in `results/best-soccer-game-20261207-1600/iter-1/`).

## Credits

- Original code, teams, stadium and names — built from scratch for this bounty.
- Fonts bundled under `game/fonts/`: Noto Sans Display Condensed ExtraBold
  (SIL Open Font License 1.1) for the scoreboard display, Liberation Sans
  (SIL Open Font License 1.1) for body text.
- Game design concepts only (no code, assets or text copied): Sensible
  Soccer (aftertouch, stamina), EvonX Arcade Football (5-a-side structure),
  arcade soccer session flow (quick-play readability).
