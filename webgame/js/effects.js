import * as THREE from 'three';

const BURST_COUNT = 40;
const MAX_BURSTS = 6;

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.bursts = [];

    this.burstGeo = new THREE.BufferGeometry();
    this.burstGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BURST_COUNT * 3), 3));
    this.burstGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(BURST_COUNT * 3), 3));
    this.burstMat = new THREE.PointsMaterial({
      size: 0.45,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }

  explode(position, colorA, colorB, speed = 14) {
    if (this.bursts.length >= MAX_BURSTS) {
      const oldest = this.bursts.shift();
      this.scene.remove(oldest.points);
    }

    const geo = this.burstGeo.clone();
    const pos = geo.attributes.position.array;
    const col = geo.attributes.color.array;
    const velocities = [];

    const ca = new THREE.Color(colorA);
    const cb = new THREE.Color(colorB);

    for (let i = 0; i < BURST_COUNT; i++) {
      pos[i * 3] = position.x;
      pos[i * 3 + 1] = position.y;
      pos[i * 3 + 2] = position.z;

      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize()
        .multiplyScalar(speed * (0.35 + Math.random() * 0.65));
      velocities.push(dir);

      const mix = Math.random();
      const c = ca.clone().lerp(cb, mix);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;

    const points = new THREE.Points(geo, this.burstMat.clone());
    this.scene.add(points);
    this.bursts.push({ points, velocities, life: 1.1, maxLife: 1.1 });
  }

  update(dt) {
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.points);
        this.bursts.splice(i, 1);
        continue;
      }

      const pos = b.points.geometry.attributes.position.array;
      for (let j = 0; j < pos.length / 3; j++) {
        pos[j * 3] += b.velocities[j].x * dt;
        pos[j * 3 + 1] += b.velocities[j].y * dt;
        pos[j * 3 + 2] += b.velocities[j].z * dt;
      }
      b.points.geometry.attributes.position.needsUpdate = true;
      b.points.material.opacity = Math.max(0, b.life / b.maxLife);
      b.points.material.size = 0.45 * (0.4 + b.life / b.maxLife);
    }
  }

  clear() {
    for (const b of this.bursts) this.scene.remove(b.points);
    this.bursts = [];
  }
}

export function createStarfield(scene) {
  const count = 1400;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const palette = [new THREE.Color(0xbfd8ff), new THREE.Color(0xffe9c9), new THREE.Color(0xc9b6ff)];

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() * 2 - 1) * 90;
    positions[i * 3 + 1] = (Math.random() * 2 - 1) * 60;
    positions[i * 3 + 2] = -Math.random() * 260 + 20;
    const c = palette[(Math.random() * palette.length) | 0];
    const dim = 0.35 + Math.random() * 0.65;
    colors[i * 3] = c.r * dim;
    colors[i * 3 + 1] = c.g * dim;
    colors[i * 3 + 2] = c.b * dim;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const stars = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.55,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  }));

  scene.add(stars);
  return stars;
}

export function updateStarfield(stars, dt, speed) {
  stars.position.z += speed * dt * 0.6;
  if (stars.position.z > 260) stars.position.z -= 260;
}

export function createNebula(scene) {
  const group = new THREE.Group();
  const specs = [
    { color: 0x1a2a6e, scale: 60, pos: [-40, 18, -200] },
    { color: 0x4a1a6e, scale: 48, pos: [45, -14, -220] },
    { color: 0x0e3a5e, scale: 70, pos: [5, 26, -240] },
  ];
  for (const s of specs) {
    const spriteMat = new THREE.SpriteMaterial({
      color: s.color,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.setScalar(s.scale);
    sprite.position.set(...s.pos);
    group.add(sprite);
  }
  scene.add(group);
  return group;
}
