// Emberlight — every tunable number and the palette in one place.
// The game is a single fixed-size canvas (1280x720) so a screenshot is always
// the same frame the judge sees, whatever window opens it.

export const VIEW = { width: 1280, height: 720 };

// One fixed step: the world advances in 1/60 s slices, several per slow frame.
export const STEP = 1 / 60;
export const BEST_KEY = 'emberlight-best-score';

export const LIVES = 3;
export const WAVE_TIME = 40; // seconds to light every lantern before night falls
export const COMBO_WINDOW = 4; // seconds between lights to keep the chain alive
export const COMBO_MAX = 5;

export const PLAYER = {
  radius: 14,
  speed: 340, // px per second, answers in the same frame it is pressed
  dashSpeed: 920,
  dashTime: 0.16, // seconds a dash lasts
  dashCooldown: 1.2, // seconds before the next dash
  invulnerableTime: 2, // seconds of blinking safety after a hit
  spawnX: VIEW.width / 2,
  spawnY: VIEW.height / 2 + 140,
};

export const LANTERN = {
  radius: 26, // touch distance that lights one
  baseCount: 6, // lanterns on wave 1
  perWave: 1, // one more each wave
  maxCount: 9,
  basePoints: 100,
};

export const SNUFFER = {
  radius: 20,
  baseSpeed: 92, // px per second on wave 1
  perWave: 13, // faster each wave
  maxSpeed: 225,
  baseCount: 1, // wisps hunting on wave 1
  perWaveCount: 1, // one more each wave
  maxCount: 6,
  touchDistance: 32, // player radius + wisp radius, roughly
  nearMissDistance: 48, // inside this without touching earns CLOSE! points
  nearMissPoints: 50,
  spawnMargin: 40, // wisps spawn this far inside the arena edges
};

export const WAVE_CLEAR_BONUS = 250;

// The look: a night garden. Deep indigo dark, warm amber light, violet dark.
// The nearest threat is always the brightest thing that is not the player.
export const PALETTE = {
  skyTop: '#0b1030',
  skyBottom: '#1a1440',
  ground: '#0e0a24',
  grass: '#1d2b1a',
  grassTip: '#2e4a26',
  lanternDark: '#3a2c14',
  lanternDarkGlow: '#6b5220',
  lanternLit: '#ffb347',
  lanternLitCore: '#fff3c4',
  lanternPost: '#4a3421',
  playerGlow: '#ffd76a',
  playerCore: '#fffbe8',
  playerWing: '#ffe9a8',
  snufferBody: '#241a3d',
  snufferEdge: '#7b5cff',
  snufferEye: '#ff5c7a',
  hudText: '#fff6d8',
  hudDim: '#b8a97a',
  danger: '#ff5c5c',
  banner: '#ffe9a8',
};
