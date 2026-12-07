import * as THREE from 'three';

const MAX_LABELS = 24;
const LABEL_LIFETIME = 0.85;
const RISE_SPEED = 2.6;

const COLOR_PLAYER = '#ffd873';
const COLOR_SPLASH = '#ffb36b';
const COLOR_ENEMY = '#ff7a66';
const COLOR_HEAL = '#8fe07a';

function makeCanvasTexture(text, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 42px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(10, 8, 4, 0.9)';
  ctx.strokeText(text, 64, 32);
  ctx.fillStyle = color;
  ctx.fillText(text, 64, 32);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export class DamageNumbers {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.labels = [];
    for (let i = 0; i < MAX_LABELS; i++) {
      const material = new THREE.SpriteMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: false,
      });
      const sprite = new THREE.Sprite(material);
      sprite.visible = false;
      sprite.scale.set(1.6, 0.8, 1);
      scene.add(sprite);
      this.labels.push({
        sprite,
        life: 0,
        maxLife: LABEL_LIFETIME,
        vy: RISE_SPEED,
        vx: 0,
      });
    }
  }

  spawn(position, amount, kind = 'player') {
    if (!Number.isFinite(amount)) return;
    let slot = this.labels.find((l) => l.life <= 0);
    if (!slot) slot = this.labels[0];

    const rounded = Math.max(1, Math.round(amount * 10) / 10);
    const text = Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
    const color = kind === 'splash' ? COLOR_SPLASH
      : kind === 'enemy' ? COLOR_ENEMY
        : kind === 'heal' ? COLOR_HEAL : COLOR_PLAYER;

    if (slot.sprite.material.map) {
      slot.sprite.material.map.dispose();
    }
    slot.sprite.material.map = makeCanvasTexture(text, color);
    slot.sprite.material.needsUpdate = true;
    slot.sprite.position.set(
      position.x + (Math.random() - 0.5) * 0.6,
      position.y + 0.4,
      position.z + (Math.random() - 0.5) * 0.6,
    );
    slot.sprite.scale.set(1.5, 0.75, 1);
    slot.sprite.visible = true;
    slot.life = LABEL_LIFETIME;
    slot.maxLife = LABEL_LIFETIME;
    slot.vy = RISE_SPEED + Math.random() * 0.8;
    slot.vx = (Math.random() - 0.5) * 0.6;
  }

  damage(position, amount, fromPlayer = true, isSplash = false) {
    let kind = 'enemy';
    if (fromPlayer) {
      kind = isSplash ? 'splash' : 'player';
    }
    this.spawn(position, amount, kind);
  }

  heal(position, amount) {
    this.spawn(position, amount, 'heal');
  }

  update(dt) {
    for (const label of this.labels) {
      if (label.life <= 0) continue;
      label.life -= dt;
      if (label.life <= 0) {
        label.sprite.visible = false;
        label.sprite.material.opacity = 0;
        continue;
      }
      const k = label.life / label.maxLife;
      label.sprite.position.y += label.vy * dt;
      label.sprite.position.x += label.vx * dt;
      label.vy = Math.max(0.6, label.vy - dt * 2.2);
      label.sprite.material.opacity = Math.min(1, k * 1.6);
      const popScale = 1 + (1 - k) * 0.35;
      label.sprite.scale.set(1.5 * popScale, 0.75 * popScale, 1);
    }
  }

  clear() {
    for (const label of this.labels) {
      label.life = 0;
      label.sprite.visible = false;
      label.sprite.material.opacity = 0;
    }
  }

  dispose() {
    for (const label of this.labels) {
      if (label.sprite.material.map) {
        label.sprite.material.map.dispose();
      }
      label.sprite.material.dispose();
      this.scene.remove(label.sprite);
    }
    this.labels = [];
    void this.camera;
  }
}
