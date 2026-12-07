export const Config = {
  shipZ: 8,
  cameraZ: 16,
  fieldHalfWidth: 9,
  fieldHalfHeight: 5,
  spawnZ: -220,
  killZ: 22,
  baseSpeed: 34,
  boostFactor: 1.9,
  fireInterval: 0.22,
  laserSpeed: 120,
  shieldMax: 3,
  invulnTime: 1.6,
  maxAsteroids: 26,
};

export const state = {
  phase: 'menu',
  score: 0,
  combo: 0,
  bestCombo: 0,
  kills: 0,
  shield: Config.shieldMax,
  speed: Config.baseSpeed,
  boost: false,
  invuln: 0,
  fireTimer: 0,
  time: 0,
};

export function resetState() {
  state.phase = 'playing';
  state.score = 0;
  state.combo = 0;
  state.bestCombo = 0;
  state.kills = 0;
  state.shield = Config.shieldMax;
  state.speed = Config.baseSpeed;
  state.boost = false;
  state.invuln = 0;
  state.fireTimer = 0;
  state.time = 0;
}

export function addScore(points) {
  const mult = Math.min(1 + state.combo * 0.5, 4);
  state.score += Math.round(points * mult);
}

export function bumpCombo() {
  state.combo += 1;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
}

export function breakCombo() {
  state.combo = 0;
}

export function hitShip() {
  if (state.invuln > 0) return false;
  state.shield -= 1;
  state.invuln = Config.invulnTime;
  breakCombo();
  return true;
}

const BEST_KEY = 'star-patrol-best';

export function getBest() {
  return Number(localStorage.getItem(BEST_KEY) || 0);
}

export function saveBest() {
  if (state.score > getBest()) {
    localStorage.setItem(BEST_KEY, String(state.score));
  }
}
