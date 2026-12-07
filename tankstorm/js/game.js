export const Config = {
  arenaHalf: 40,
  playerMaxHealth: 5,
  playerMaxSpeed: 11,
  playerFireRate: 0.85,
  playerShellSpeed: 44,
  playerTurnRate: 2.0,
  turretTurnRate: 3.2,
  enemyShellSpeed: 26,
  enemyRange: 24,
  enemyRadius: 1.8,
  shellLife: 2.6,
};

export const state = {
  phase: 'menu',
  score: 0,
  kills: 0,
  wave: 0,
  waveRemaining: 0,
  spawnTimer: 0,
  waveCleared: false,
  betweenTimer: 0,
  shake: 0,
  time: 0,
};

export function resetState() {
  state.phase = 'playing';
  state.score = 0;
  state.kills = 0;
  state.wave = 0;
  state.waveRemaining = 0;
  state.spawnTimer = 0;
  state.waveCleared = false;
  state.betweenTimer = 0;
  state.shake = 0;
  state.time = 0;
}

function maxAlive(wave) {
  return Math.min(3 + wave, 8);
}

export function startWave(n) {
  state.wave = n;
  state.waveRemaining = 2 + n;
  state.spawnTimer = 0.8;
  state.waveCleared = false;
  state.phase = 'playing';
}

export function updateWaves(dt, spawnEnemy, aliveCount) {
  if (state.phase !== 'playing') return null;

  if (state.waveRemaining > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0 && aliveCount < maxAlive(state.wave)) {
      spawnEnemy();
      state.waveRemaining -= 1;
      state.spawnTimer = 1.1;
    }
    return null;
  }

  if (aliveCount === 0 && !state.waveCleared) {
    state.waveCleared = true;
    state.betweenTimer = 3.2;
    state.score += 100 * state.wave;
    return 'cleared';
  }

  if (state.waveCleared) {
    state.betweenTimer -= dt;
    if (state.betweenTimer <= 0) {
      startWave(state.wave + 1);
      return 'wave-start';
    }
  }

  return null;
}

export function addScore(points) {
  state.score += points;
}

export function registerKill(points) {
  state.kills += 1;
  state.score += points;
}

const BEST_KEY = 'tank-storm-best';

export function getBest() {
  return Number(localStorage.getItem(BEST_KEY) || 0);
}

export function saveBest() {
  if (state.score > getBest()) {
    localStorage.setItem(BEST_KEY, String(state.score));
  }
}
