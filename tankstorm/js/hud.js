import { state, Weapons, WEAPON_ORDER } from './config.js';
import { t } from './i18n.js';
import { WeaponState } from './weapons.js';
import { randomTip } from './tips.js';
import { bestiaryRows, weaponRows, pickupRows } from './bestiary.js';
import { top as leaderboardTop, rankMedal } from './leaderboard.js';

const el = {};

function q(id) {
  return document.getElementById(id);
}

export function initHud() {
  el.healthBar = q('health-bar');
  el.healthLabel = q('health-label');
  el.waveValue = q('wave-value');
  el.scoreValue = q('score-value');
  el.killsValue = q('kills-value');
  el.comboWrap = q('combo-wrap');
  el.comboValue = q('combo-value');
  el.comboBar = q('combo-bar');
  el.banner = q('banner');
  el.bannerTitle = q('banner-title');
  el.bannerSub = q('banner-sub');
  el.toasts = q('toasts');
  el.vignette = q('vignette');
  el.bossBar = q('boss-bar');
  el.bossFill = q('boss-fill');
  el.weaponBar = q('weapon-bar');
  el.weaponButtons = {};
  for (const id of WEAPON_ORDER) {
    el.weaponButtons[id] = q(`weapon-${id}`);
  }
  el.heatWrap = q('heat-wrap');
  el.heatFill = q('heat-fill');
  el.rocketAmmo = q('rocket-ammo');
  el.pauseBtn = q('pause-btn');
  el.overlay = q('overlay');
  el.overlayPanel = q('overlay-panel');
  el.overlayTitle = q('overlay-title');
  el.overlayBody = q('overlay-body');
  el.overlayStats = q('overlay-stats');
  el.hudRoot = q('hud');
}

export function setWeaponActive(id) {
  for (const key of Object.keys(el.weaponButtons || {})) {
    const btn = el.weaponButtons[key];
    if (!btn) continue;
    if (key === id) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  }
}

export function updateHud(player) {
  const healthPct = Math.max(0, player.health / player.maxHealth);
  el.healthBar.style.width = `${healthPct * 100}%`;
  el.healthBar.classList.toggle('low', healthPct <= 0.35);
  el.healthLabel.textContent = `${t('hp')}: ${Math.max(0, Math.ceil(player.health))}/${player.maxHealth}`;

  el.waveValue.textContent = state.wave;
  el.scoreValue.textContent = state.score;
  el.killsValue.textContent = state.kills;

  if (state.combo >= 2) {
    el.comboWrap.classList.add('visible');
    el.comboValue.textContent = `x${comboMultiplierText()}`;
    el.comboBar.style.width = `${(state.comboTimer / 4) * 100}%`;
  } else {
    el.comboWrap.classList.remove('visible');
  }

  if (WeaponState.overheated) {
    el.heatWrap.classList.add('overheated');
  } else {
    el.heatWrap.classList.remove('overheated');
  }
  el.heatFill.style.width = `${Math.min(100, WeaponState.heat * 100)}%`;

  el.rocketAmmo.textContent = `${t('weaponRocketsShort')} ${WeaponState.rocketAmmo}/${Weapons.rockets.ammoMax}`;

  if (WeaponState.overclockTimer > 0) {
    el.weaponBar.classList.add('overclocked');
  } else {
    el.weaponBar.classList.remove('overclocked');
  }
}

function comboMultiplierText() {
  const mult = Math.min(1 + (state.combo - 1) * 0.25, 3);
  return mult.toFixed(2).replace(/\.?0+$/, '');
}

let bannerTimer = null;

export function showBanner(text, sub = '', duration = 2.2) {
  el.bannerTitle.textContent = text;
  el.bannerSub.textContent = sub;
  el.banner.classList.add('visible');
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    el.banner.classList.remove('visible');
  }, duration * 1000);
}

export function hideBanner() {
  el.banner.classList.remove('visible');
  if (bannerTimer) clearTimeout(bannerTimer);
}

export function showToast(text, icon = '') {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${text}</span>`;
  el.toasts.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('visible'));
  setTimeout(() => {
    toast.classList.remove('visible');
    setTimeout(() => toast.remove(), 400);
  }, 2800);
  while (el.toasts.children.length > 3) {
    el.toasts.firstChild.remove();
  }
}

export function flashDamage() {
  el.vignette.classList.remove('flash');
  void el.vignette.offsetWidth;
  el.vignette.classList.add('flash');
}

let damageArrow = null;
let damageArrowTimer = null;

export function hudDamageDirection(angle) {
  if (!damageArrow) {
    damageArrow = document.createElement('div');
    damageArrow.id = 'damage-arrow';
    damageArrow.textContent = '⬆';
    el.hudRoot.appendChild(damageArrow);
  }
  const deg = (angle * 180) / Math.PI;
  damageArrow.style.transform = `translate(-50%, -50%) rotate(${deg}deg)`;
  damageArrow.classList.add('visible');
  if (damageArrowTimer) clearTimeout(damageArrowTimer);
  damageArrowTimer = setTimeout(() => {
    damageArrow.classList.remove('visible');
  }, 550);
}

export function setBossBar(visible, pct = 1) {
  if (visible) {
    el.bossBar.classList.add('visible');
    el.bossFill.style.width = `${Math.max(0, Math.min(1, pct)) * 100}%`;
  } else {
    el.bossBar.classList.remove('visible');
  }
}

export function showMenu() {
  showOverlay(t('title'), 'menu');
}

export function showGameOver(stats, isRecord) {
  showOverlay(t('gameOver'), 'gameover', { stats, isRecord });
}

export function showPause() {
  showOverlay(t('paused'), 'pause');
}

export function hideOverlay() {
  el.overlay.classList.remove('visible');
}

export function isOverlayVisible() {
  return el.overlay.classList.contains('visible');
}

function refreshMenuExtras() {
  const tip = document.getElementById('menu-tip');
  if (tip) tip.textContent = randomTip();
}

export function renderOverlayTexts(mode) {
  const buttons = el.overlayPanel.querySelectorAll('button[data-action]');
  for (const btn of buttons) {
    const action = btn.getAttribute('data-action');
    if (action === 'start' || action === 'restart' || action === 'again') btn.textContent = t(action === 'again' ? 'again' : action === 'restart' ? 'restart' : 'start');
    if (action === 'resume') btn.textContent = t('resume');
    if (action === 'toMenu') btn.textContent = t('toMenu');
    if (action === 'settings') btn.textContent = t('settings');
    if (action === 'help') btn.textContent = t('help');
    if (action === 'achievements') btn.textContent = t('achievements');
    if (action === 'back') btn.textContent = t('back');
  }
  if (mode === 'settings') {
    buildSettings(el.overlayBody);
  } else if (mode === 'help') {
    buildHelp(el.overlayBody);
  } else if (mode === 'achievements') {
    buildAchievementsList(el.overlayBody);
  } else if (mode === 'bestiary') {
    buildBestiaryPanel(el.overlayBody);
  } else if (mode === 'leaderboard') {
    buildLeaderboardPanel(el.overlayBody);
  } else if (mode === 'menu') {
    refreshMenuExtras();
  }
}

function overlayButton(action, key) {
  return `<button class="btn btn-primary" data-action="${action}">${t(key)}</button>`;
}

export function showOverlay(title, mode, data = {}) {
  el.overlayTitle.textContent = title;
  el.overlayStats.innerHTML = '';

  if (mode === 'menu') {
    el.overlayBody.innerHTML = `
      <p class="overlay-sub">${t('subtitle')}</p>
      <div class="overlay-buttons">
        ${overlayButton('start', 'start')}
        ${overlayButton('achievements', 'achievements')}
        ${overlayButton('bestiary', 'bestiary')}
        ${overlayButton('leaderboard', 'leaderboard')}
        ${overlayButton('settings', 'settings')}
        ${overlayButton('help', 'help')}
      </div>
      <div class="menu-best">${t('best')}: <b id="menu-best-value">0</b></div>
      <p class="menu-tip" id="menu-tip">${randomTip()}</p>
      <div class="hints">
        <p>${t('hint1')}</p>
        <p>${t('hint2')}</p>
        <p>${t('hint5')}</p>
      </div>
    `;
  } else if (mode === 'pause') {
    el.overlayBody.innerHTML = `
      <div class="overlay-buttons">
        ${overlayButton('resume', 'resume')}
        ${overlayButton('restart', 'restart')}
        ${overlayButton('settings', 'settings')}
        ${overlayButton('toMenu', 'toMenu')}
      </div>
    `;
  } else if (mode === 'gameover') {
    const s = data.stats || {};
    const recordLine = data.isRecord ? `<div class="record-line">${t('newRecord')}</div>` : '';
    const rankLine = data.lbRank && data.lbRank > 0 && data.lbRank <= 10
      ? `<div class="rank-line">${t('rank')}: ${data.lbRank}/10</div>` : '';
    const extraRows = (data.statRows || []).map((row) => `
      <div class="stat-row"><span>${t(row.labelKey)}</span><b>${row.value}</b></div>
    `).join('');
    el.overlayBody.innerHTML = `
      <p class="overlay-sub">${t('gameoverSub')}</p>
      ${recordLine}
      ${rankLine}
      <div class="overlay-buttons">
        ${overlayButton('again', 'again')}
        ${overlayButton('toMenu', 'toMenu')}
      </div>
      <div class="hints">
        <p>${t('hint3')}</p>
      </div>
    `;
    el.overlayStats.innerHTML = `
      <div class="stat-row"><span>${t('score')}</span><b>${s.score || 0}</b></div>
      <div class="stat-row"><span>${t('wave')}</span><b>${s.wave || 0}</b></div>
      <div class="stat-row"><span>${t('kills')}</span><b>${s.kills || 0}</b></div>
      <div class="stat-row"><span>${t('bestCombo')}</span><b>x${s.bestCombo || 0}</b></div>
      ${extraRows}
    `;
  }

  el.overlay.classList.add('visible');
  el.overlayPanel.setAttribute('data-mode', mode);
}

export function setOverlayStats(html) {
  el.overlayStats.innerHTML = html;
}

export function updateMenuBest(best) {
  const node = q('menu-best-value');
  if (node) node.textContent = best;
}

function buildSettings(container) {
  container.innerHTML = `
    <div class="settings-grid">
      <label class="setting-row">
        <span>${t('master')}</span>
        <input type="range" id="set-master" min="0" max="1" step="0.05">
      </label>
      <label class="setting-row">
        <span>${t('sfxVol')}</span>
        <input type="range" id="set-sfx" min="0" max="1" step="0.05">
      </label>
      <label class="setting-row">
        <span>${t('musicVol')}</span>
        <input type="range" id="set-music" min="0" max="1" step="0.05">
      </label>
      <div class="setting-row">
        <span>${t('quality')}</span>
        <button class="btn btn-small" id="set-quality"></button>
      </div>
      <label class="setting-row">
        <span>${t('sensAim')}</span>
        <input type="range" id="set-sens" min="0.5" max="2" step="0.1">
      </label>
      <label class="setting-row">
        <span>${t('stickSize')}</span>
        <input type="range" id="set-stick" min="0.7" max="1.5" step="0.05">
      </label>
      <div class="setting-row">
        <span>${t('cameraShake')}</span>
        <button class="btn btn-small" id="set-shake"></button>
      </div>
      <div class="setting-row">
        <span>${t('voice')}</span>
        <button class="btn btn-small" id="set-voice"></button>
      </div>
      <div class="setting-row">
        <span>${t('language')}</span>
        <button class="btn btn-small" id="set-lang"></button>
      </div>
    </div>
    <div class="overlay-buttons">
      <button class="btn btn-primary" data-action="back">${t('back')}</button>
    </div>
  `;
}

function buildHelp(container) {
  container.innerHTML = `
    <div class="help-list">
      <p>${t('hint1')}</p>
      <p>${t('hint2')}</p>
      <p>${t('hint3')}</p>
      <p>${t('hint4')}</p>
      <p>${t('hint5')}</p>
      <p>${t('hint6')}</p>
    </div>
    <div class="overlay-buttons">
      <button class="btn btn-primary" data-action="back">${t('back')}</button>
    </div>
  `;
}

function buildAchievementsList(container) {
  const items = [];
  for (let i = 0; i < ACHIEVEMENT_ITEMS.length; i++) {
    const item = ACHIEVEMENT_ITEMS[i];
    const unlocked = item.unlocked;
    items.push(`
      <div class="ach-row ${unlocked ? 'unlocked' : 'locked'}">
        <span class="ach-icon">${unlocked ? item.icon : '🔒'}</span>
        <span class="ach-text">
          <b>${item.name}</b>
          <small>${item.desc}</small>
        </span>
      </div>
    `);
  }
  container.innerHTML = `
    <div class="ach-list">${items.join('')}</div>
    <div class="overlay-buttons">
      <button class="btn btn-primary" data-action="back">${t('back')}</button>
    </div>
  `;
}

let ACHIEVEMENT_ITEMS = [];

export function setAchievementItems(items) {
  ACHIEVEMENT_ITEMS = items;
}

export function getOverlayMode() {
  return el.overlayPanel ? el.overlayPanel.getAttribute('data-mode') : 'menu';
}

export function bindWeaponButtons(handler) {
  for (const id of WEAPON_ORDER) {
    const btn = el.weaponButtons[id];
    if (!btn) continue;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      handler(id);
    });
  }
}

export function bindPauseButton(handler) {
  if (el.pauseBtn) {
    el.pauseBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      handler();
    });
  }
}

export function bindOverlayButtons(handler) {
  el.overlayPanel.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    handler(btn.getAttribute('data-action'), e);
  });
}

export function getSettingsInputs() {
  return {
    master: q('set-master'),
    sfx: q('set-sfx'),
    music: q('set-music'),
    quality: q('set-quality'),
    lang: q('set-lang'),
  };
}

function buildBestiaryPanel(container) {
  const enemyRows = bestiaryRows().map((row) => `
    <div class="bestiary-row">
      <span class="bestiary-icon">${row.icon}</span>
      <div class="bestiary-body">
        <b>${row.name}</b>
        <small>${row.desc}</small>
        <div class="bestiary-stats">
          <span>${t('hp')} ${row.hp}</span>
          <span>${t('leaderboardScore')} ${row.score}</span>
          <span>${row.speed}</span>
        </div>
      </div>
    </div>
  `).join('');

  const weaponRowsHtml = weaponRows().map((row) => `
    <div class="bestiary-row">
      <span class="bestiary-icon">${row.icon}</span>
      <div class="bestiary-body">
        <b>${row.name}</b>
        <small>${row.desc}</small>
      </div>
    </div>
  `).join('');

  const pickupRowsHtml = pickupRows().map((row) => `
    <div class="bestiary-row">
      <span class="bestiary-icon">${row.icon}</span>
      <div class="bestiary-body">
        <b>${row.name}</b>
        <small>${row.desc}</small>
      </div>
    </div>
  `).join('');

  container.innerHTML = `
    <div class="bestiary-section">
      <h3 class="bestiary-heading">${t('bestiaryTab')}</h3>
      ${enemyRows}
    </div>
    <div class="bestiary-section">
      <h3 class="bestiary-heading">${t('armoryTab')}</h3>
      ${weaponRowsHtml}
    </div>
    <div class="bestiary-section">
      <h3 class="bestiary-heading">${t('supplyTab')}</h3>
      ${pickupRowsHtml}
    </div>
    <div class="overlay-buttons">
      <button class="btn btn-primary" data-action="back">${t('back')}</button>
    </div>
  `;
}

function buildLeaderboardPanel(container) {
  const entries = leaderboardTop(10);
  let rowsHtml;
  if (entries.length === 0) {
    rowsHtml = `<p class="leaderboard-empty">${t('leaderboardEmpty')}</p>`;
  } else {
    rowsHtml = entries.map((entry, index) => `
      <div class="lb-row">
        <span class="lb-rank">${rankMedal(index + 1)}</span>
        <span class="lb-score">${entry.score}</span>
        <span class="lb-wave">${t('wave')} ${entry.wave}</span>
        <span class="lb-kills">☠ ${entry.kills}</span>
        <span class="lb-date">${entry.date}</span>
      </div>
    `).join('');
  }
  container.innerHTML = `
    <div class="lb-list">${rowsHtml}</div>
    <div class="overlay-buttons">
      <button class="btn btn-primary" data-action="back">${t('back')}</button>
    </div>
  `;
}
