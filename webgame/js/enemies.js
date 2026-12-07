import * as THREE from 'three';
import { Config, state, hitShip, breakCombo } from './game.js';
import { shipMuzzlePositions } from './player.js';

const asteroidGeometries = [
  new THREE.IcosahedronGeometry(1, 1),
  new THREE.DodecahedronGeometry(1, 0),
  new THREE.OctahedronGeometry(1, 1),
];

const rockMaterials = [
  new THREE.MeshStandardMaterial({ color: 0x8a7f70, roughness: 0.95, metalness: 0.05, flatShading: true }),
  new THREE.MeshStandardMaterial({ color: 0x6f7a8c, roughness: 0.9, metalness: 0.15, flatShading: true }),
  new THREE.MeshStandardMaterial({ color: 0x7d6a5a, roughness: 0.85, metalness: 0.2, flatShading: true }),
];

const iceMaterial = new THREE.MeshStandardMaterial({
  color: 0x9fd8ff, roughness: 0.35, metalness: 0.1, flatShading: true,
  emissive: 0x1a4a66, emissiveIntensity: 0.6,
});

const crystalMaterial = new THREE.MeshStandardMaterial({
  color: 0xc06bff, roughness: 0.3, metalness: 0.3, flatShading: true,
  emissive: 0x5a1a99, emissiveIntensity: 0.8,
});

const laserMaterial = new THREE.MeshBasicMaterial({ color: 0x66ffcc });
const laserGeometry = new THREE.CylinderGeometry(0.06, 0.06, 1.6, 5);
laserGeometry.rotateX(Math.PI / 2);

export class EnemyManager {
  constructor(scene) {
    this.scene = scene;
    this.asteroids = [];
    this.lasers = [];
    this.spawnTimer = 0.5;
  }

  spawnAsteroid() {
    const kindRoll = Math.random();
    const material = kindRoll < 0.12 ? crystalMaterial : (kindRoll < 0.3 ? iceMaterial : rockMaterials[(Math.random() * rockMaterials.length) | 0]);
    const mesh = new THREE.Mesh(asteroidGeometries[(Math.random() * asteroidGeometries.length) | 0], material);
    const scale = kindRoll < 0.12 ? 0.55 + Math.random() * 0.3 : 0.8 + Math.random() * 1.7;
    mesh.scale.setScalar(scale);
    mesh.position.set(
      (Math.random() * 2 - 1) * (Config.fieldHalfWidth + 3),
      (Math.random() * 2 - 1) * (Config.fieldHalfHeight + 2),
      Config.spawnZ,
    );
    mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);

    const a = {
      mesh,
      radius: scale,
      hp: kindRoll < 0.12 ? 1 : (scale > 2 ? 3 : 2),
      crystal: kindRoll < 0.12,
      spin: new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2),
      drift: new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2, 0),
    };
    this.scene.add(mesh);
    this.asteroids.push(a);
  }

  fireLasers(ship) {
    for (const pos of shipMuzzlePositions(ship)) {
      const laser = new THREE.Mesh(laserGeometry, laserMaterial);
      laser.position.copy(pos);
      this.scene.add(laser);
      this.lasers.push({ mesh: laser });
    }
  }

  update(dt, callbacks) {
    if (state.phase === 'playing') {
      this.spawnTimer -= dt;
      const interval = Math.max(0.32, 0.95 - state.time * 0.012);
      if (this.spawnTimer <= 0 && this.asteroids.length < Config.maxAsteroids) {
        this.spawnTimer = interval;
        this.spawnAsteroid();
        if (state.time > 40 && Math.random() < 0.3) this.spawnAsteroid();
      }
    }

    const speed = state.speed;

    for (let i = this.asteroids.length - 1; i >= 0; i--) {
      const a = this.asteroids[i];
      a.mesh.position.z += speed * dt;
      a.mesh.position.x += a.drift.x * dt;
      a.mesh.position.y += a.drift.y * dt;
      a.mesh.rotation.x += a.spin.x * dt;
      a.mesh.rotation.y += a.spin.y * dt;

      if (state.phase === 'playing' && a.mesh.position.z > Config.shipZ - a.radius - 0.6 && a.mesh.position.z < Config.shipZ + a.radius + 1.4) {
        const dx = a.mesh.position.x - ship.position.x;
        const dy = a.mesh.position.y - ship.position.y;
        if (dx * dx + dy * dy < (a.radius + 0.7) * (a.radius + 0.7)) {
          if (hitShip()) {
            callbacks.onShipHit(a.mesh.position);
            this.removeAsteroid(i);
            continue;
          }
        }
      }

      if (a.mesh.position.z > Config.killZ) {
        if (state.phase === 'playing' && !a.crystal) breakCombo();
        this.removeAsteroid(i);
      }
    }

    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i];
      l.mesh.position.z -= Config.laserSpeed * dt;

      let consumed = false;
      for (let j = this.asteroids.length - 1; j >= 0; j--) {
        const a = this.asteroids[j];
        const dz = Math.abs(l.mesh.position.z - a.mesh.position.z);
        if (dz > a.radius + 1.2) continue;
        const dx = l.mesh.position.x - a.mesh.position.x;
        const dy = l.mesh.position.y - a.mesh.position.y;
        if (dx * dx + dy * dy < (a.radius + 0.25) * (a.radius + 0.25)) {
          a.hp -= 1;
          consumed = true;
          callbacks.onLaserHit(l.mesh.position);
          if (a.hp <= 0) {
            callbacks.onAsteroidDestroyed(a.mesh.position, a.crystal);
            this.removeAsteroid(j);
          }
          break;
        }
      }

      if (consumed || l.mesh.position.z < Config.spawnZ - 10) {
        this.scene.remove(l.mesh);
        this.lasers.splice(i, 1);
      }
    }
  }

  removeAsteroid(index) {
    const a = this.asteroids[index];
    this.scene.remove(a.mesh);
    this.asteroids.splice(index, 1);
  }

  clear() {
    for (const a of this.asteroids) this.scene.remove(a.mesh);
    for (const l of this.lasers) this.scene.remove(l.mesh);
    this.asteroids = [];
    this.lasers = [];
    this.spawnTimer = 0.5;
  }
}
