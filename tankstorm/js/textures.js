import * as THREE from 'three';

function canvas(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function toTexture(c, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

export function makeGroundTexture() {
  const c = canvas(512);
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#8f7d5a');
  grad.addColorStop(0.5, '#84744f');
  grad.addColorStop(1, '#967f58');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = Math.random() * 3 + 0.6;
    const shade = 100 + Math.random() * 70;
    ctx.fillStyle = `rgba(${shade | 0},${(shade * 0.88) | 0},${(shade * 0.58) | 0},${0.12 + Math.random() * 0.2})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 36; i++) {
    ctx.strokeStyle = `rgba(58,48,32,${0.25 + Math.random() * 0.3})`;
    ctx.lineWidth = Math.random() * 1.6 + 0.4;
    ctx.beginPath();
    let x = Math.random() * 512;
    let y = Math.random() * 512;
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (Math.random() - 0.5) * 70;
      y += (Math.random() - 0.5) * 70;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const rx = 14 + Math.random() * 40;
    const ry = 8 + Math.random() * 22;
    ctx.fillStyle = `rgba(70,60,40,${0.12 + Math.random() * 0.14})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  return toTexture(c, 12, 12);
}

export function makeCamoTexture(base, blotchA, blotchB) {
  const c = canvas(256);
  const ctx = c.getContext('2d');

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 46; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const rx = 12 + Math.random() * 34;
    const ry = 8 + Math.random() * 22;
    ctx.fillStyle = Math.random() < 0.5 ? blotchA : blotchB;
    ctx.globalAlpha = 0.75 + Math.random() * 0.25;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  return toTexture(c);
}

export function makeMetalTexture(base, accent = '#3a3f3a') {
  const c = canvas(256);
  const ctx = c.getContext('2d');

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  const plates = 4;
  const size = 256 / plates;
  for (let px = 0; px < plates; px++) {
    for (let py = 0; py < plates; py++) {
      const x = px * size;
      const y = py * size;
      const v = Math.random() * 0.14 - 0.07;
      ctx.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v)})`;
      ctx.fillRect(x + 1, y + 1, size - 2, size - 2);

      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);

      const rivets = [[7, 7], [size - 7, 7], [7, size - 7], [size - 7, size - 7]];
      for (const [ox, oy] of rivets) {
        ctx.fillStyle = 'rgba(20,22,18,0.75)';
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.arc(x + ox - 0.7, y + oy - 0.7, 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  for (let i = 0; i < 24; i++) {
    ctx.strokeStyle = `rgba(15,15,12,${0.12 + Math.random() * 0.2})`;
    ctx.lineWidth = Math.random() * 1.2 + 0.3;
    ctx.beginPath();
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 50);
    ctx.stroke();
  }

  return toTexture(c);
}

export function makeTrackTexture() {
  const c = canvas(128);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#2c2c28';
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = '#1c1c19';
    ctx.fillRect(0, y, 128, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fillRect(0, y + 7, 128, 2);
    for (let x = 8; x < 128; x += 24) {
      ctx.fillStyle = '#41413a';
      ctx.fillRect(x, y + 1, 8, 5);
    }
  }

  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = 'rgba(120,110,90,0.10)';
    ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }

  return toTexture(c, 1, 3);
}

export function makeSkyTexture() {
  const c = canvas(512);
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#27406e');
  grad.addColorStop(0.42, '#6e8cb5');
  grad.addColorStop(0.72, '#d8b98a');
  grad.addColorStop(0.88, '#e8c896');
  grad.addColorStop(1.0, '#caa06c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const sunX = 380;
  const sunY = 300;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90);
  sunGrad.addColorStop(0, 'rgba(255,244,214,0.95)');
  sunGrad.addColorStop(0.18, 'rgba(255,214,150,0.55)');
  sunGrad.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(sunX - 110, sunY - 110, 220, 220);

  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 512;
    const y = 90 + Math.random() * 200;
    const w = 60 + Math.random() * 150;
    const h = 5 + Math.random() * 12;
    ctx.fillStyle = `rgba(255,255,255,${0.06 + Math.random() * 0.1})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeSmokeTexture() {
  const c = canvas(128);
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function makeFlashTexture() {
  const c = canvas(128);
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
  grad.addColorStop(0, 'rgba(255,240,190,1)');
  grad.addColorStop(0.3, 'rgba(255,190,90,0.8)');
  grad.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(64, 64, 62, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(c);
}
