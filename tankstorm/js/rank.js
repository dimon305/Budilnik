import { loadProfile, saveProfile } from './storage.js';
import { t } from './i18n.js';

export const RANKS = [
  { minXp: 0, nameKey: 'rank0', icon: '🎖️' },
  { minXp: 150, nameKey: 'rank1', icon: '🎖️' },
  { minXp: 400, nameKey: 'rank2', icon: '🥉' },
  { minXp: 800, nameKey: 'rank3', icon: '🥉' },
  { minXp: 1400, nameKey: 'rank4', icon: '🥈' },
  { minXp: 2200, nameKey: 'rank5', icon: '🥈' },
  { minXp: 3300, nameKey: 'rank6', icon: '🥇' },
  { minXp: 4800, nameKey: 'rank7', icon: '🥇' },
  { minXp: 6800, nameKey: 'rank8', icon: '🏅' },
  { minXp: 9500, nameKey: 'rank9', icon: '🏅' },
  { minXp: 13000, nameKey: 'rank10', icon: '👑' },
  { minXp: 18000, nameKey: 'rank11', icon: '👑' },
];

export function xpForRun(summary) {
  const scorePart = Math.floor((summary.score || 0) / 10);
  const killPart = (summary.kills || 0) * 2;
  const wavePart = (summary.wave || 0) * 15;
  const bossPart = (summary.bossKills || 0) * 40;
  const barrelPart = (summary.barrels || 0) * 3;
  const pickupPart = (summary.pickups || 0) * 5;
  const comboPart = Math.floor((summary.bestCombo || 0) * 6);
  return scorePart + killPart + wavePart + bossPart + barrelPart + pickupPart + comboPart;
}

export function rankIndexForXp(xp) {
  let index = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      index = i;
    }
  }
  return index;
}

export function rankProgress(xp) {
  const index = rankIndexForXp(xp);
  const current = RANKS[index];
  const next = RANKS[index + 1] || null;
  if (!next) {
    return {
      index,
      icon: current.icon,
      nameKey: current.nameKey,
      minXp: current.minXp,
      nextMinXp: null,
      progress: 1,
      xpInRank: xp - current.minXp,
      rankSpan: 1,
    };
  }
  const span = next.minXp - current.minXp;
  const inRank = xp - current.minXp;
  return {
    index,
    icon: current.icon,
    nameKey: current.nameKey,
    minXp: current.minXp,
    nextMinXp: next.minXp,
    nextNameKey: next.nameKey,
    progress: Math.min(1, inRank / span),
    xpInRank: inRank,
    rankSpan: span,
  };
}

export function currentXp() {
  const profile = loadProfile();
  return profile.xp || 0;
}

export function commitRunXp(summary) {
  const profile = loadProfile();
  const before = profile.xp || 0;
  const beforeIndex = rankIndexForXp(before);
  const gained = xpForRun(summary);
  profile.xp = before + gained;
  saveProfile();
  const afterIndex = rankIndexForXp(profile.xp);
  return {
    gained,
    totalXp: profile.xp,
    rankIndex: afterIndex,
    rankUp: afterIndex > beforeIndex,
    progress: rankProgress(profile.xp),
  };
}

export function rankMenuLines() {
  const xp = currentXp();
  const info = rankProgress(xp);
  const lines = [
    {
      label: `${info.icon} ${t(info.nameKey)}`,
      value: `${xp} XP`,
    },
  ];
  if (info.nextMinXp !== null) {
    lines.push({
      label: t('rankNext'),
      value: `${t(info.nextNameKey)} · ${Math.round(info.progress * 100)}%`,
    });
  } else {
    lines.push({
      label: t('rankMax'),
      value: '★',
    });
  }
  return lines;
}

export function rankGameoverRows(result) {
  const rows = [
    {
      label: `${result.progress.icon} ${t(result.progress.nameKey)}`,
      value: `+${result.gained} XP · ${result.totalXp}`,
    },
  ];
  if (result.rankUp) {
    rows.push({
      label: t('rankUp'),
      value: `${result.progress.icon} ${t(result.progress.nameKey)}`,
    });
  }
  return rows;
}

export function totalXpNeededForMax() {
  return RANKS[RANKS.length - 1].minXp;
}
