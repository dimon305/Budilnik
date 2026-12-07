import { state } from './config.js';

export const MISSIONS = {
  sandstorm: {
    id: 'sandstorm',
    icon: '🌪️',
    nameKey: 'missionSandstorm',
    descKey: 'missionSandstormDesc',
    weatherIntensity: 0.85,
    scoreBonus: 1.15,
  },
  bounty: {
    id: 'bounty',
    icon: '🎯',
    nameKey: 'missionBounty',
    descKey: 'missionBountyDesc',
    elite: true,
    scoreBonus: 1,
  },
  rush: {
    id: 'rush',
    icon: '⏱️',
    nameKey: 'missionRush',
    descKey: 'missionRushDesc',
    spawnSpeedup: 0.55,
    scoreBonus: 1.2,
  },
  night: {
    id: 'night',
    icon: '🌙',
    nameKey: 'missionNight',
    descKey: 'missionNightDesc',
    darkness: 0.55,
    scoreBonus: 1.25,
  },
  swarm: {
    id: 'swarm',
    icon: '🐜',
    nameKey: 'missionSwarm',
    descKey: 'missionSwarmDesc',
    extraAlive: 3,
    scoreBonus: 1.15,
  },
  glassCannon: {
    id: 'glassCannon',
    icon: '🥃',
    nameKey: 'missionGlassCannon',
    descKey: 'missionGlassCannonDesc',
    playerDamageMult: 2,
    playerFragile: true,
    scoreBonus: 1.4,
  },
  armorBonus: {
    id: 'armorBonus',
    icon: '🛠️',
    nameKey: 'missionArmorBonus',
    descKey: 'missionArmorBonusDesc',
    extraArmor: 2,
    scoreBonus: 1,
  },
  longRange: {
    id: 'longRange',
    icon: '🔭',
    nameKey: 'missionLongRange',
    descKey: 'missionLongRangeDesc',
    enemyRangeMult: 1.35,
    scoreBonus: 1.25,
  },
  jackpot: {
    id: 'jackpot',
    icon: '🎰',
    nameKey: 'missionJackpot',
    descKey: 'missionJackpotDesc',
    dropAll: true,
    scoreBonus: 1,
  },
  jinx: {
    id: 'jinx',
    icon: '🍻',
    nameKey: 'missionJinx',
    descKey: 'missionJinxDesc',
    fasterEnemies: 1.12,
    scoreBonus: 1.2,
  },
};

export function playerDamageMultiplier() {
  return active && current ? current.playerDamageMult || 1 : 1;
}

export function isPlayerFragile() {
  return !!(active && current && current.playerFragile);
}

export function extraArmor() {
  return active && current ? current.extraArmor || 0 : 0;
}

export function enemyRangeMultiplier() {
  return active && current ? current.enemyRangeMult || 1 : 1;
}

export function dropAllPickups() {
  return !!(active && current && current.dropAll);
}

let current = null;
let active = false;

export function rollMission(wave) {
  if (wave < 3) {
    current = null;
    active = false;
    return null;
  }
  const chance = Math.min(0.2 + wave * 0.03, 0.5);
  if (Math.random() > chance) {
    current = null;
    active = false;
    return null;
  }
  const keys = Object.keys(MISSIONS);
  const def = MISSIONS[keys[Math.floor(Math.random() * keys.length)]];
  current = def;
  active = true;
  return def;
}

export function getMission() {
  return active ? current : null;
}

export function clearMission() {
  current = null;
  active = false;
}

export function isModifier(id) {
  return active && !!current && !!current[id];
}

export function scoreMultiplier() {
  return active && current ? current.scoreBonus || 1 : 1;
}

export function applyToSpawnInterval(interval) {
  if (active && current && current.spawnSpeedup) {
    return interval * current.spawnSpeedup;
  }
  return interval;
}

export function applyToAliveLimit(limit) {
  if (active && current && current.extraAlive) {
    return limit + current.extraAlive;
  }
  return limit;
}

export function describeCurrent() {
  if (!active || !current) return '';
  return `${current.icon} ${t(current.nameKey)}`;
}
