import * as THREE from 'three';
import { Config, state, resetState, startWave, updateWaves, saveBest } from './game.js';
import { createWorld } from './world.js';
import { createTank } from './tank.js';
import { PlayerTank } from './player.js';
import { EnemyManager } from './enemies.js';
import { ProjectileManager } from './projectiles.js';
import { Effects } from './effects.js';
import { PickupManager } from './pickups.js';
import { Minimap } from './minimap.js';
import { initInput } from './input.js';
import {
  initAudio, startEngine, stopEngine, setEngine, startAmbient,
  sfxShot, sfxExplosion, sfxClank, sfxWave, sfxRepair, sfxGameOver,
} from './audio.js';
import {
  initHud, updateHud, showBanner, showMenu, showGameOver, hideOverlay, onOverlayButton, flashDamage,
} from './hud.js';

const app = document.getElementById('app');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xd8bd90, 70, 260);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 600);

scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x8a7455, 0.9));
const sun = new THREE.DirectionalLight(0xfff0d0, 2.0);
sun.position.set(60, 80, 30);
scene.add(sun);

const { obstacles } = createWorld(scene);

const playerMesh = createTank({
  base: '#5a6b45',
  blotchA: '#42502f',
  blotchB: '#6e7a4e',
  turret: '#616f49',
});
scene.add(playerMesh);
const player = new PlayerTank(playerMesh, obstacles);

const enemies = new EnemyManager(scene, obstacles);
const projectiles = new ProjectileManager(scene);
const effects = new Effects(scene);
const pickups = new PickupManager(scene);

const minimap = new Minimap(document.getElementById('minimap'));
initInput();
initHud();

const vCamTarget = new THREE.Vector3();
const vLookTarget = new THREE.Vector3();
const vLookSmoothed = new THREE.Vector3(0, 0, 0);
const vMuzzle = new THREE.Vector3();
const vBurst = new THREE.Vector3();

const callbacks = {
  obstacles,
  onWallHit(position) {
    effects.explosion(position, 0xd8c090, 0x8a7455, 8);
    effects.smokePuff(position, 1.2, 0.7, 0.3);
  },
  onTankHit(position, kind, killed) {
    if (kind === 'enemy') {
      if (killed) {
        effects.explosion(position, 0xffb040, 0xff4418, 18);
        effects.explosion(vBurst.set(position.x, 1.5, position.z), 0x552211, 0x110800, 10);
        effects.scorch(position);
        effects.addSmokeEmitter(position, 7);
        sfxExplosion();
        state.shake = Math.max(state.shake, 0.25);
        if (Math.random() < 0.28) {
          pickups.spawnRepair(position);
        }
      } else {
        effects.explosion(position, 0xffd070, 0xff8830, 9);
        sfxClank();
      }
    } else {
      effects.explosion(position, 0xff5533, 0xffaa22, 15);
      effects.smokePuff(position, 2.4, 1.4, 0.18);
      sfxExplosion();
      flashDamage();
      state.shake = Math.max(state.shake, 0.5);
    }
  },
};

function firePlayerShell(tank) {
  projectiles.spawn('player', tank, Config.playerShellSpeed, 1);
  tank.muzzleWorld(vMuzzle);
  effects.muzzleFlash(vMuzzle);
  sfxShot(false);
  state.shake = Math.max(state.shake, 0.12);
}

function fireEnemyShell(tank) {
  projectiles.spawn('enemy', tank, Config.enemyShellSpeed, 1);
  tank.muzzleWorld(vMuzzle);
  effects.muzzleFlash(vMuzzle);
  sfxShot(true);
}

function spawnEnemy() {
  const enemy = enemies.spawn(Math.max(1, state.wave), player.pos);
  effects.smokePuff(enemy.pos, 2.0, 1.0, 0.2);
}

function startGame() {
  initAudio();
  startEngine();
  startAmbient();
  resetState();
  startWave(1);
  player.reset();
  enemies.clear();
  projectiles.clear();
  effects.clear();
  pickups.clear();
  playerMesh.visible = true;
  hideOverlay();
  showBanner('ВОЛНА 1', 'Противник на подходе');
  sfxWave();
}

onOverlayButton(startGame);
showMenu();
updateHud(player);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
let deathTimer = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  state.time += dt;

  if (state.phase === 'playing') {
    player.update(dt, camera, firePlayerShell);
    enemies.update(dt, player, fireEnemyShell, () => {});
    projectiles.update(dt, player, enemies, callbacks);
    pickups.update(dt, player, () => {
      if (player.health < player.maxHealth) player.health += 1;
      sfxRepair();
      showBanner('РЕМОНТ', 'Броня восстановлена');
    });
    playerMesh.position.copy(player.pos);

    setEngine(Math.abs(player.speed) / player.maxSpeed);

    const waveEvent = updateWaves(dt, spawnEnemy, enemies.list.length);
    if (waveEvent === 'cleared') {
      showBanner(`ВОЛНА ${state.wave} ЗАЧИЩЕНА`, `+${100 * state.wave} очков`);
      sfxWave();
    } else if (waveEvent === 'wave-start') {
      showBanner(`ВОЛНА ${state.wave}`, 'Держись, командир!');
      sfxWave();
    }

    if (player.health <= 0) {
      saveBest();
      state.phase = 'dying';
      deathTimer = 1.4;
      effects.explosion(player.pos, 0xffb040, 0xff3311, 22);
      effects.explosion(vBurst.set(player.pos.x, 1.5, player.pos.z), 0x662211, 0x140a00, 12);
      effects.scorch(player.pos);
      effects.addSmokeEmitter(player.pos, 12);
      sfxExplosion();
      sfxGameOver();
      stopEngine();
      state.shake = 0.9;
      playerMesh.visible = false;
    }
  } else if (state.phase === 'dying') {
    deathTimer -= dt;
    enemies.update(dt, player, fireEnemyShell, () => {});
    projectiles.update(dt, player, enemies, callbacks);
    setEngine(0);
    if (deathTimer <= 0) {
      state.phase = 'gameover';
      showGameOver();
    }
  } else {
    setEngine(0.15);
  }

  effects.update(dt);

  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.8);

  const f = player.forwardVec(vCamTarget);
  const desiredX = player.pos.x - f.x * 14;
  const desiredZ = player.pos.z - f.z * 14;
  const lerpK = 1 - Math.exp(-dt * 2.6);
  camera.position.x += (desiredX - camera.position.x) * lerpK;
  camera.position.z += (desiredZ - camera.position.z) * lerpK;
  camera.position.y += (9.5 - camera.position.y) * lerpK;

  if (state.shake > 0) {
    const s = state.shake;
    camera.position.x += (Math.random() - 0.5) * s * 2.2;
    camera.position.y += (Math.random() - 0.5) * s * 1.4;
    camera.position.z += (Math.random() - 0.5) * s * 2.2;
  }

  vLookTarget.set(player.pos.x + f.x * 8, 1.6, player.pos.z + f.z * 8);
  vLookSmoothed.lerp(vLookTarget, 1 - Math.exp(-dt * 3.5));
  camera.lookAt(vLookSmoothed);

  sun.position.set(player.pos.x + 60, 80, player.pos.z + 30);

  updateHud(player);
  minimap.draw(player, enemies, projectiles);
  renderer.render(scene, camera);
}

animate();
