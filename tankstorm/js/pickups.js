import * as THREE from 'three';
import { Pickups } from './config.js';

const crateGeometry = new THREE.BoxGeometry(1.25, 1.25, 1.25);
const crossGeometry = new THREE.BoxGeometry(1.4, 0.3, 0.42);
const rocketGeometry = new THREE.ConeGeometry(0.2, 0.85, 8);
const octahedronGeometry = new THREE.OctahedronGeometry(0.62, 0);
const ringGeometry = new THREE.TorusGeometry(0.95, 0.07, 8, 24);

const materialCache = {};

function material(key, options) {
  if (!materialCache[key]) {
    materialCache[key] = new THREE.MeshStandardMaterial(options);
  }
  return materialCache[key];
}

function basicMaterial(key, color) {
  if (!materialCache[key]) {
    materialCache[key] = new THREE.MeshBasicMaterial({ color });
  }
  return materialCache[key];
}

const MATERIALS = {
  repairBox: () => material('repairBox', {
    color: 0x3f7a3a, roughness: 0.55, metalness: 0.25, emissive: 0x1c3a18, emissiveIntensity: 0.55,
  }),
  repairCross: () => basicMaterial('repairCross', 0xc8ffc0),
  rocketBox: () => material('rocketBox', {
    color: 0x6a6f4a, roughness: 0.6, metalness: 0.3, emissive: 0x2c301a, emissiveIntensity: 0.5,
  }),
  rocketTip: () => basicMaterial('rocketTip', 0xa0ff90),
  overclockBody: () => material('overclockBody', {
    color: 0xc7a52a, roughness: 0.3, metalness: 0.7, emissive: 0x5a4408, emissiveIntensity: 0.9,
  }),
  overclockRing: () => basicMaterial('overclockRing', 0xffe066),
  pickupRing: () => basicMaterial('pickupRing', 0xfff2b0),
};

function buildRepairMesh() {
  const group = new THREE.Group();
  const box = new THREE.Mesh(crateGeometry, MATERIALS.repairBox());
  group.add(box);
  const crossH = new THREE.Mesh(crossGeometry, MATERIALS.repairCross());
  crossH.position.z = 0.65;
  group.add(crossH);
  const crossV = new THREE.Mesh(crossGeometry, MATERIALS.repairCross());
  crossV.rotation.z = Math.PI / 2;
  crossV.position.z = 0.65;
  group.add(crossV);
  const crossH2 = crossH.clone();
  crossH2.position.z = -0.65;
  group.add(crossH2);
  const crossV2 = crossV.clone();
  crossV2.position.z = -0.65;
  group.add(crossV2);
  return group;
}

function buildRocketMesh() {
  const group = new THREE.Group();
  const box = new THREE.Mesh(crateGeometry, MATERIALS.rocketBox());
  group.add(box);
  for (const [ox, oz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) {
    const rocket = new THREE.Mesh(rocketGeometry, MATERIALS.rocketBox());
    rocket.rotation.x = -Math.PI / 2;
    rocket.position.set(ox, 0.72, oz);
    group.add(rocket);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.3, 8), MATERIALS.rocketTip());
    tip.position.set(ox, 0.95, oz);
    group.add(tip);
  }
  return group;
}

function buildOverclockMesh() {
  const group = new THREE.Group();
  const core = new THREE.Mesh(octahedronGeometry, MATERIALS.overclockBody());
  group.add(core);
  const ring = new THREE.Mesh(ringGeometry, MATERIALS.overclockRing());
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  return group;
}

const BUILDERS = {
  repair: buildRepairMesh,
  rockets: buildRocketMesh,
  overclock: buildOverclockMesh,
};

export class PickupManager {
  constructor(scene, particles) {
    this.scene = scene;
    this.particles = particles;
    this.list = [];
  }

  spawn(typeId, position) {
    const builder = BUILDERS[typeId];
    if (!builder) return null;
    const def = Pickups[typeId];
    const group = builder();
    const baseY = 0.9;
    group.position.set(position.x, baseY, position.z);
    this.scene.add(group);

    const ring = new THREE.Mesh(ringGeometry, MATERIALS.pickupRing());
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.72;
    group.add(ring);

    const pickup = {
      type: typeId,
      def,
      group,
      baseY,
      life: def.life,
      spin: 1.2 + Math.random() * 0.8,
    };
    this.list.push(pickup);
    return pickup;
  }

  update(dt, player, onPickup) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life -= dt;
      p.group.rotation.y += dt * p.spin;
      p.group.position.y = p.baseY + Math.sin((p.def.life - p.life) * 3) * 0.18;

      const dx = p.group.position.x - player.pos.x;
      const dz = p.group.position.z - player.pos.z;
      const taken = dx * dx + dz * dz < 7.3;
      const expired = p.life <= 0;

      if (taken || expired) {
        if (taken) {
          this.particles.sparks(p.group.position, 0xfff0a0, 10, 7);
          onPickup(p.type, p.group.position);
        }
        this.scene.remove(p.group);
        this.list.splice(i, 1);
      } else if (p.life < 4) {
        p.group.visible = Math.sin(p.life * 10) > -0.3;
      }
    }
  }

  countByType(typeId) {
    return this.list.filter((p) => p.type === typeId).length;
  }

  clear() {
    for (const p of this.list) this.scene.remove(p.group);
    this.list = [];
  }
}

export function rollPickupType(random = Math.random) {
  const total = Object.values(Pickups).reduce((sum, def) => sum + def.dropChance, 0);
  let roll = random() * total;
  for (const [typeId, def] of Object.entries(Pickups)) {
    roll -= def.dropChance;
    if (roll <= 0) return typeId;
  }
  return 'repair';
}
