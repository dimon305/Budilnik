import * as THREE from 'three';
import { t } from './i18n.js';
import { state } from './config.js';

export const BOSS_ARCHETYPES = {
  juggernaut: {
    id: 'juggernaut',
    nameKey: 'bossJuggernaut',
    icon: '🛡️',
    tint: 0x8a2a1a,
    speedMul: 0.9,
    patterns: ['rest', 'radial', 'rest', 'charge', 'rest', 'radial', 'slam'],
    phaseThresholds: [0.66, 0.33],
  },
  warlord: {
    id: 'warlord',
    nameKey: 'bossWarlord',
    icon: '🎯',
    tint: 0x7a4a10,
    speedMul: 1.0,
    patterns: ['rest', 'volley', 'rest', 'mortar', 'summon', 'rest', 'volley', 'mortar'],
    phaseThresholds: [0.66, 0.33],
  },
  phantom: {
    id: 'phantom',
    nameKey: 'bossPhantom',
    icon: '👻',
    tint: 0x1a3a5a,
    speedMul: 1.25,
    patterns: ['cloak', 'snipe', 'blink', 'rest', 'snipe', 'cloak', 'blink', 'volley'],
    phaseThresholds: [0.66, 0.33],
  },
};

const PATTERN_CONFIG = {
  rest: { duration: 2.4 },
  radial: { duration: 2.0, shotGap: 0.11, count: 14 },
  charge: { duration: 2.3 },
  slam: { duration: 1.4 },
  volley: { duration: 1.9, shotGap: 0.26, count: 3 },
  mortar: { duration: 2.6, shotGap: 0.2, count: 8 },
  summon: { duration: 1.2 },
  cloak: { duration: 3.4 },
  snipe: { duration: 1.7, shotGap: 0.3, count: 3 },
  blink: { duration: 0.9 },
};

export function archetypeForWave(wave) {
  if (wave <= 5) return 'juggernaut';
  if (wave <= 10) return 'warlord';
  if (wave <= 15) return 'phantom';
  const keys = Object.keys(BOSS_ARCHETYPES);
  return keys[Math.floor(Math.random() * keys.length)];
}

export function assignBossArchetype(enemy, wave) {
  const archetype = BOSS_ARCHETYPES[archetypeForWave(wave)];
  enemy.bossState = {
    archetypeId: archetype.id,
    patternIndex: 0,
    pattern: 'rest',
    patternTimer: 1.6,
    shotTimer: 0,
    shotLeft: 0,
    shotAngle: 0,
    phase: 1,
    phaseNotified: 0,
    speedBase: enemy.maxSpeed,
    turnBase: 0,
    chargeDir: 0,
    blinkCooldown: 0,
    summonUsed: 0,
    cloakApplied: false,
    originalOpacity: [],
  };
  enemy.maxSpeed *= archetype.speedMul;
  if (archetype.id === 'phantom') {
    applyCloakMaterials(enemy);
  }
  applyArchetypeTint(enemy, archetype.tint);
  return archetype;
}

function applyArchetypeTint(enemy, tint) {
  enemy.mesh.traverse((node) => {
    if (node.isMesh && node.material && node.material.emissive) {
      if (!node.userData.originalEmissive) {
        node.userData.originalEmissive = node.material.emissive.getHex();
        node.userData.originalIntensity = node.material.emissiveIntensity;
      }
    }
  });
  enemy.bossTint = tint;
}

function applyCloakMaterials(enemy) {
  enemy.mesh.traverse((node) => {
    if (node.isMesh && node.material) {
      if (!node.material.transparent) {
        node.material = node.material.clone();
        node.material.transparent = true;
        node.material.opacity = 1.0;
        enemy.bossState.originalOpacity.push({ material: node.material, opacity: 1.0 });
      }
    }
  });
}

function setCloak(enemy, amount) {
  enemy.mesh.traverse((node) => {
    if (node.isMesh && node.material && node.material.transparent) {
      node.material.opacity = amount;
    }
  });
}

function setEnrageGlow(enemy, intensity) {
  const tint = enemy.bossTint || 0x662211;
  enemy.mesh.traverse((node) => {
    if (node.isMesh && node.material && node.material.emissive && node.userData.originalEmissive !== undefined) {
      node.material.emissive.setHex(tint);
      node.material.emissiveIntensity = intensity;
    }
  });
}

function snapTurret(enemy, angle) {
  enemy.aimTurretToward(angle, 10, 100);
}

function radialStep(enemy, api, index, total) {
  const base = enemy.heading + (index / total) * Math.PI * 2;
  snapTurret(enemy, base);
  api.fire(enemy, enemy.typeDef, false);
}

export function updateBosses(dt, bossList, api) {
  for (const enemy of bossList) {
    if (!enemy.bossState || enemy.health <= 0) continue;
    updateSingleBoss(dt, enemy, api);
  }
}

function updateSingleBoss(dt, enemy, api) {
  const bs = enemy.bossState;
  const archetype = BOSS_ARCHETYPES[bs.archetypeId];

  const hpRatio = enemy.health / enemy.maxHealth;
  while (bs.phaseNotified < archetype.phaseThresholds.length && hpRatio <= archetype.phaseThresholds[bs.phaseNotified]) {
    bs.phaseNotified += 1;
    bs.phase += 1;
    onPhaseEnter(enemy, bs, api);
  }

  bs.patternTimer -= dt;
  bs.shotTimer -= dt;
  bs.blinkCooldown -= dt;

  const cfg = PATTERN_CONFIG[bs.pattern];
  const speedScale = 1 - (bs.phase - 1) * 0.18;

  if (bs.pattern === 'charge') {
    enemy.maxSpeed = bs.speedBase * 2.3;
    enemy.turnHullToward(bs.chargeDir, dt, 1.6);
    enemy.speed = enemy.maxSpeed;
    if (Math.random() < dt * 22) {
      api.exhaust(new THREE.Vector3(enemy.pos.x, 1.0, enemy.pos.z));
    }
  } else if (bs.pattern !== 'blink') {
    enemy.maxSpeed = bs.speedBase * archetype.speedMul * (1 + (bs.phase - 1) * 0.1);
  }

  if (bs.pattern === 'radial' || bs.pattern === 'volley' || bs.pattern === 'mortar' || bs.pattern === 'snipe') {
    if (bs.shotLeft > 0 && bs.shotTimer <= 0) {
      bs.shotTimer = PATTERN_CONFIG[bs.pattern].shotGap * speedScale;
      bs.shotLeft -= 1;
      firePatternShot(enemy, bs, api);
    }
  }

  if (bs.pattern === 'cloak') {
    setCloak(enemy, 0.22);
    bs.cloakApplied = true;
    enemy.speed = enemy.maxSpeed * 1.15;
  } else if (bs.cloakApplied && bs.pattern !== 'cloak') {
    setCloak(enemy, 1.0);
    bs.cloakApplied = false;
  }

  if (bs.patternTimer <= 0) {
    advancePattern(enemy, bs, archetype, api);
  }
}

function firePatternShot(enemy, bs, api) {
  const player = api.player;
  if (bs.pattern === 'radial') {
    const total = PATTERN_CONFIG.radial.count;
    const base = bs.shotAngle;
    snapTurret(enemy, base + bs.shotLeft * 0.1);
    api.fire(enemy, enemy.typeDef, false);
    void total;
  } else if (bs.pattern === 'volley') {
    aimAtPlayerWithSpread(enemy, player, 0.06);
    api.fire(enemy, enemy.typeDef, false);
  } else if (bs.pattern === 'mortar') {
    const angle = Math.atan2(
      player.pos.x - enemy.pos.x,
      player.pos.z - enemy.pos.z,
    ) + (Math.random() - 0.5) * 0.5;
    snapTurret(enemy, angle);
    api.fire(enemy, enemy.typeDef, false);
  } else if (bs.pattern === 'snipe') {
    aimAtPlayerWithSpread(enemy, player, 0.015);
    api.fire(enemy, enemy.typeDef, false);
    api.snipeFlash(new THREE.Vector3(enemy.pos.x, 1.6, enemy.pos.z));
  }
}

function aimAtPlayerWithSpread(enemy, player, spread) {
  const dx = player.pos.x - enemy.pos.x;
  const dz = player.pos.z - enemy.pos.z;
  const lead = Math.min(Math.hypot(dx, dz) / 40, 1.1);
  const aimX = player.pos.x + player.velocity.x * lead;
  const aimZ = player.pos.z + player.velocity.z * lead;
  const angle = Math.atan2(aimX - enemy.pos.x, aimZ - enemy.pos.z) + (Math.random() - 0.5) * spread;
  snapTurret(enemy, angle);
}

function advancePattern(enemy, bs, archetype, api) {
  bs.patternIndex = (bs.patternIndex + 1) % archetype.patterns.length;
  const next = archetype.patterns[bs.patternIndex];
  bs.pattern = next;
  bs.patternTimer = PATTERN_CONFIG[next].duration;
  bs.shotLeft = PATTERN_CONFIG[next].count || 0;
  bs.shotTimer = 0.35;
  bs.shotAngle = enemy.heading + Math.random() * Math.PI * 2;

  switch (next) {
    case 'charge':
      bs.chargeDir = Math.atan2(
        api.player.pos.x - enemy.pos.x,
        api.player.pos.z - enemy.pos.z,
      );
      api.announcePattern(archetype, 'patternCharge');
      break;
    case 'radial':
      api.announcePattern(archetype, 'patternRadial');
      break;
    case 'mortar':
      api.announcePattern(archetype, 'patternMortar');
      break;
    case 'volley':
      api.announcePattern(archetype, 'patternVolley');
      break;
    case 'snipe':
      api.announcePattern(archetype, 'patternSnipe');
      break;
    case 'cloak':
      api.announcePattern(archetype, 'patternCloak');
      break;
    case 'blink':
      performBlink(enemy, bs, api);
      break;
    case 'summon':
      if (bs.summonUsed < bs.phase) {
        bs.summonUsed += 1;
        api.summonEscort(enemy);
        api.announcePattern(archetype, 'patternSummon');
      }
      break;
    case 'slam':
      performSlam(enemy, api);
      break;
    default:
      break;
  }
}

function performBlink(enemy, bs, api) {
  const player = api.player;
  const lim = 40;
  let nx = 0;
  let nz = 0;
  let tries = 0;
  do {
    const angle = Math.random() * Math.PI * 2;
    const dist = 12 + Math.random() * 10;
    nx = player.pos.x + Math.sin(angle) * dist;
    nz = player.pos.z + Math.cos(angle) * dist;
    tries += 1;
  } while ((Math.abs(nx) > lim || Math.abs(nz) > lim) && tries < 24);
  api.blinkFlash(new THREE.Vector3(enemy.pos.x, 1.3, enemy.pos.z));
  enemy.pos.x = THREE.MathUtils.clamp(nx, -lim, lim);
  enemy.pos.z = THREE.MathUtils.clamp(nz, -lim, lim);
  enemy.mesh.position.set(enemy.pos.x, enemy.mesh.position.y, enemy.pos.z);
  api.blinkFlash(new THREE.Vector3(enemy.pos.x, 1.3, enemy.pos.z));
  bs.blinkCooldown = 4;
}

function performSlam(enemy, api) {
  api.slamShock(new THREE.Vector3(enemy.pos.x, 0.2, enemy.pos.z));
  api.slamDamage(enemy);
}

function onPhaseEnter(enemy, bs, api) {
  setEnrageGlow(enemy, 0.4 + bs.phase * 0.45);
  api.onPhase(BOSS_ARCHETYPES[bs.archetypeId], bs.phase);
}

export function bossDisplayName(enemy) {
  if (!enemy.bossState) return t('boss');
  return t(BOSS_ARCHETYPES[enemy.bossState.archetypeId].nameKey);
}

export function bossArchetypeIcon(enemy) {
  if (!enemy.bossState) return '💀';
  return BOSS_ARCHETYPES[enemy.bossState.archetypeId].icon;
}

export function isBossEnraged(enemy) {
  return !!enemy.bossState && enemy.bossState.phase >= 3;
}

export function resetBossVisualState(enemy) {
  if (!enemy.bossState) return;
  setCloak(enemy, 1.0);
  enemy.bossState.cloakApplied = false;
  setEnrageGlow(enemy, 0);
  void state;
}
