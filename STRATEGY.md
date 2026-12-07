# STRATEGY — Harbour Lights FC (iter-1)

Bounty: best-soccer-game-20261207-1600 — $100, Top 50, blind rounds.
Direction Note: results/best-soccer-game-20261207-1600/direction-note-iter1.md
(sha256 6b9a047da863ab72050ded7c8e5b211e975119127394129236bb8744d3b7f0ec).
UUD sha prefix 5afef2c7. Verifier research: PASS, MAJOR 0, MINOR 6 (all six
fixed in the DN and followed here).

## What this entry is

A complete 5v5 football match that ends: kickoff → half time → full time
with scorers and stats. One visual identity (harbour dusk: deep green
pitch, amber lamps, salt-white lines, teal away kit). The judge never plays
the game — it reads four screenshots and the source outline — so every
mechanism is built to be SEEN: the cover shows all seven C1 elements in one
glance, the build-up shot shows a curving pass with its trail, the goal
shot shows the ball over the line with a waving crowd and confetti, and the
full-time shot proves the match ended.

## Hypotheses implemented (DN H1–H5, all in this one build)

- H1 — C1 cover completeness: kickoff cover, 7/7 elements (pitch, 2 goals,
  2 teams, ball, scoreboard, clock) readable in 5 seconds at 768×480.
- H2 — Passing / pressing / stamina: click-to-pass toward the cursor,
  tackle (X), player switch (Q), sprint (Shift) draining a visible stamina
  bar; AI presses the carrier and holds shape.
- H3 — Feel: shots rise and curve (aftertouch with A/D), crowd wave +
  confetti + “GOAL!” banner, scoreboard updates.
- H4 — Aftertouch: steering a shot mid-flight bends the ball; the curved
  trail is drawn so the bend is visible in a still screenshot.
- H5 — Match structure: running clock, half-time card, full-time screen
  with scorers (minute) and stats (shots, passes, possession with bars).

## What was deliberately dropped

- Hero / special powers (EvonX concept) — C4 forbids copying commercial
  games and C2 wants depth from passing/pressing/shooting/stamina instead.
- 11v11 (Sensible Soccer) — 5v5 fits the 5-hour build window and stays
  readable in a 768×480 contact-sheet cover.
- Sound assets — WebAudio synth only (whistle, kick, cheer); no audio files.
- Network / multiplayer / mobile layout — desktop browser, keyboard +
  mouse, static files only, per the bounty rules.

## Files (one job per file, named for its function)

- game/index.html — canvas page, bundled @font-face fonts.
- game/src/config.js — dimensions, palette, tuning (single source of truth).
- game/src/random.js — seeded RNG (mulberry32); no Math.random in logic.
- game/src/audio.js — WebAudio synth (whistle/kick/cheer).
- game/src/input.js — keyboard + mouse.
- game/src/players.js — formation, stamina, controlled player, AI.
- game/src/ball.js — physics, dribble, pass, shot + aftertouch, tackle, goals.
- game/src/crowd.js — stands, wave, confetti, floodlights.
- game/src/render.js — stadium, pitch, players, ball, HUD, all screens.
- game/src/shots.js — deterministic ?shot= states for screenshots.
- game/src/main.js — loop + match state machine.
- game/fonts/ — display.ttf (Noto Sans Display Condensed ExtraBold, OFL),
  body.ttf / body-bold.ttf (Liberation Sans, OFL).
- main.ts — hand-in: copies game/ + screenshots/ to /output, dossier.json.
- vendor/makefun-game.ts — kit library, copied unchanged.

## Determinism

Seeded RNG everywhere; `?seed=N` reproduces kickoff, crowd and AI jitter.
`main.ts` runs twice byte-identically (verified in the build report).

## Fixes found by the headless playtest (all in iter-1, before commit)

- Kickoff started at the striker's formation spot, not the centre spot —
  fixed: the kickoff taker now stands at the centre spot in init, kickoff
  and restart.
- A defender standing on the passer stole every pass before it left his
  foot — fixed: 0.12 s kick grace (only the kicking team may pick up) and
  the kicker may not re-pick his own kick until the ball is 40 px away.
- Clicking forward with no teammate ahead used to send a blind back-pass —
  fixed: it now plays a through-ball toward the cursor.
- The shot trail was drawn over players and hid the passer — fixed: the
  trail draws first, then players, then the ball; confetti draws last so
  the pitch cannot cover it.
- The goal banner text fought the centre-circle markings — fixed: a dark
  pill sits behind the banner.
- The title veil hid the kickoff — fixed: lighter veil (0.55) so the cover
  still sells the match.

## Exclusion list (deliberate)

No starter/house-game code, assets or text; no copied winner code; no
third-party library (vanilla canvas + WebAudio only); no emoji icons;
no internal labels (“iter”, “prototype”) in the player UI.
