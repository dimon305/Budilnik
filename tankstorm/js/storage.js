const PROFILE_KEY = 'tank-storm-profile-v2';

const DEFAULT_PROFILE = {
  best: 0,
  totalKills: 0,
  totalScore: 0,
  bossKills: 0,
  barrelsDestroyed: 0,
  pickupsTaken: 0,
  gamesPlayed: 0,
  achievements: {},
  settings: {
    volMaster: 0.8,
    volSfx: 0.9,
    volMusic: 0.6,
    quality: 'high',
    lang: 'ru',
    aimSensitivity: 1.0,
    stickScale: 1.0,
    cameraShake: true,
    voiceOn: true,
  },
};

let profile = null;

export function loadProfile() {
  if (profile) return profile;
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    profile = raw ? JSON.parse(raw) : null;
  } catch (e) {
    profile = null;
  }
  if (!profile || typeof profile !== 'object') {
    profile = JSON.parse(JSON.stringify(DEFAULT_PROFILE));
  }
  for (const key of Object.keys(DEFAULT_PROFILE)) {
    if (profile[key] === undefined) {
      profile[key] = JSON.parse(JSON.stringify(DEFAULT_PROFILE[key]));
    }
  }
  for (const key of Object.keys(DEFAULT_PROFILE.settings)) {
    if (profile.settings[key] === undefined) {
      profile.settings[key] = DEFAULT_PROFILE.settings[key];
    }
  }
  return profile;
}

export function saveProfile() {
  if (!profile) return;
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch (e) {
    /* storage unavailable */
  }
}

export function getSettings() {
  return loadProfile().settings;
}

export function recordGameEnd(score, kills) {
  const p = loadProfile();
  p.gamesPlayed += 1;
  p.totalScore += score;
  p.totalKills += kills;
  const isRecord = score > p.best;
  if (isRecord) p.best = score;
  saveProfile();
  return isRecord;
}

export function bumpCounter(counter, amount = 1) {
  const p = loadProfile();
  p[counter] = (p[counter] || 0) + amount;
  saveProfile();
  return p[counter];
}

export function hasAchievement(id) {
  return !!loadProfile().achievements[id];
}

export function grantAchievement(id) {
  const p = loadProfile();
  if (p.achievements[id]) return false;
  p.achievements[id] = Date.now();
  saveProfile();
  return true;
}
