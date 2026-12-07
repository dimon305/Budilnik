import * as THREE from 'three';
import { Config, state, Weapons, Pickups } from './config.js';
import { createWorld } from './world.js';
import { PlayerTank } from './player.js';
import { EnemyManager } from './enemies.js';
import { ProjectileManager } from './projectiles.js';
import { PickupManager, rollPickupType } from './pickups.js';
import { Effects } from './effects.js';
import { Particles } from './particles.js';
import { Minimap } from './minimap.js';
import { resetWaves, updateWaves, startWave } from './waves.js';
import { resetScore, updateCombo } from './score.js';
import { WeaponState, switchWeapon, resetWeapons, addRockets, grantOverclock } from './weapons.js';
import { initInput, isKeyDown, applyStickScale } from './input.js';
import {
  initHud, updateHud, showBanner, showToast, flashDamage, setBossBar,
  setWeaponActive, bindWeaponButtons, bindPauseButton, bindOverlayButtons,
  setAchievementItems, hideBanner, hideOverlay, hudDamageDirection,
} from './hud.js';
import {
  initMenus, handleOverlayAction, openMenu, openPause, openGameOver,
  closeOverlay, buildAchievementItems, registerLangChangeHandler,
} from './menus.js';
import { t, setLang } from './i18n.js';
import { getSettings, recordGameEnd } from './storage.js';
import {
  initAudio, applyVolumes, loadSamples, suspendAudio, resumeAudio,
} from './audio/core.js';
import { startEngine, updateEngine, stopEngine } from './audio/engine.js';
import { startMusic, stopMusic, setMusicIntensity } from './audio/music.js';
import {
  sfxCannonShot, sfxMGShot, sfxRocketLaunch, sfxMetalHit, sfxExplosionSmall,
  sfxExplosionMedium, sfxExplosionBig, sfxRicochet, sfxPickup, sfxWave,
  sfxBossIncoming, sfxGameOver, sfxAchievement,
} from './audio/sfx.js';
import {
  createSession, checkAchievements, sessionKill, sessionBossKill,
  sessionBarrel, sessionPickup, sessionWave,
} from './achievements.js';
import { Weather } from './weather.js';
import { rollMission, getMission, clearMission, isModifier, scoreMultiplier } from './missions.js';
import { initVoice, setVoiceEnabled, announceWaveNumber, announceBoss, announceGameOver, announceRecord, announcePickup, announceMission } from './audio/voice.js';
import { startAmbience, stopAmbience, setAmbienceIntensity, updateAmbience } from './audio/ambience.js';
import { TrackMarks } from './trackmarks.js';
import { shouldRunTutorial, startTutorial, stopTutorial, updateTutorial, isTutorialActive } from './tutorial.js';
import { playerDamageMultiplier, isPlayerFragile, extraArmor, enemyRangeMultiplier, dropAllPickups } from './missions.js';
import { sessionOverclock, sessionWeaponKill, resetWaveBarrels } from './achievements.js';
import { assignBossArchetype, updateBosses } from './bosses.js';
import {
  rollContracts, resetContracts, contractEvent,
  setContractNotifier, hideContractsPanel, contractSummaryRows, initContractsPanel,
} from './contracts.js';
import { commitRunXp, rankGameoverRows } from './rank.js';
import { computeMedals, medalRows, medalToastLines } from './medals.js';
import { DamageNumbers } from './damage-numbers.js';
import { initKillfeed, addKill, addEvent, clearKillfeed } from './killfeed.js';
import { SupplyHelicopter } from './helicopter.js';
import { CinematicCamera } from './cinematic.js';
import { stats, resetStats, trackShot, trackHit, trackBarrel, trackPickup, trackDamage, trackDistance, trackTime, reportRows, accuracyPercent } from './stats.js';
import { pollGamepad, buttonPressed } from './gamepad.js';
import { record as recordLeaderboard } from './leaderboard.js';
import { input as inputState } from './input.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x8a7a5c, 55, 190);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.5, 400);
const CAMERA_OFFSET = new THREE.Vector3(0, 18, 16);
const CAMERA_LOOK_OFFSET = new THREE.Vector3(0, 0, -8);
const cameraTargetPos = new THREE.Vector3();
const cameraTargetLook = new THREE.Vector3();

const hemiLight = new THREE.HemisphereLight(0xd8c8a8, 0x5a4a38, 0.85);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight(0xffe0b0, 1.25);
sunLight.position.set(30, 50, 20);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.left = -60;
sunLight.shadow.camera.right = 60;
sunLight.shadow.camera.top = 60;
sunLight.shadow.camera.bottom = -60;
sunLight.shadow.camera.far = 160;
scene.add(sunLight);

const world = createWorld(scene);
const particles = new Particles(scene, Config);
const effects = new Effects(scene, particles);
const enemies = new EnemyManager(scene, world.obstacles);
const projectiles = new ProjectileManager(scene, particles, effects);
const pickups = new PickupManager(scene, particles);
const player = new PlayerTank(world.obstacles);
scene.add(player.mesh);
player.mesh.traverse((node) => {
  if (node.isMesh) {
    node.castShadow = true;
  }
});
const minimap = new Minimap(document.getElementById('minimap'));
const weather = new Weather(scene, camera);
const helicopter = new SupplyHelicopter(scene);
const cinematic = new CinematicCamera(camera);
const trackMarks = new TrackMarks(scene);
const damageNumbers = new DamageNumbers(scene, camera);

const FOG_DEFAULT = { color: 0x8a7a5c, near: 55, far: 190 };
const FOG_NIGHT = { color: 0x2c2a34, near: 30, far: 110 };

let session = createSession();
let phase = 'menu';
let samplesLoaded = false;
let samplesLoading = false;
let lastTime = performance.now();
let lastHitDirection = 0;
let lastWeaponKillId = null;
let heliDropPending = false;
let contractDistanceAccum = 0;

setContractNotifier((message) => {
  showToast(message, '📋');
  sfxAchievement();
});

initInput();
initHud();
initKillfeed(document.getElementById('killfeed'));
initVoice();
setVoiceEnabled(getSettings().voiceOn);
applyStickScale(getSettings().stickScale);

function distanceToCamera(position) {
  return camera.position.distanceTo(position);
}

function tryFire(weapon, overclock) {
  const boosted = { ...weapon, damage: weapon.damage * playerDamageMultiplier() };
  projectiles.spawnPlayer(player, boosted, overclock);
  trackShot(weapon.id);
  if (overclock > 1) {
    sessionOverclock(session);
    contractEvent('overclock');
  }
  const muzzle = player.muzzleWorld(new THREE.Vector3());
  effects.flash(muzzle, weapon.id === 'cannon' ? 2.2 : 1.2, 0.07);
  if (weapon.id === 'cannon') {
    sfxCannonShot(distanceToCamera(muzzle));
    state.shake = Math.min(state.shake + 0.25, 0.9);
  } else if (weapon.id === 'machinegun') {
    sfxMGShot(0);
  } else {
    sfxRocketLaunch(0);
    state.shake = Math.min(state.shake + 0.15, 0.9);
  }
}

function enemyFireShell(enemy, type, isMG) {
  projectiles.spawnEnemy(enemy, type, isMG);
  const muzzle = enemy.muzzleWorld(new THREE.Vector3());
  effects.flash(muzzle, isMG ? 0.9 : 1.8, 0.06);
  if (isMG) {
    sfxMGShot(distanceToCamera(muzzle));
  } else {
    sfxCannonShot(distanceToCamera(muzzle) * (type.arc ? 1.2 : 1));
  }
}

function spawnEnemyOfType(typeId, wave) {
  const enemy = enemies.spawn(typeId, wave, player.pos);
  if (isModifier('fasterEnemies')) {
    enemy.maxSpeed *= 1.12;
  }
  const rangeMult = enemyRangeMultiplier();
  if (rangeMult !== 1) {
    enemy.typeDef = { ...enemy.typeDef, range: enemy.typeDef.range * rangeMult };
  }
  if (isModifier('bounty') && !enemy.typeDef.boss && !enemies.list.some((e) => e.elite)) {
    enemy.markElite();
    addEvent(t('eliteIncoming'), '🎯');
  }
  if (typeId === 'boss') {
    const archetype = assignBossArchetype(enemy, state.wave);
    showBanner(`${archetype.icon} ${t(archetype.nameKey)}`, t('hold'), 3);
    sfxBossIncoming();
    announceBoss();
    addEvent(`${archetype.icon} ${t(archetype.nameKey)}`, '💀');
  }
  return enemy;
}

function dropPickup(position) {
  const typeId = rollPickupType();
  pickups.spawn(typeId, position);
}

function onAchievementUnlocked(def) {
  showToast(t(def.nameKey), def.icon);
  sfxAchievement();
}

const bossApi = {
  player,
  fire(enemy, type, isMG) {
    enemyFireShell(enemy, type, isMG);
  },
  exhaust(position) {
    effects.exhaustPuff(position);
  },
  snipeFlash(position) {
    effects.flash(position, 2.4, 0.1);
  },
  blinkFlash(position) {
    effects.flash(position, 3.6, 0.14);
    effects.shockwave(position, 3.4, 0.3, 0x88bbff);
    sfxRicochet(distanceToCamera(position));
  },
  slamShock(position) {
    effects.shockwave(position, 8.5, 0.55, 0xffb060);
    effects.scorch(position, 3.4);
    sfxExplosionMedium(distanceToCamera(position));
    state.shake = Math.min(state.shake + 0.5, 1.2);
  },
  slamDamage(enemy) {
    const dist = Math.hypot(player.pos.x - enemy.pos.x, player.pos.z - enemy.pos.z);
    if (dist < 5.6) {
      player.health -= 2;
      flashDamage();
      hudDamageDirection(Math.atan2(enemy.pos.x - player.pos.x, enemy.pos.z - player.pos.z));
    }
  },
  summonEscort(enemy) {
    const escort = enemies.spawn('scout', state.wave, player.pos);
    const angle = Math.random() * Math.PI * 2;
    escort.pos.x = THREE.MathUtils.clamp(enemy.pos.x + Math.sin(angle) * 8, -40, 40);
    escort.pos.z = THREE.MathUtils.clamp(enemy.pos.z + Math.cos(angle) * 8, -40, 40);
    escort.mesh.position.set(escort.pos.x, escort.mesh.position.y, escort.pos.z);
    if (Math.random() < 0.5) escort.markElite();
  },
  announcePattern(archetype, patternKey) {
    showToast(`${archetype.icon} ${t(patternKey)}`);
  },
  onPhase(archetype, phase) {
    showBanner(
      `${archetype.icon} ${t(archetype.nameKey)} — ${t('bossPhase')} ${phase}`,
      phase >= 3 ? t('bossEnraged') : t('hold'),
      2.4,
    );
    sfxBossIncoming();
  },
};

function handleEnemyDeath(enemy) {
  const enemyName = t(`enemy${enemy.typeDef.id.charAt(0).toUpperCase()}${enemy.typeDef.id.slice(1)}`);
  if (enemy.elite) {
    addKill(enemy.typeDef.id, `${enemyName} — ${t('killfeedElite')}`);
  } else {
    addKill(enemy.typeDef.id, `${enemyName} ${t('killfeedKill')}`);
  }
  const isBoss = !!enemy.typeDef.boss;
  const pos = enemy.pos;
  contractEvent('kill');
  if (lastWeaponKillId === 'machinegun') {
    contractEvent('kill-machinegun');
  } else if (lastWeaponKillId === 'rockets') {
    contractEvent('kill-rockets');
  } else if (lastWeaponKillId === 'cannon') {
    contractEvent('kill-cannon');
  }
  if (enemy.elite) {
    contractEvent('elite');
  }
  if (state.combo >= 5) {
    contractEvent('combo', state.combo);
  }
  if (isBoss) {
    effects.explosionHuge(new THREE.Vector3(pos.x, 1.2, pos.z));
    effects.explosionMedium(new THREE.Vector3(pos.x + 1, 0.8, pos.z));
    sfxExplosionBig(distanceToCamera(pos));
    state.shake = Math.min(state.shake + 0.8, 1.2);
    sessionBossKill(session);
    state.bossAlive = false;
    contractEvent('boss');
  } else {
    effects.explosionMedium(new THREE.Vector3(pos.x, 0.9, pos.z));
    sfxExplosionMedium(distanceToCamera(pos));
    state.shake = Math.min(state.shake + 0.3, 1.0);
  }
  sessionKill(session);
  sessionWeaponKill(session, lastWeaponKillId);
  if (dropAllPickups() || Math.random() < 0.34) {
    dropPickup(pos);
  }
  checkAchievements(session, onAchievementUnlocked);
}

const projectileCallbacks = {
  obstacles: world.obstacles,

  onWallHit(p, s) {
    particles.sparks(new THREE.Vector3(p.x, Math.max(0.4, p.y), p.z), 0xffcf70, 6, 8);
    sfxRicochet(distanceToCamera(p));
  },

  onObstacleHit(o, p, s) {
    const pos = new THREE.Vector3(p.x, Math.max(0.5, p.y), p.z);
    if (o.kind === 'sandbag') {
      particles.dust(pos, 4, 0xb5a077, 3);
    } else {
      particles.sparks(pos, 0xffd070, 5, 7);
      particles.debris(pos, 0x6a5335, 3, 5);
    }
    sfxMetalHit(distanceToCamera(pos));
  },

  onObstacleDestroyed(o, pos) {
    effects.explosionMedium(pos.clone());
    sfxExplosionMedium(distanceToCamera(pos));
    state.shake = Math.min(state.shake + 0.25, 1.0);
  },

  onBarrelDestroyed(pos) {
    effects.explosionBig(pos.clone());
    sfxExplosionBig(distanceToCamera(pos));
    state.shake = Math.min(state.shake + 0.5, 1.2);
    sessionBarrel(session);
    trackBarrel();
    contractEvent('barrel');
    projectiles.applySplash(pos, 4.4, 4, player, enemies, projectileCallbacks);
    checkAchievements(session, onAchievementUnlocked);
  },

  onShellExplode(p, weaponId, fromPlayer) {
    if (weaponId === 'rockets') {
      effects.explosionMedium(p);
      sfxExplosionMedium(distanceToCamera(p));
    }
  },

  onTankHit(p, side, killed, isSplash, weaponId, damageDealt) {
    const pos = new THREE.Vector3(p.x, Math.max(0.7, p.y), p.z);
    if (side === 'player') {
      lastHitDirection = Math.atan2(p.x - player.pos.x, p.z - player.pos.z);
      hudDamageDirection(lastHitDirection);
      if (damageDealt) {
        damageNumbers.damage(pos, damageDealt, false);
      }
    } else if (damageDealt) {
      damageNumbers.damage(pos, damageDealt, true, isSplash);
    }
    if (side === 'enemy') {
      if (weaponId) {
        trackHit(weaponId, killed);
        if (killed) {
          lastWeaponKillId = weaponId;
        }
      }
      if (killed) {
        effects.explosionMedium(pos);
        sfxExplosionMedium(distanceToCamera(pos));
      } else {
        particles.sparks(pos, 0xffe9a0, 7, 9);
        sfxMetalHit(distanceToCamera(pos));
      }
    } else {
      flashDamage();
      state.shake = Math.min(state.shake + (isSplash ? 0.45 : 0.6), 1.3);
      trackDamage();
      if (isPlayerFragile()) {
        player.health -= 1;
      }
      if (killed) {
        effects.explosionMedium(pos);
        sfxExplosionMedium(distanceToCamera(pos));
      } else {
        particles.sparks(pos, 0xffb060, 9, 10);
        sfxMetalHit(distanceToCamera(pos));
      }
    }
  },
};

function handlePickup(type, position) {
  sfxPickup();
  sessionPickup(session);
  trackPickup();
  announcePickup(type);
  contractEvent('pickup');
  if (heliDropPending) {
    heliDropPending = false;
    contractEvent('pickup-heli');
  }
  if (type === 'repair') {
    player.health = Math.min(player.maxHealth, player.health + Pickups.repair.heal);
    showToast(t('repair'), '🟩');
  } else if (type === 'rockets') {
    addRockets(Pickups.rockets.ammo);
    showToast(t('rocketsSub'), '🚀');
  } else if (type === 'overclock') {
    grantOverclock(Pickups.overclock.duration);
    showToast(t('overclock'), '⚡');
  }
  checkAchievements(session, onAchievementUnlocked);
}

function applyMissionVisuals(mission) {
  if (mission && mission.weatherIntensity) {
    weather.setIntensity(mission.weatherIntensity);
  } else {
    weather.setIntensity(0);
  }
  if (mission && mission.darkness) {
    scene.fog.color.setHex(FOG_NIGHT.color);
    scene.fog.near = FOG_NIGHT.near;
    scene.fog.far = FOG_NIGHT.far;
    hemiLight.intensity = 0.45;
    sunLight.intensity = 0.55;
  } else {
    scene.fog.color.setHex(FOG_DEFAULT.color);
    scene.fog.near = FOG_DEFAULT.near;
    scene.fog.far = FOG_DEFAULT.far;
    hemiLight.intensity = 0.85;
    sunLight.intensity = 1.25;
  }
}

function handleWaveEvents(events) {
  for (const ev of events) {
    if (ev.type === 'wave-start') {
      sessionWave(session, ev.wave);
      player.damageTakenThisWave = 0;
      contractEvent('wave', ev.wave);
      const mission = rollMission(ev.wave);
      applyMissionVisuals(mission);
      resetWaveBarrels(session);
      const armorBonus = extraArmor();
      if (armorBonus > 0) {
        player.maxHealth = Config.playerMaxHealth + armorBonus;
      } else {
        player.maxHealth = Config.playerMaxHealth;
      }
      player.health = Math.min(player.health, player.maxHealth);
      showBanner(`${t('waveN')} ${ev.wave}`, ev.wave % 5 === 0 ? t('boss') : t('incoming'), 2.2);
      if (mission) {
        showToast(`${mission.icon} ${t(mission.nameKey)} — ${t(mission.descKey)}`);
        addEvent(t(mission.nameKey), mission.icon);
        announceMission(t(mission.nameKey));
      }
      announceWaveNumber(ev.wave);
      sfxWave();
      setMusicIntensity(Math.min(ev.wave / 10, 1));
    } else if (ev.type === 'boss') {
      state.bossAlive = true;
    } else if (ev.type === 'cleared') {
      if (player.damageTakenThisWave === 0) {
        session.untouchedWave = true;
        contractEvent('no-damage-wave');
      }
      showBanner(t('waveCleared'), `+${Math.round(ev.bonus * scoreMultiplier())} ${t('bonus')}`, 2.2);
      clearMission();
      applyMissionVisuals(null);
      sfxWave();
    }
  }
}

function startGame() {
  resetScore();
  resetWaves();
  resetWeapons();
  player.reset();
  enemies.clear();
  projectiles.clear();
  pickups.clear();
  effects.clear();
  resetStats();
  clearKillfeed();
  clearMission();
  applyMissionVisuals(null);
  weather.reset();
  helicopter.forceReady();
  trackMarks.clear();
  resetContracts();
  initContractsPanel();
  rollContracts(1);
  startAmbience();
  if (shouldRunTutorial()) {
    startTutorial();
  }
  session = createSession();
  state.phase = 'playing';
  state.time = 0;
  state.shake = 0;
  state.bossAlive = false;
  phase = 'playing';
  startWave(1);
  setWeaponActive(WeaponState.current);
  setBossBar(false);
  hideOverlay();
  hideBanner();
  startEngine();
  startMusic();
  setMusicIntensity(0.1);
}

function endGame() {
  phase = 'gameover';
  state.phase = 'gameover';
  stopEngine();
  stopMusic();
  stopAmbience();
  stopTutorial(false);
  sfxGameOver();
  session.finished = true;
  session.score = state.score;
  const isRecord = recordGameEnd(state.score, state.kills);
  const lbRank = recordLeaderboard(state.score, state.wave, state.kills);
  checkAchievements(session, onAchievementUnlocked);
  const rankResult = commitRunXp({
    score: state.score,
    kills: state.kills,
    wave: state.wave,
    bossKills: session.bossKills,
    barrels: session.barrels,
    pickups: session.pickups,
    bestCombo: state.bestCombo,
  });
  if (rankResult.rankUp) {
    showToast(`${rankResult.progress.icon} ${t('rankUp')} ${t(rankResult.progress.nameKey)}`, '🎖️');
    sfxAchievement();
  }
  const statsSummary = {
    score: state.score,
    wave: state.wave,
    kills: state.kills,
    bestCombo: state.bestCombo,
  };
  const earnedMedals = computeMedals(statsSummary, session, accuracyPercent() / 100);
  for (const line of medalToastLines(earnedMedals)) {
    showToast(line, '🏅');
  }
  const finalRows = reportRows()
    .concat(rankGameoverRows(rankResult))
    .concat(contractSummaryRows())
    .concat(medalRows(earnedMedals));
  setBossBar(false);
  hideContractsPanel();
  openGameOver(statsSummary, isRecord, lbRank, finalRows);
  announceGameOver();
  if (isRecord) {
    announceRecord();
  }
}

function pauseGame() {
  if (phase !== 'playing') return;
  phase = 'paused';
  state.phase = 'paused';
  openPause();
  suspendAudio();
  stopEngine();
}

function resumeGame() {
  if (phase !== 'paused') return;
  phase = 'playing';
  state.phase = 'playing';
  closeOverlay();
  resumeAudio();
  startEngine();
  lastTime = performance.now();
}

function toMenu() {
  phase = 'menu';
  state.phase = 'menu';
  stopEngine();
  stopMusic();
  stopAmbience();
  setBossBar(false);
  hideContractsPanel();
  openMenu();
}

async function ensureSamples() {
  initAudio();
  applyVolumes(getSettings());
  if (samplesLoaded || samplesLoading) return;
  samplesLoading = true;
  try {
    await loadSamples();
    samplesLoaded = true;
  } catch (e) {
    samplesLoaded = false;
  }
  samplesLoading = false;
}

function togglePause() {
  if (phase === 'playing') {
    pauseGame();
  } else if (phase === 'paused') {
    resumeGame();
  }
}

function updateCamera(dt) {
  cameraTargetPos.set(
    player.pos.x + CAMERA_OFFSET.x,
    CAMERA_OFFSET.y,
    player.pos.z + CAMERA_OFFSET.z,
  );
  camera.position.lerp(cameraTargetPos, Math.min(1, dt * 5));

  if (state.shake > 0 && getSettings().cameraShake !== false) {
    state.shake = Math.max(0, state.shake - dt * 2.2);
    const s = state.shake * 0.5;
    camera.position.x += (Math.random() - 0.5) * s;
    camera.position.y += (Math.random() - 0.5) * s * 0.6;
    camera.position.z += (Math.random() - 0.5) * s;
  }

  cameraTargetLook.set(player.pos.x + CAMERA_LOOK_OFFSET.x, 0, player.pos.z + CAMERA_LOOK_OFFSET.z);
  camera.lookAt(cameraTargetLook);
}

function updateKeyboardShortcuts() {
  if (isKeyDown('Digit1')) switchWeapon('cannon');
  if (isKeyDown('Digit2')) switchWeapon('machinegun');
  if (isKeyDown('Digit3')) switchWeapon('rockets');
}

function applyGamepad() {
  const result = pollGamepad();
  if (!result) return;
  const { pad, gamepadState: gp } = result;

  if (Math.abs(gp.moveX) > 0 || Math.abs(gp.moveY) > 0) {
    inputState.moveX = gp.moveX;
    inputState.moveY = gp.moveY;
  }
  if (gp.aimActive) {
    inputState.aimX = gp.aimX;
    inputState.aimY = gp.aimY;
    inputState.aimActive = true;
  }
  if (gp.firing) {
    inputState.firing = true;
  }

  if (buttonPressed(pad, 4)) switchWeapon('cannon');
  if (buttonPressed(pad, 5)) switchWeapon('machinegun');
  if (buttonPressed(pad, 3)) switchWeapon('rockets');
  if (buttonPressed(pad, 9)) togglePause();
}

function tick() {
  requestAnimationFrame(tick);
  const now = performance.now();
  let dt = (now - lastTime) / 1000;
  lastTime = now;
  dt = Math.min(dt, 0.05);

  checkPauseKeys();

  if (phase === 'playing') {
    state.time += dt;

    updateKeyboardShortcuts();
    applyGamepad();
    player.update(dt, camera, tryFire);
    enemies.update(dt, player, enemyFireShell, handleEnemyDeath);
    updateBosses(dt, enemies.list, bossApi);
    projectiles.update(dt, player, enemies, projectileCallbacks);
    pickups.update(dt, player, handlePickup);
    updateCombo(dt);

    const waveEvents = updateWaves(dt, spawnEnemyOfType, enemies.list.length);
    handleWaveEvents(waveEvents);

    updateEngine(dt, Math.abs(player.speed) / player.maxSpeed, Math.abs(player.speed) > 0.5);
    updateCamera(dt);
    particles.update(dt);
    effects.update(dt);
    damageNumbers.update(dt);
    weather.update(dt);
    trackMarks.update(dt);
    updateTutorial(dt);
    updateAmbience(dt, Math.min(state.wave / 10, 1));
    setAmbienceIntensity(Math.min(state.wave / 10, 1));
    if (isTutorialActive() && state.wave > 1) {
      stopTutorial(true);
      session.tutorialDone = true;
      checkAchievements(session, onAchievementUnlocked);
    }
    if (Math.abs(player.speed) > 2) {
      trackMarks.stamp(player.pos.x, player.pos.z, player.heading);
    }
    if (player.health <= 2 && Math.random() < dt * 4) {
      effects.smokePuff(new THREE.Vector3(player.pos.x, 1.4, player.pos.z), 1.2, 1.4, 0.15);
    }
    for (const e of enemies.list) {
      if (e.health <= e.maxHealth * 0.35 && Math.random() < dt * 3) {
        effects.smokePuff(new THREE.Vector3(e.pos.x, 1.4, e.pos.z), 1.1, 1.3, 0.18);
      }
    }
    helicopter.update(dt, effects);
    if (helicopter.ready() && state.wave >= 2) {
      helicopter.trigger((dropPos) => {
        pickups.spawn(rollPickupType(), dropPos);
        heliDropPending = true;
        addEvent(t('supplyHelicopter'), '🚁');
        sfxPickup();
      });
    }
    trackTime(dt);
    trackDistance(Math.abs(player.speed) * dt);
    contractDistanceAccum += Math.abs(player.speed) * dt;
    if (contractDistanceAccum >= 25) {
      contractEvent('distance', contractDistanceAccum);
      contractDistanceAccum = 0;
    }
    updateHud(player);

    const boss = enemies.getBoss();
    if (boss) {
      setBossBar(true, boss.health / boss.maxHealth);
    } else if (state.bossAlive) {
      setBossBar(false);
    }

    if (player.health <= 0) {
      endGame();
    }

    minimap.draw(player, enemies, projectiles, world.obstacles, pickups);
  } else if (phase === 'paused') {
    updateCamera(0.0001);
  } else {
    cinematic.update(dt, player.pos.x, player.pos.z);
    particles.update(dt);
    effects.update(dt);
    damageNumbers.update(dt);
    weather.update(dt);
  }

  renderer.render(scene, camera);
}

let lastPauseKeyState = false;

function checkPauseKeys() {
  const pressed = isKeyDown('KeyP') || isKeyDown('Escape');
  if (pressed && !lastPauseKeyState) {
    togglePause();
  }
  lastPauseKeyState = pressed;
}

function applyQuality(quality) {
  if (quality === 'high') {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
  } else {
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;
  }
}

function applyStaticLang() {
  document.title = t('title');
  setWeaponActive(WeaponState.current);
}

initMenus({
  onStart: async () => {
    await ensureSamples();
    startGame();
  },
  onResume: resumeGame,
  onRestart: async () => {
    await ensureSamples();
    startGame();
  },
  onToMenu: toMenu,
  onQualityChange: applyQuality,
});

registerLangChangeHandler(() => {
  applyStaticLang();
});

bindWeaponButtons((id) => {
  if (switchWeapon(id)) {
    setWeaponActive(id);
  }
});
bindPauseButton(togglePause);
bindOverlayButtons((action) => {
  setAchievementItems(buildAchievementItems(t));
  handleOverlayAction(action);
});

setAchievementItems(buildAchievementItems(t));

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && phase === 'playing') {
    pauseGame();
  }
});

const bootSettings = getSettings();
setLang(bootSettings.lang || 'ru');
applyVolumes(bootSettings);
applyQuality(bootSettings.quality);
applyStaticLang();
openMenu();
tick();
