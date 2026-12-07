import * as THREE from 'three';

const DUST_COUNT_BY_QUALITY = {
  high: 420,
  low: 140,
};

export class Weather {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.intensity = 0;
    this.targetIntensity = 0;
    this.enabled = true;
    this.lightningTimer = 4 + Math.random() * 6;
    this.lightningFlash = 0;

    this.dustCount = DUST_COUNT_BY_QUALITY.high;
    const geometry = new THREE.BufferGeometry();
    this.positions = new Float32Array(this.dustCount * 3);
    this.velocities = new Float32Array(this.dustCount * 3);
    for (let i = 0; i < this.dustCount; i++) {
      this.resetParticle(i, true);
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));

    this.material = new THREE.PointsMaterial({
      color: 0xcbb98a,
      size: 0.35,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.points.visible = false;
    scene.add(this.points);

    this.stormLight = new THREE.AmbientLight(0x6a5a4a, 0);
    scene.add(this.stormLight);
  }

  resetParticle(i, scatter) {
    const spread = 70;
    this.positions[i * 3] = (Math.random() - 0.5) * spread * 2;
    this.positions[i * 3 + 1] = Math.random() * 14;
    this.positions[i * 3 + 2] = (Math.random() - 0.5) * spread * 2;
    this.velocities[i * 3] = -(6 + Math.random() * 8);
    this.velocities[i * 3 + 1] = (Math.random() - 0.5) * 1.4;
    this.velocities[i * 3 + 2] = -(3 + Math.random() * 5);
    if (!scatter) {
      this.positions[i * 3] += this.camera.position.x;
      this.positions[i * 3 + 2] += this.camera.position.z;
    }
  }

  setIntensity(value) {
    this.targetIntensity = Math.max(0, Math.min(1, value));
    this.points.visible = this.targetIntensity > 0.01 || this.intensity > 0.01;
  }

  setQuality(quality) {
    const count = DUST_COUNT_BY_QUALITY[quality] || DUST_COUNT_BY_QUALITY.high;
    if (count === this.dustCount) return;
    const oldPositions = this.positions;
    this.dustCount = count;
    this.positions = new Float32Array(count * 3);
    this.velocities = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.resetParticle(i, true);
      if (i * 3 < oldPositions.length) {
        this.positions[i * 3] = oldPositions[i * 3];
        this.positions[i * 3 + 1] = oldPositions[i * 3 + 1];
        this.positions[i * 3 + 2] = oldPositions[i * 3 + 2];
      }
    }
    this.points.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
  }

  update(dt) {
    const diff = this.targetIntensity - this.intensity;
    this.intensity += Math.sign(diff) * Math.min(Math.abs(diff), dt * 0.5);

    if (this.intensity < 0.01) {
      this.material.opacity = 0;
      this.stormLight.intensity = 0;
      this.points.visible = false;
      return;
    }
    this.points.visible = true;
    this.material.opacity = 0.16 + this.intensity * 0.5;
    this.stormLight.intensity = this.intensity * 0.14;

    const cx = this.camera.position.x;
    const cz = this.camera.position.z;
    const range = 75;

    for (let i = 0; i < this.dustCount; i++) {
      const ix = i * 3;
      this.positions[ix] += this.velocities[ix] * this.intensity * dt;
      this.positions[ix + 1] += this.velocities[ix + 1] * this.intensity * dt;
      this.positions[ix + 2] += this.velocities[ix + 2] * this.intensity * dt;

      if (this.positions[ix + 1] < 0.1) {
        this.positions[ix + 1] = 10 + Math.random() * 6;
      }
      const relX = this.positions[ix] - cx;
      const relZ = this.positions[ix + 2] - cz;
      if (relX < -range) this.positions[ix] += range * 2;
      else if (relX > range) this.positions[ix] -= range * 2;
      if (relZ < -range) this.positions[ix + 2] += range * 2;
      else if (relZ > range) this.positions[ix + 2] -= range * 2;
    }

    this.points.geometry.attributes.position.needsUpdate = true;

    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0 && this.intensity > 0.5) {
      this.lightningTimer = 6 + Math.random() * 10;
      this.lightningFlash = 0.22;
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash -= dt;
      this.stormLight.intensity += this.lightningFlash * 4;
    }
  }

  reset() {
    this.setIntensity(0);
    this.intensity = 0;
    this.lightningTimer = 6 + Math.random() * 6;
    this.lightningFlash = 0;
  }
}
