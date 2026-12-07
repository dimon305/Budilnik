import * as THREE from 'three';

export class ParticlePool {
  constructor(scene, count, opts = {}) {
    this.count = count;
    this.positions = new Float32Array(count * 3);
    this.colors = new Float32Array(count * 3);
    this.sizes = new Float32Array(count);

    this.velocities = new Float32Array(count * 3);
    this.lifes = new Float32Array(count);
    this.maxLifes = new Float32Array(count);
    this.gravities = new Float32Array(count);
    this.drags = new Float32Array(count);
    this.baseSizes = new Float32Array(count);
    this.baseColors = new Float32Array(count * 3);
    this.cursor = 0;
    this.alive = 0;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(this.sizes, 1));

    const material = new THREE.PointsMaterial({
      size: 1,
      vertexColors: true,
      transparent: true,
      opacity: opts.opacity !== undefined ? opts.opacity : 1,
      depthWrite: false,
      blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      sizeAttenuation: true,
    });

    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
    scene.add(this.points);

    this.baseSizeScale = opts.sizeScale || 0.5;
    for (let i = 0; i < count; i++) {
      this.positions[i * 3 + 1] = -1000;
      this.lifes[i] = 0;
    }
  }

  emit(position, velocity, color, size, life, gravity = 0, drag = 0) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.count;

    this.positions[i * 3] = position.x;
    this.positions[i * 3 + 1] = position.y;
    this.positions[i * 3 + 2] = position.z;

    this.velocities[i * 3] = velocity.x;
    this.velocities[i * 3 + 1] = velocity.y;
    this.velocities[i * 3 + 2] = velocity.z;

    const c = color instanceof THREE.Color ? color : new THREE.Color(color);
    this.colors[i * 3] = c.r;
    this.colors[i * 3 + 1] = c.g;
    this.colors[i * 3 + 2] = c.b;
    this.baseColors[i * 3] = c.r;
    this.baseColors[i * 3 + 1] = c.g;
    this.baseColors[i * 3 + 2] = c.b;

    this.sizes[i] = size * this.baseSizeScale;
    this.baseSizes[i] = this.sizes[i];
    this.lifes[i] = life;
    this.maxLifes[i] = life;
    this.gravities[i] = gravity;
    this.drags[i] = drag;
  }

  update(dt) {
    let alive = 0;
    for (let i = 0; i < this.count; i++) {
      if (this.lifes[i] <= 0) {
        if (this.positions[i * 3 + 1] > -999) {
          this.positions[i * 3 + 1] = -1000;
        }
        continue;
      }
      alive += 1;
      this.lifes[i] -= dt;

      const drag = 1 - Math.min(1, this.drags[i] * dt);
      this.velocities[i * 3] *= drag;
      this.velocities[i * 3 + 1] = this.velocities[i * 3 + 1] * drag - this.gravities[i] * dt;
      this.velocities[i * 3 + 2] *= drag;

      this.positions[i * 3] += this.velocities[i * 3] * dt;
      this.positions[i * 3 + 1] += this.velocities[i * 3 + 1] * dt;
      this.positions[i * 3 + 2] += this.velocities[i * 3 + 2] * dt;

      if (this.positions[i * 3 + 1] < 0.05 && this.velocities[i * 3 + 1] < 0) {
        this.positions[i * 3 + 1] = 0.05;
        this.velocities[i * 3 + 1] *= -0.3;
        this.velocities[i * 3] *= 0.6;
        this.velocities[i * 3 + 2] *= 0.6;
      }

      const k = Math.max(0, this.lifes[i] / this.maxLifes[i]);
      this.colors[i * 3] = this.baseColors[i * 3] * k;
      this.colors[i * 3 + 1] = this.baseColors[i * 3 + 1] * k;
      this.colors[i * 3 + 2] = this.baseColors[i * 3 + 2] * k;
      this.sizes[i] = this.baseSizes[i] * (0.4 + 0.6 * k);
    }
    this.alive = alive;

    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
    this.points.geometry.attributes.size.needsUpdate = true;
  }

  clearAll() {
    for (let i = 0; i < this.count; i++) {
      this.lifes[i] = 0;
      this.positions[i * 3 + 1] = -1000;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}

export class Particles {
  constructor(scene, config) {
    this.additive = new ParticlePool(scene, config.maxParticlesAdditive, {
      additive: true,
      sizeScale: 0.55,
      opacity: 1,
    });
    this.alpha = new ParticlePool(scene, config.maxParticlesAlpha, {
      additive: false,
      sizeScale: 0.8,
      opacity: 0.85,
    });
    this.tmpColor = new THREE.Color();
    this.tmpVec = new THREE.Vector3();
  }

  sparks(position, color, n = 10, speed = 10) {
    for (let i = 0; i < n; i++) {
      const dir = this.tmpVec.set(
        Math.random() - 0.5,
        Math.random() * 0.8,
        Math.random() - 0.5,
      ).normalize().multiplyScalar(speed * (0.4 + Math.random() * 0.8));
      this.additive.emit(
        position,
        dir,
        color,
        0.5 + Math.random() * 0.5,
        0.35 + Math.random() * 0.4,
        14,
        1.2,
      );
    }
  }

  debris(position, color, n = 8, speed = 8) {
    for (let i = 0; i < n; i++) {
      const dir = this.tmpVec.set(
        Math.random() - 0.5,
        Math.random() * 1.1,
        Math.random() - 0.5,
      ).normalize().multiplyScalar(speed * (0.3 + Math.random() * 0.9));
      this.alpha.emit(
        position,
        dir,
        color,
        0.6 + Math.random() * 0.7,
        0.7 + Math.random() * 0.6,
        18,
        0.6,
      );
    }
  }

  dust(position, n = 6, color = 0xb09a6e, speed = 3) {
    for (let i = 0; i < n; i++) {
      const dir = this.tmpVec.set(
        (Math.random() - 0.5) * 2,
        Math.random() * 0.9,
        (Math.random() - 0.5) * 2,
      ).multiplyScalar(speed * (0.4 + Math.random() * 0.8));
      this.alpha.emit(
        position,
        dir,
        color,
        1.4 + Math.random() * 1.2,
        0.9 + Math.random() * 0.7,
        -1.2,
        1.6,
      );
    }
  }

  fireball(position, n = 26, speed = 9) {
    for (let i = 0; i < n; i++) {
      const dir = this.tmpVec.set(
        Math.random() - 0.5,
        Math.random() * 0.9,
        Math.random() - 0.5,
      ).normalize().multiplyScalar(speed * (0.25 + Math.random() * 0.9));
      const hot = Math.random();
      this.tmpColor.setHSL(0.02 + hot * 0.06, 1, 0.5 + hot * 0.25);
      this.additive.emit(
        position,
        dir,
        this.tmpColor,
        1.1 + Math.random() * 1.1,
        0.4 + Math.random() * 0.5,
        2.5,
        2.2,
      );
    }
  }

  smokeColumn(position, n = 5, dark = 0.16) {
    for (let i = 0; i < n; i++) {
      const dir = this.tmpVec.set(
        (Math.random() - 0.5) * 1.4,
        1.6 + Math.random() * 1.6,
        (Math.random() - 0.5) * 1.4,
      );
      this.tmpColor.setRGB(dark, dark, dark);
      this.alpha.emit(
        position,
        dir,
        this.tmpColor,
        1.8 + Math.random() * 1.6,
        1.4 + Math.random() * 1.0,
        -0.8,
        0.8,
      );
    }
  }

  trackDust(position, moving) {
    if (!moving || Math.random() > 0.3) return;
    this.tmpVec.set(position.x, 0.2, position.z);
    this.dust(this.tmpVec, 2, 0xb5a077, 1.6);
  }

  update(dt) {
    this.additive.update(dt);
    this.alpha.update(dt);
  }

  clear() {
    this.additive.clearAll();
    this.alpha.clearAll();
  }
}
