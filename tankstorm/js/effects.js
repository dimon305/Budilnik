import * as THREE from 'three';
import { makeSmokeTexture, makeFlashTexture } from './textures.js';

const BURST_COUNT = 30;
const MAX_BURSTS = 10;

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.bursts = [];
    this.smokes = [];
    this.emitters = [];
    this.decals = [];

    this.burstGeometry = new THREE.BufferGeometry();
    this.burstGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BURST_COUNT * 3), 3));
    this.burstGeometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(BURST_COUNT * 3), 3));
    this.burstMaterialBase = new THREE.PointsMaterial({
      size: 0.7,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.smokeTexture = makeSmokeTexture();
    this.flashTexture = makeFlashTexture();
    this.decalGeometry = new THREE.CircleGeometry(2.2, 16);
  }

  explosion(position, colorA = 0xffa640, colorB = 0xff5522, speed = 14) {
    if (this.bursts.length >= MAX_BURSTS) {
      const oldest = this.bursts.shift();
      this.scene.remove(oldest.points);
      oldest.points.geometry.dispose();
    }

    const geo = this.burstGeometry.clone();
    const pos = geo.attributes.position.array;
    const col = geo.attributes.color.array;
    const velocities = [];
    const ca = new THREE.Color(colorA);
    const cb = new THREE.Color(colorB);

    for (let i = 0; i < BURST_COUNT; i++) {
      pos[i * 3] = position.x;
      pos[i * 3 + 1] = position.y;
      pos[i * 3 + 2] = position.z;

      const dir = new THREE.Vector3(
        Math.random() - 0.5,
        Math.random() * 0.7,
        Math.random() - 0.5,
      ).normalize().multiplyScalar(speed * (0.3 + Math.random() * 0.7));
      velocities.push(dir);

      const c = ca.clone().lerp(cb, Math.random());
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;

    const points = new THREE.Points(geo, this.burstMaterialBase.clone());
    this.scene.add(points);
    this.bursts.push({ points, velocities, life: 0.9, maxLife: 0.9 });
  }

  smokePuff(position, scale = 2.2, life = 1.6, dark = 0.25) {
    const material = new THREE.SpriteMaterial({
      map: this.smokeTexture,
      color: new THREE.Color(dark, dark, dark),
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(material);
    sprite.position.copy(position);
    sprite.position.y += 0.5;
    sprite.scale.setScalar(scale);
    this.scene.add(sprite);
    this.smokes.push({
      sprite,
      life,
      maxLife: life,
      rise: 1.2 + Math.random() * 0.8,
      drift: (Math.random() - 0.5) * 1.2,
    });
  }

  muzzleFlash(position) {
    const material = new THREE.SpriteMaterial({
      map: this.flashTexture,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(material);
    sprite.position.copy(position);
    sprite.scale.setScalar(2.6);
    this.scene.add(sprite);
    this.smokes.push({ sprite, life: 0.08, maxLife: 0.08, rise: 0, drift: 0 });
  }

  scorch(position) {
    const material = new THREE.MeshBasicMaterial({
      color: 0x0a0906,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
    const decal = new THREE.Mesh(this.decalGeometry, material);
    decal.rotation.x = -Math.PI / 2;
    decal.rotation.z = Math.random() * Math.PI;
    decal.position.set(position.x, 0.03, position.z);
    this.scene.add(decal);
    this.decals.push({ decal, life: 24, maxLife: 24 });
  }

  addSmokeEmitter(position, duration) {
    this.emitters.push({ position: position.clone(), until: duration });
  }

  update(dt) {
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.points);
        b.points.geometry.dispose();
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
      const k = b.life / b.maxLife;
      b.points.material.opacity = k;
      b.points.material.size = 0.7 * (0.5 + k);
    }

    for (let i = this.smokes.length - 1; i >= 0; i--) {
      const s = this.smokes[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.sprite);
        s.sprite.material.dispose();
        this.smokes.splice(i, 1);
        continue;
      }
      const k = s.life / s.maxLife;
      s.sprite.position.y += s.rise * dt;
      s.sprite.position.x += s.drift * dt;
      s.sprite.material.opacity = 0.75 * k;
      s.sprite.scale.multiplyScalar(1 + dt * 0.7);
    }

    for (let i = this.emitters.length - 1; i >= 0; i--) {
      const e = this.emitters[i];
      e.until -= dt;
      if (e.until <= 0) {
        this.emitters.splice(i, 1);
        continue;
      }
      if (Math.random() < dt * 7) {
        this.smokePuff(e.position, 1.8, 2.2, 0.12);
      }
    }

    for (let i = this.decals.length - 1; i >= 0; i--) {
      const d = this.decals[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.scene.remove(d.decal);
        d.decal.material.dispose();
        this.decals.splice(i, 1);
        continue;
      }
      if (d.life < 5) {
        d.decal.material.opacity = 0.5 * (d.life / 5);
      }
    }
  }

  clear() {
    for (const b of this.bursts) {
      this.scene.remove(b.points);
      b.points.geometry.dispose();
    }
    for (const s of this.smokes) {
      this.scene.remove(s.sprite);
      s.sprite.material.dispose();
    }
    for (const d of this.decals) {
      this.scene.remove(d.decal);
      d.decal.material.dispose();
    }
    this.bursts = [];
    this.smokes = [];
    this.emitters = [];
    this.decals = [];
  }
}
