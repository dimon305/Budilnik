export const Config = {
  arenaHalf: 44,
  playerMaxHealth: 6,
  playerMaxSpeed: 12,
  playerTurnRate: 2.3,
  turretTurnRate: 4.2,
  playerRadius: 1.9,
  comboWindow: 4.0,
  maxParticlesAdditive: 520,
  maxParticlesAlpha: 420,
};

export const Weapons = {
  cannon: {
    id: 'cannon',
    damage: 3,
    cooldown: 1.0,
    shellSpeed: 55,
    splash: 0,
    spread: 0,
    tracer: 0xffe9a0,
    shellScale: 1,
  },
  machinegun: {
    id: 'machinegun',
    damage: 0.6,
    cooldown: 0.085,
    shellSpeed: 72,
    splash: 0,
    spread: 0.045,
    tracer: 0xffd070,
    shellScale: 0.6,
    overheatPerShot: 0.05,
    coolRate: 0.38,
    maxHeat: 1.0,
  },
  rockets: {
    id: 'rockets',
    damage: 9,
    cooldown: 0.85,
    shellSpeed: 30,
    splash: 3.6,
    spread: 0,
    tracer: 0xa0ff90,
    shellScale: 1.3,
    homing: 3.6,
    ammoMax: 5,
    ammoRegen: 9.0,
  },
};

export const WEAPON_ORDER = ['cannon', 'machinegun', 'rockets'];

export const EnemyTypes = {
  scout: {
    id: 'scout',
    hp: 3,
    speed: 12,
    turnRate: 2.5,
    turretRate: 2.8,
    range: 21,
    fireCooldown: 2.0,
    damage: 1,
    shellSpeed: 30,
    radius: 1.55,
    scale: 0.82,
    score: 80,
    keepDistance: 0,
    colors: { base: '#8c7a52', blotchA: '#6e5f3e', blotchB: '#a08e60', turret: '#967f56' },
  },
  medium: {
    id: 'medium',
    hp: 6,
    speed: 7.5,
    turnRate: 1.8,
    turretRate: 2.2,
    range: 24,
    fireCooldown: 2.4,
    damage: 1,
    shellSpeed: 28,
    radius: 1.9,
    scale: 1.0,
    score: 120,
    keepDistance: 0,
    colors: { base: '#6b4f43', blotchA: '#4f3a30', blotchB: '#7d6a54', turret: '#6a5648' },
  },
  heavy: {
    id: 'heavy',
    hp: 12,
    speed: 4.6,
    turnRate: 1.2,
    turretRate: 1.5,
    range: 26,
    fireCooldown: 3.2,
    damage: 2,
    shellSpeed: 26,
    radius: 2.3,
    scale: 1.28,
    score: 260,
    keepDistance: 0,
    colors: { base: '#4a4f45', blotchA: '#343830', blotchB: '#5a6052', turret: '#3f443b' },
  },
  artillery: {
    id: 'artillery',
    hp: 5,
    speed: 5,
    turnRate: 1.4,
    turretRate: 1.8,
    range: 36,
    minRange: 26,
    fireCooldown: 4.5,
    damage: 2,
    shellSpeed: 20,
    radius: 1.9,
    scale: 1.05,
    score: 220,
    keepDistance: 1,
    splash: 3.4,
    arc: true,
    colors: { base: '#5c5a48', blotchA: '#46443a', blotchB: '#6e6a52', turret: '#55523f' },
  },
  boss: {
    id: 'boss',
    hp: 55,
    speed: 5.5,
    turnRate: 1.1,
    turretRate: 1.8,
    range: 27,
    fireCooldown: 2.6,
    damage: 2,
    shellSpeed: 30,
    radius: 2.8,
    scale: 1.65,
    score: 1200,
    keepDistance: 0,
    boss: true,
    mgBurst: 8,
    colors: { base: '#3a2f2a', blotchA: '#282019', blotchB: '#4a3c32', turret: '#33291f' },
  },
};

export function buildWaveComposition(n) {
  const comp = [];
  const scouts = 2 + Math.ceil(n * 0.8);
  const mediums = Math.floor(n / 2);
  const heavies = Math.floor((n - 1) / 3);
  const artillery = Math.floor((n - 2) / 3);
  for (let i = 0; i < scouts; i++) comp.push('scout');
  for (let i = 0; i < mediums; i++) comp.push('medium');
  for (let i = 0; i < heavies; i++) comp.push('heavy');
  for (let i = 0; i < artillery; i++) comp.push('artillery');
  if (n % 5 === 0) comp.push('boss');
  return comp;
}

export function maxAliveEnemies(wave) {
  return Math.min(4 + Math.floor(wave * 0.8), 10);
}

export const state = {
  phase: 'menu',
  time: 0,
  shake: 0,
  score: 0,
  kills: 0,
  combo: 0,
  comboTimer: 0,
  bestCombo: 0,
  wave: 0,
  waveCleared: false,
  betweenTimer: 0,
  waveQueue: [],
  spawnTimer: 0,
  bossAlive: false,
};

export const Pickups = {
  repair: { heal: 2, dropChance: 0.24, life: 22 },
  rockets: { ammo: 2, dropChance: 0.16, life: 22 },
  overclock: { duration: 8, dropChance: 0.1, life: 22 },
};
