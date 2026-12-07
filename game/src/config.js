// Harbour Lights FC — config: dimensions, palette, tuning.
// All numbers here are the single source of truth for pitch geometry and feel.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const HUD_H = 64;

// Pitch rectangle (crowd stands fill the stadium around it).
export const PITCH = { x: 90, y: 112, w: 1100, h: 516 };
export const GOAL_DEPTH = 24;
export const GOAL_MOUTH = 132; // height of the goal mouth opening

// Palette — harbour dusk, one identity across every screen.
export const PALETTE = {
  pitchA: '#1E5B34',
  pitchB: '#236B3C',
  line: '#F2EDE3',
  amber: '#E8A33D',
  salt: '#F2EDE3',
  sea: '#0F3A3E',
  seaLight: '#155055',
  homeKit: '#E8A33D', // Harbour Lights FC — amber
  homeTrim: '#1E5B34',
  awayKit: '#0F3A3E', // North Rovers — deep teal
  awayTrim: '#F2EDE3',
  ball: '#FFFFFF',
  hudBg: '#101010',
  hudAmber: '#E8A33D',
  grassEdge: '#143D24',
};

// Teams.
export const TEAMS = {
  home: { key: 'home', name: 'HARBOUR LIGHTS', short: 'HFC', kit: PALETTE.homeKit, trim: PALETTE.homeTrim },
  away: { key: 'away', name: 'NORTH ROVERS', short: 'NVR', kit: PALETTE.awayKit, trim: PALETTE.awayTrim },
};

// Match structure: a 2-minute match (120 s), halftime at 60 s.
export const MATCH_SECONDS = 120;
export const HALF_SECONDS = 60;
export const HALFTIME_PAUSE = 3.0; // seconds the half-time card shows
export const GOAL_PAUSE = 2.4; // seconds the GOAL! celebration freezes play

// Movement + ball physics (px, seconds).
export const PLAYER_R = 13;
export const BALL_R = 9;
export const RUN_SPEED = 232;
export const SPRINT_SPEED = 332;
export const SPRINT_DRAIN = 26; // stamina per second while sprinting (~4 s of sprint per full bar)
export const SPRINT_REGEN = 13; // stamina per second while not sprinting (~8 s to refill)
export const OPPONENT_SPEED = 0.92; // opponents run slightly slower than the player
export const KEEPER_SPEED = 250;
export const PASS_SPEED = 560;
export const SHOT_SPEED = 720;
export const BALL_FRICTION = 0.55; // ball speed decays by this fraction per second
export const BALL_STOP = 12; // below this speed the ball is treated as stopped
export const DRIBBLE_OFFSET = 20; // ball sits this far ahead of its carrier
export const TACKLE_RANGE = 26;
export const TACKLE_COOLDOWN = 1.2;
export const TACKLE_SUCCESS = 0.68;
export const AFTERTOUCH = 420; // lateral accel (px/s^2) while curving a shot
export const SHOT_CURVE_WINDOW = 0.9; // seconds after a shot during which curve applies

// Seeded defaults.
export const DEFAULT_SEED = 1;
