import * as THREE from 'three';
import { Config, state, resetState, addScore, bumpCombo, saveBest } from './game.js';
import { initInput } from './input.js';
import { createShip, updateShip } from './player.js';
import { EnemyManager } from './enemies.js';
import { Effects, createStarfield, updateStarfield, createNebula } from './effects.js';
import {
  initAudio, startMusic, stopMusic, sfxShoot, sfxHit, sfxExplosion, sfxCrystal, sfxGameOver,
} from './audio.js';
import { initHud, updateHud, showMenu, showGameOver, hideOverlay, onOverlayButton } from './hud.js';

const app = document.getElementById('app');
const boostButton = document.getElementById('boost-btn');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02030a);
scene.fog = new THREE.Fog(0x02030a, 60, 240);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(0, 2.5, Config.cameraZ);
camera.lookAt(0, 0, -30);

scene.add(new THREE.AmbientLight(0x334466, 0.9));
const keyLight = new THREE.DirectionalLight(0x88aaff, 1.4);
keyLight.position.set(-6, 10, 4);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0xff8866, 0.5);
rimLight.position.set(8, -4, -6);
scene.add(rimLight);

const stars = createStarfield(scene);
const nebula = createNebula(scene);
const ship = createShip();
ship.position.set(0, 0, Config.shipZ);
scene.add(ship);

const enemies = new EnemyManager(scene);
const effects = new Effects(scene);

initInput(boostButton);
initHud({
  score: 'hud-score',
  combo: 'hud-combo',
  shield: 'hud-shield',
  speed: 'hud-speed',
  overlay: 'overlay',
  title: 'overlay-title',
  sub: 'overlay-sub',
  stats: 'overlay-stats',
  hint: 'overlay-hint',
  btn: 'overlay-btn',
});

const callbacks = {
  onLaserHit(position) {
    effects.explode(position, 0x66ffcc, 0xffffff, 6);
    sfxHit();
  },
  onAsteroidDestroyed(position, crystal) {
    state.kills += 1;
    bumpCombo();
    const points = crystal ? 150 : 50;
    addScore(points);
    effects.explode(position, crystal ? 0xc06bff : 0xffa640, 0xffffff, 16);
    if (crystal) sfxCrystal(); else sfxExplosion();
  },
  onShipHit(position) {
    effects.explode(position, 0xff4466, 0xffaa00, 20);
    effects.explode(ship.position, 0xff6644, 0x4466ff, 10);
    sfxExplosion();
    if (state.shield <= 0) {
      saveBest();
      sfxGameOver();
      stopMusic();
      setTimeout(showGameOver, 400);
      state.phase = 'dying';
    }
  },
};

function startGame() {
  initAudio();
  resetState();
  baseSpeedAcc = Config.baseSpeed;
  boostSmooth = 1;
  enemies.clear();
  effects.clear();
  ship.position.set(0, 0, Config.shipZ);
  hideOverlay();
  startMusic();
}

onOverlayButton(startGame);
showMenu();
updateHud();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
let shakeTime = 0;
let baseSpeedAcc = Config.baseSpeed;
let boostSmooth = 1;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  state.time += dt;

  const menuLike = state.phase === 'menu' || state.phase === 'gameover';

  if (state.phase === 'playing') {
    baseSpeedAcc += dt * 0.55;
    const boostTarget = state.boost ? Config.boostFactor : 1;
    boostSmooth += (boostTarget - boostSmooth) * Math.min(1, dt * 3);
    state.speed = baseSpeedAcc * boostSmooth;

    if (state.invuln > 0) state.invuln -= dt;

    state.fireTimer -= dt;
    if (state.fireTimer <= 0) {
      state.fireTimer = Config.fireInterval;
      enemies.fireLasers(ship);
      sfxShoot();
    }

    enemies.update(dt, callbacks);
    updateShip(ship, dt);
  } else if (menuLike) {
    enemies.update(dt, callbacks);
    updateStarfield(stars, dt, 12);
    ship.position.x = Math.sin(state.time * 0.7) * 2.4;
    ship.position.y = Math.sin(state.time * 1.1) * 0.8;
    ship.rotation.z = Math.sin(state.time * 0.7) * 0.18;
    ship.rotation.y = -Math.sin(state.time * 0.7) * 0.12;
    const flick = 0.8 + Math.sin(state.time * 9) * 0.25;
    for (const ex of ship.userData.exhausts) ex.scale.set(1, flick, 1);
  } else {
    enemies.update(dt, callbacks);
  }

  if (state.phase !== 'menu') {
    updateStarfield(stars, dt, state.speed * 0.8);
  }

  effects.update(dt);
  nebula.rotation.z += dt * 0.004;

  if (state.phase === 'dying') {
    shakeTime = Math.max(shakeTime, 0.3);
    ship.visible = Math.sin(state.time * 30) > 0;
  }

  if (shakeTime > 0) {
    shakeTime -= dt;
    const s = shakeTime * 0.6;
    camera.position.x = (Math.random() - 0.5) * s;
    camera.position.y = 2.5 + (Math.random() - 0.5) * s;
  } else {
    camera.position.x = ship.position.x * 0.25;
    camera.position.y = 2.5 + ship.position.y * 0.15;
  }
  camera.lookAt(ship.position.x * 0.4, ship.position.y * 0.4, -30);

  updateHud();
  renderer.render(scene, camera);
}

animate();
