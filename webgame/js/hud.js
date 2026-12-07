import { state, Config, getBest } from './game.js';

const el = {
  score: null,
  combo: null,
  shield: null,
  speed: null,
  overlay: null,
  title: null,
  sub: null,
  stats: null,
  hint: null,
  btn: null,
  boost: null,
};

export function initHud(ids) {
  el.score = document.getElementById(ids.score);
  el.combo = document.getElementById(ids.combo);
  el.shield = document.getElementById(ids.shield);
  el.speed = document.getElementById(ids.speed);
  el.overlay = document.getElementById(ids.overlay);
  el.title = document.getElementById(ids.title);
  el.sub = document.getElementById(ids.sub);
  el.stats = document.getElementById(ids.stats);
  el.hint = document.getElementById(ids.hint);
  el.btn = document.getElementById(ids.btn);
  el.boost = ids.boost ? document.getElementById(ids.boost) : null;
}

export function updateHud() {
  el.score.textContent = String(state.score);

  if (state.combo >= 2) {
    el.combo.textContent = `КОМБО ×${state.combo}`;
  } else {
    el.combo.textContent = '';
  }

  let hearts = '';
  for (let i = 0; i < Config.shieldMax; i++) {
    hearts += i < state.shield ? '◆' : '◇';
  }
  el.shield.textContent = hearts;
  el.shield.style.color = state.shield <= 1 ? '#ff8090' : '#9fd8ff';

  el.speed.textContent = state.boost ? 'BOOST ×1.9' : `СКОРОСТЬ ${Math.round(state.speed / Config.baseSpeed * 10) / 10}×`;
}

export function showMenu() {
  state.phase = 'menu';
  el.overlay.classList.remove('hidden');
  el.title.textContent = 'ЗВЁЗДНЫЙ ПАТРУЛЬ';
  el.sub.textContent = 'Астероидное поле · сектор 7';
  const best = getBest();
  el.stats.textContent = best > 0 ? `Рекорд: ${best}` : '';
  el.hint.innerHTML = 'Веди пальцем — корабль летит следом.<br>Огонь автоматический. Буст — кнопка справа снизу.<br>Фиолетовые кристаллы дают больше очков!';
  el.btn.textContent = 'СТАРТ';
  if (el.boost) el.boost.classList.add('hidden');
}

export function showGameOver() {
  state.phase = 'gameover';
  el.overlay.classList.remove('hidden');
  el.title.textContent = 'КОРАБЛЬ ПОТЕРЯН';
  el.sub.textContent = 'Сектор 7 зачищен не до конца…';
  const best = getBest();
  const recordLine = state.score >= best && state.score > 0 ? ' 🏆 НОВЫЙ РЕКОРД!' : '';
  el.stats.innerHTML =
    `Очки: ${state.score}${recordLine}<br>` +
    `Уничтожено: ${state.kills}<br>` +
    `Лучшее комбо: ×${state.bestCombo}<br>` +
    `Рекорд: ${best}`;
  el.hint.textContent = 'Космос ждёт возвращения, пилот.';
  el.btn.textContent = 'ЕЩЁ РАЗ';
  if (el.boost) el.boost.classList.add('hidden');
}

export function hideOverlay() {
  el.overlay.classList.add('hidden');
  if (el.boost) el.boost.classList.remove('hidden');
}

export function onOverlayButton(handler) {
  el.btn.addEventListener('click', handler);
}
