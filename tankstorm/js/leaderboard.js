import { loadProfile, saveProfile } from './storage.js';

const MAX_ENTRIES = 10;

function ensureList(profile) {
  if (!Array.isArray(profile.leaderboard)) {
    profile.leaderboard = [];
  }
  return profile.leaderboard;
}

export function record(score, wave, kills) {
  const profile = loadProfile();
  const list = ensureList(profile);
  const entry = {
    score,
    wave,
    kills,
    date: new Date().toISOString().slice(0, 10),
  };
  list.push(entry);
  list.sort((a, b) => b.score - a.score);
  if (list.length > MAX_ENTRIES) {
    list.length = MAX_ENTRIES;
  }
  saveProfile();
  const rank = list.indexOf(entry);
  return rank === -1 ? -1 : rank + 1;
}

export function top(n = 5) {
  const profile = loadProfile();
  const list = ensureList(profile);
  return list.slice(0, n);
}

export function best() {
  const list = top(1);
  return list.length > 0 ? list[0] : null;
}

export function entriesCount() {
  const profile = loadProfile();
  return ensureList(profile).length;
}

export function rankMedal(rank) {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return `#${rank}`;
}
