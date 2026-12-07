import * as THREE from 'three';
import { makeSmokeTexture, makeFlashTexture } from './textures.js';

const MAX_FLASHES = 8;
const MAX_SMOKE_SPRITES = 24;
const MAX_DECALS = 26;
const MAX_SHOCKWAVES = 6;

export class Effects {
  constructor(scene, particles) {
    this.scene = scene;
    this.particles = particles;
    this.flashes = [];
    this.smokes = [];
    this.emitters = [];
    this.decals = [];
    this.decalCursor = 0;
    this.shockwaves = [];

    this.shockGeometry = new THREE.RingGeometry(0.85, 1.0, 32);
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const material = new THREE.MeshBasicMaterial({
        color: 0xffd9a0,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const ring = new THREE.Mesh(this.shockGeometry, material);
      ring.rotation.x = -Math.PI / 2;
      ring.visible = false;
      scene.add(ring);
      this.shockwaves.push({ mesh: ring, life: 0, maxLife: 1, radius: 1 });
    }

    this.flashTexture = makeFlashTexture();
    this.smokeTexture = makeSmokeTexture();

    for (let i = 0; i < MAX_FLASHES; i++) {
      const material = new THREE.SpriteMaterial({
        map: this.flashTexture,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sprite = new THREE.Sprite(material);
      sprite.visible = false;
      scene.add(sprite);
      this.flashes.push({ sprite, life: 0, maxLife: 1 });
    }

    this.decalGeometry = new THREE.CircleGeometry(2.2, 18);
    for (let i = 0; i < MAX_DECALS; i++) {
      const material = new THREE.MeshBasicMaterial({
        color: 0x14100a,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const decal = new THREE.Mesh(this.decalGeometry, material);
      decal.rotation.x = -Math.PI / 2;
      decal.visible = false;
      scene.add(decal);
      this.decals.push(decal);
    }
  }

  flash(position, scale = 3, life = 0.09) {
    let slot = this.flashes.find((f) => f.life <= 0);
    if (!slot) slot = this.flashes[0];
    slot.sprite.position.copy(position);
    slot.sprite.scale.setScalar(scale);
    slot.sprite.visible = true;
    slot.sprite.material.opacity = 0.95;
    slot.life = life;
    slot.maxLife = life;
  }

  scorch(position, radius = 2.2) {
    const decal = this.decals[this.decalCursor];
    this.decalCursor = (this.decalCursor + 1) % this.decals.length;
    decal.position.set(position.x, 0.04 + Math.random() * 0.01, position.z);
    decal.rotation.z = Math.random() * Math.PI;
    decal.scale.setScalar(radius / 2.2);
    decal.material.opacity = 0.55;
    decal.visible = true;
  }

  smokePuff(position, scale = 2, life = 1.6, dark = 0.2) {
    if (this.smokes.length >= MAX_SMOKE_SPRITES) {
      const oldest = this.smokes.shift();
      oldest.sprite.visible = false;
    }
    const material = new THREE.SpriteMaterial({
      map: this.smokeTexture,
      color: new THREE.Color(dark, dark, dark),
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(material);
    sprite.position.copy(position);
    sprite.position.y += 0.6;
    sprite.scale.setScalar(scale);
    this.scene.add(sprite);
    this.smokes.push({ sprite, life, maxLife: life, rise: 1.4, drift: (Math.random() - 0.5) * 1.4 });
  }

  explosionSmall(position) {
    this.particles.fireball(position, 16, 7);
    this.particles.sparks(position, 0xffcf70, 8, 12);
    this.particles.smokeColumn(position, 3);
    this.flash(position, 2.4, 0.08);
  }

  explosionMedium(position) {
    this.particles.fireball(position, 28, 10);
    this.particles.sparks(position, 0xffb050, 14, 16);
    this.particles.debris(position, 0x5a4632, 10, 9);
    this.particles.smokeColumn(position, 5);
    this.flash(position, 3.6, 0.1);
  }

  explosionBig(position) {
    this.particles.fireball(position, 46, 14);
    this.particles.sparks(position, 0xff9040, 22, 20);
    this.particles.debris(position, 0x4a3828, 16, 12);
    this.particles.smokeColumn(position, 8, 0.12);
    this.flash(position, 5.5, 0.14);
    this.scorch(position, 3.2);
  }

  addSmokeEmitter(position, duration) {
    this.emitters.push({ position: position.clone(), until: duration });
  }

  shockwave(position, radius = 5.5, life = 0.45, color = 0xffd9a0) {
    let slot = this.shockwaves.find((s) => s.life <= 0);
    if (!slot) slot = this.shockwaves[0];
    slot.mesh.position.set(position.x, 0.12, position.z);
    slot.mesh.material.color.setHex(color);
    slot.mesh.scale.setScalar(0.6);
    slot.mesh.visible = true;
    slot.mesh.material.opacity = 0.85;
    slot.life = life;
    slot.maxLife = life;
    slot.radius = radius;
  }

  muzzleCloud(position) {
    this.smokePuff(position, 1.1, 0.55, 0.05);
    this.particles.sparks(position, 0xffe0a0, 3, 6);
  }

  exhaustPuff(position) {
    this.smokePuff(position, 1.4, 0.7, 0.12);
  }

  explosionHuge(position) {
    this.explosionBig(position);
    this.shockwave(position, 9, 0.6, 0xffc080);
    this.flash(position, 8, 0.2);
    this.particles.fireball(new THREE.Vector3(position.x, position.y + 1, position.z), 26, 11);
    this.scorch(position, 4.6);
  }

  updateShockwaves(dt) {
    for (const s of this.shockwaves) {
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.mesh.visible = false;
        continue;
      }
      const k = 1 - s.life / s.maxLife;
      s.mesh.scale.setScalar(0.6 + k * s.radius);
      s.mesh.material.opacity = 0.85 * (1 - k);
    }
  }

  update(dt) {
    for (const f of this.flashes) {
      if (f.life <= 0) continue;
      f.life -= dt;
      if (f.life <= 0) {
        f.sprite.visible = false;
      } else {
        f.sprite.material.opacity = 0.95 * (f.life / f.maxLife);
      }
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
      s.sprite.material.opacity = 0.7 * k;
      s.sprite.scale.multiplyScalar(1 + dt * 0.6);
    }

    for (let i = this.emitters.length - 1; i >= 0; i--) {
      const e = this.emitters[i];
      e.until -= dt;
      if (e.until <= 0) {
        this.emitters.splice(i, 1);
        continue;
      }
      if (Math.random() < dt * 6) {
        this.particles.smokeColumn(e.position, 1, 0.13);
        if (Math.random() < 0.4) this.smokePuff(e.position, 1.6, 2.0, 0.1);
      }
    }

    this.updateShockwaves(dt);
  }

  clear() {
    for (const f of this.flashes) {
      f.life = 0;
      f.sprite.visible = false;
    }
    for (const s of this.smokes) {
      this.scene.remove(s.sprite);
      s.sprite.material.dispose();
    }
    this.smokes = [];
    this.emitters = [];
    for (const s of this.shockwaves) {
      s.life = 0;
      s.mesh.visible = false;
      s.mesh.material.opacity = 0;
    }
    for (const d of this.decals) {
      d.visible = false;
      d.material.opacity = 0;
    }
    this.particles.clear();
  }
}
