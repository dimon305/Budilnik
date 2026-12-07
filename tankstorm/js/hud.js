import { state, getBest } from './game.js';

const el = {};

export function initHud() {
  el.health = document.getElementById('hud-health');
  el.wave = document.getElementById('hud-wave');
  el.score = document.getElementById('hud-score');
  el.kills = document.getElementById('hud-kills');
  el.banner = document.getElementById('banner');
  el.vignette = document.getElementById('vignette');
  el.overlay = document.getElementById('overlay');
  el.title = document.getElementById('overlay-title');
  el.sub = document.getElementById('overlay-sub');
  el.stats = document.getElementById('overlay-stats');
  el.hint = document.getElementById('overlay-hint');
  el.btn = document.getElementById('overlay-btn');
}

export function updateHud(player) {
  let hearts = '';
  for (let i = 0; i < player.maxHealth; i++) {
    hearts += i < player.health ? '▮' : '▯';
  }
  el.health.textContent = hearts;
  el.health.style.color = player.health <= 2 ? '#ff8070' : '#9fe07a';

  el.wave.textContent = state.waveCleared
    ? `ВОЛНА ${state.wave} ЗАЧИЩЕНА`
    : `ВОЛНА ${Math.max(1, state.wave)}`;
  el.score.textContent = String(state.score);
  el.kills.textContent = `Уничтожено: ${state.kills}`;
}

let bannerTimer = null;

export function showBanner(text, sub = '') {
  el.banner.innerHTML = `${text}<small>${sub}</small>`;
  el.banner.classList.add('show');
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.banner.classList.remove('show'), 2200);
}

export function flashDamage() {
  el.vignette.classList.add('show');
  setTimeout(() => el.vignette.classList.remove('show'), 320);
}

export function showMenu() {
  state.phase = 'menu';
  el.overlay.classList.remove('hidden');
  el.title.textContent = 'ТАНКОВЫЙ ШТОРМ';
  el.sub.textContent = 'Пустынный сектор · удержи позицию';
  const best = getBest();
  el.stats.textContent = best > 0 ? `Рекорд: ${best}` : '';
  el.hint.innerHTML =
    'Левая половина экрана — джойстик хода.<br>' +
    'Правая — джойстик башни, танк стреляет сам.<br>' +
    'На ПК: WASD + мышь, ЛКМ или пробел — огонь.<br>' +
    'Зелёные ящики чинят танк.';
  el.btn.textContent = 'В БОЙ';
}

export function showGameOver() {
  state.phase = 'gameover';
  el.overlay.classList.remove('hidden');
  el.title.textContent = 'ТАНК ПОДБИТ';
  el.sub.textContent = 'Сектор потерян…';
  const best = getBest();
  const recordLine = state.score >= best && state.score > 0 ? ' 🏆 НОВЫЙ РЕКОРД!' : '';
  el.stats.innerHTML =
    `Очки: ${state.score}${recordLine}<br>` +
    `Волна: ${state.wave}<br>` +
    `Уничтожено танков: ${state.kills}<br>` +
    `Рекорд: ${best}`;
  el.hint.textContent = 'Экипаж ждал подкрепления. В следующий раз удержись дольше!';
  el.btn.textContent = 'ЕЩЁ РАЗ';
}

export function hideOverlay() {
  el.overlay.classList.add('hidden');
}

export function onOverlayButton(handler) {
  el.btn.addEventListener('click', handler);
}
