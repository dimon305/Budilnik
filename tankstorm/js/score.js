import { state } from './config.js';

export function addScore(points) {
  state.score += Math.round(points);
}

export function registerKill(baseScore) {
  state.kills += 1;

  if (state.comboTimer > 0) {
    state.combo += 1;
  } else {
    state.combo = 1;
  }
  state.comboTimer = state.comboWindow;
  state.bestCombo = Math.max(state.bestCombo, state.combo);

  const mult = Math.min(1 + (state.combo - 1) * 0.25, 3);
  addScore(baseScore * mult);
}

export function updateCombo(dt) {
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
      state.comboTimer = 0;
    }
  }
}

export function resetScore() {
  state.score = 0;
  state.kills = 0;
  state.combo = 0;
  state.comboTimer = 0;
  state.bestCombo = 0;
}
