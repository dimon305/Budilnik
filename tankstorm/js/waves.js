import { buildWaveComposition, maxAliveEnemies, state } from './config.js';
import { addScore } from './score.js';
import { applyToSpawnInterval, applyToAliveLimit } from './missions.js';

export const BETWEEN_WAVES_TIME = 3.2;
const SPAWN_INTERVAL_BASE = 1.5;

export function resetWaves() {
  state.wave = 0;
  state.waveCleared = false;
  state.betweenTimer = 0;
  state.waveQueue = [];
  state.spawnTimer = 0;
  state.bossAlive = false;
}

export function startWave(n) {
  state.wave = n;
  state.waveCleared = false;
  state.waveQueue = buildWaveComposition(n);
  state.spawnTimer = 0.6;
  state.bossAlive = state.waveQueue.indexOf('boss') !== -1;
}

export function waveEnemyCount(n) {
  return buildWaveComposition(n).length;
}

export function updateWaves(dt, spawnFn, aliveCount) {
  const events = [];

  if (state.waveCleared) {
    state.betweenTimer -= dt;
    if (state.betweenTimer <= 0) {
      startWave(state.wave + 1);
      events.push({ type: 'wave-start', wave: state.wave });
      if (state.bossAlive) {
        events.push({ type: 'boss', wave: state.wave });
      }
    }
    return events;
  }

  if (state.waveQueue.length > 0) {
    state.spawnTimer -= dt;
    const aliveLimit = applyToAliveLimit(maxAliveEnemies(state.wave));
    if (state.spawnTimer <= 0 && aliveCount < aliveLimit) {
      const typeId = state.waveQueue.shift();
      spawnFn(typeId, state.wave);
      const base = Math.max(0.55, SPAWN_INTERVAL_BASE - state.wave * 0.06);
      state.spawnTimer = applyToSpawnInterval(base);
    }
    return events;
  }

  if (aliveCount <= 0) {
    state.waveCleared = true;
    state.betweenTimer = BETWEEN_WAVES_TIME;
    const bonus = 100 * state.wave;
    addScore(bonus);
    events.push({ type: 'cleared', wave: state.wave, bonus });
  }

  return events;
}

export function remainingInWave() {
  return state.waveQueue.length;
}
