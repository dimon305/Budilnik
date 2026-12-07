import { t, setLang, getLang, LANGS } from './i18n.js';
import { setVoiceEnabled } from './audio/voice.js';
import { applyStickScale } from './input.js';
import { getSettings, saveProfile, hasAchievement, loadProfile } from './storage.js';
import { applyVolumes, setBusVolume } from './audio/core.js';
import { sfxClick } from './audio/sfx.js';
import {
  getOverlayMode, renderOverlayTexts, getSettingsInputs,
  updateMenuBest, showOverlay, hideOverlay,
} from './hud.js';
import { ACHIEVEMENTS, unlockedCount } from './achievements.js';

const handlers = {
  onStart: null,
  onResume: null,
  onRestart: null,
  onToMenu: null,
  onQualityChange: null,
};

let returnMode = 'menu';

export function initMenus(options = {}) {
  handlers.onStart = options.onStart || null;
  handlers.onResume = options.onResume || null;
  handlers.onRestart = options.onRestart || null;
  handlers.onToMenu = options.onToMenu || null;
  handlers.onQualityChange = options.onQualityChange || null;
}

export function openMenu() {
  returnMode = 'menu';
  showOverlay(t('title'), 'menu');
  updateMenuBest(loadProfile().best);
  bindSettingsControls();
}

export function openPause() {
  returnMode = 'pause';
  showOverlay(t('paused'), 'pause');
}

export function openGameOver(stats, isRecord, lbRank = -1, statRows = []) {
  returnMode = 'menu';
  showOverlay(t('gameOver'), 'gameover', { stats, isRecord, lbRank, statRows });
}

export function closeOverlay() {
  hideOverlay();
}

function updateSettingsControlLabels() {
  const inputs = getSettingsInputs();
  if (!inputs.quality) return;
  const settings = getSettings();
  inputs.quality.textContent = settings.quality === 'high' ? t('qualityHigh') : t('qualityLow');
  inputs.lang.textContent = getLang() === 'ru' ? 'Русский' : 'English';
  inputs.shake.textContent = settings.cameraShake ? t('on') : t('off');
  inputs.voice.textContent = settings.voiceOn ? t('on') : t('off');
}

function syncSettingsInputs() {
  const inputs = getSettingsInputs();
  if (!inputs.master) return;
  const settings = getSettings();
  inputs.master.value = settings.volMaster;
  inputs.sfx.value = settings.volSfx;
  inputs.music.value = settings.volMusic;
  inputs.sens.value = settings.aimSensitivity;
  inputs.stick.value = settings.stickScale;
  updateSettingsControlLabels();
}

function bindSettingsControls() {
  const inputs = getSettingsInputs();
  if (inputs.stick && !inputs.stick.dataset.bound) {
    applyStickScale(getSettings().stickScale);
  }
  if (!inputs.master || inputs.master.dataset.bound) {
    syncSettingsInputs();
    return;
  }
  inputs.master.dataset.bound = '1';
  inputs.sens.addEventListener('input', () => {
    const settings = getSettings();
    settings.aimSensitivity = parseFloat(inputs.sens.value);
    saveProfile();
  });
  inputs.stick.addEventListener('input', () => {
    const settings = getSettings();
    settings.stickScale = parseFloat(inputs.stick.value);
    saveProfile();
    applyStickScale(settings.stickScale);
  });
  inputs.shake.addEventListener('click', () => {
    const settings = getSettings();
    settings.cameraShake = !settings.cameraShake;
    saveProfile();
    updateSettingsControlLabels();
  });
  inputs.voice.addEventListener('click', () => {
    const settings = getSettings();
    settings.voiceOn = !settings.voiceOn;
    saveProfile();
    setVoiceEnabled(settings.voiceOn);
    updateSettingsControlLabels();
  });
  inputs.master.addEventListener('input', () => {
    const settings = getSettings();
    settings.volMaster = parseFloat(inputs.master.value);
    saveProfile();
    setBusVolume('master', settings.volMaster);
  });
  inputs.sfx.addEventListener('input', () => {
    const settings = getSettings();
    settings.volSfx = parseFloat(inputs.sfx.value);
    saveProfile();
    setBusVolume('sfx', settings.volSfx);
    setBusVolume('engine', settings.volSfx * 0.9);
  });
  inputs.music.addEventListener('input', () => {
    const settings = getSettings();
    settings.volMusic = parseFloat(inputs.music.value);
    saveProfile();
    setBusVolume('music', settings.volMusic);
  });
  inputs.quality.addEventListener('click', () => {
    const settings = getSettings();
    settings.quality = settings.quality === 'high' ? 'low' : 'high';
    saveProfile();
    updateSettingsControlLabels();
    if (handlers.onQualityChange) {
      handlers.onQualityChange(settings.quality);
    }
  });
  inputs.lang.addEventListener('click', () => {
    const idx = LANGS.indexOf(getLang());
    const next = LANGS[(idx + 1) % LANGS.length];
    setLang(next);
    const settings = getSettings();
    settings.lang = next;
    saveProfile();
    updateSettingsControlLabels();
    renderOverlayTexts(getOverlayMode());
    syncSettingsInputs();
    if (handlers.onLangChange) handlers.onLangChange(next);
  });
  syncSettingsInputs();
}

export function registerLangChangeHandler(fn) {
  handlers.onLangChange = fn;
}

export function handleOverlayAction(action) {
  sfxClick();
  if (action === 'start') {
    if (handlers.onStart) handlers.onStart();
    return;
  }
  if (action === 'resume') {
    if (handlers.onResume) handlers.onResume();
    return;
  }
  if (action === 'restart') {
    if (handlers.onRestart) handlers.onRestart();
    return;
  }
  if (action === 'toMenu') {
    if (handlers.onToMenu) handlers.onToMenu();
    return;
  }
  if (action === 'settings') {
    returnMode = getOverlayMode() === 'gameover' ? 'menu' : getOverlayMode();
    showOverlay(t('settings'), 'settings');
    renderOverlayTexts('settings');
    bindSettingsControls();
    return;
  }
  if (action === 'help') {
    showOverlay(t('help'), 'help');
    renderOverlayTexts('help');
    return;
  }
  if (action === 'achievements') {
    showOverlay(t('achievements'), 'achievements');
    renderOverlayTexts('achievements');
    return;
  }
  if (action === 'bestiary') {
    showOverlay(t('bestiary'), 'bestiary');
    renderOverlayTexts('bestiary');
    return;
  }
  if (action === 'leaderboard') {
    showOverlay(t('leaderboard'), 'leaderboard');
    renderOverlayTexts('leaderboard');
    return;
  }
  if (action === 'back') {
    if (returnMode === 'pause') {
      openPause();
    } else if (returnMode === 'gameover') {
      openMenu();
    } else {
      openMenu();
    }
  }
}

export function buildAchievementItems(tFn) {
  return ACHIEVEMENTS.map((def) => ({
    icon: def.icon,
    name: tFn(def.nameKey),
    desc: tFn(def.descKey),
    unlocked: hasAchievement(def.id),
  }));
}

export function achievementProgress() {
  return `${unlockedCount()}/${ACHIEVEMENTS.length}`;
}
