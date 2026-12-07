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

export function makeSandbagTexture() {
  const c = canvas(256);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#9a8a5e';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 6;
  const h = 256 / rows;
  for (let row = 0; row < rows; row++) {
    const offset = row % 2 === 0 ? 0 : h * 0.9;
    for (let x = -h; x < 256 + h; x += h * 1.8) {
      const bx = x + offset;
      const by = row * h;
      const grad = ctx.createLinearGradient(bx, by, bx, by + h);
      grad.addColorStop(0, '#a8976a');
      grad.addColorStop(0.5, '#93835a');
      grad.addColorStop(1, '#7d6f4a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(bx + h * 0.9, by + h / 2, h * 0.95, h * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(60,50,30,0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,200,0.18)';
      ctx.beginPath();
      ctx.ellipse(bx + h * 0.9, by + h * 0.38, h * 0.7, h * 0.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = 'rgba(70,60,40,0.08)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  return toTexture(c);
}

export function makeWoodTexture() {
  const c = canvas(256);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 42) {
    const shade = 0.85 + Math.random() * 0.3;
    ctx.fillStyle = `rgba(${(138 * shade) | 0},${(106 * shade) | 0},${(66 * shade) | 0},1)`;
    ctx.fillRect(0, y, 256, 40);
    ctx.fillStyle = 'rgba(40,28,14,0.6)';
    ctx.fillRect(0, y + 40, 256, 2);
    for (let g = 0; g < 8; g++) {
      ctx.strokeStyle = `rgba(60,42,20,${0.15 + Math.random() * 0.25})`;
      ctx.lineWidth = 0.8 + Math.random() * 1.4;
      ctx.beginPath();
      const gy = y + Math.random() * 38;
      ctx.moveTo(0, gy);
      for (let x = 0; x <= 256; x += 32) {
        ctx.lineTo(x, gy + Math.sin(x * 0.05 + y) * 2);
      }
      ctx.stroke();
    }
  }

  return toTexture(c);
}

export function makeRustTexture() {
  const c = canvas(256);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#6e5238';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 60; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 6 + Math.random() * 34;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
    const orange = Math.random();
    grad.addColorStop(0, `rgba(${150 + orange * 60 | 0},${70 + orange * 40 | 0},30,0.5)`);
    grad.addColorStop(1, 'rgba(90,60,30,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 20; i++) {
    ctx.strokeStyle = 'rgba(30,20,12,0.4)';
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath();
    const x = Math.random() * 256;
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (Math.random() - 0.5) * 30, 256);
    ctx.stroke();
  }

  return toTexture(c);
}

export function makeBarrelTexture() {
  const c = canvas(256);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#7a3b28';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 30; y < 256; y += 62) {
    ctx.fillStyle = '#54585a';
    ctx.fillRect(0, y, 256, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(0, y, 256, 3);
  }

  ctx.fillStyle = 'rgba(240,220,80,0.9)';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 128, 145);

  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = 'rgba(40,20,10,0.12)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }

  return toTexture(c, 2, 1);
}

export function makeHullPlateTexture(base, plate) {
  const c = canvas(256);
  const ctx = c.getContext('2d');

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 64) {
    for (let y = 0; y < 256; y += 64) {
      const v = Math.random() * 0.1 - 0.05;
      ctx.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v)})`;
      ctx.fillRect(x + 2, y + 2, 60, 60);
      ctx.strokeStyle = plate;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x + 2, y + 2, 60, 60);
      ctx.fillStyle = 'rgba(15,15,12,0.7)';
      ctx.beginPath();
      ctx.arc(x + 8, y + 8, 2, 0, Math.PI * 2);
      ctx.arc(x + 56, y + 8, 2, 0, Math.PI * 2);
      ctx.arc(x + 8, y + 56, 2, 0, Math.PI * 2);
      ctx.arc(x + 56, y + 56, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return toTexture(c);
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

export function makeConcreteTexture() {
  const c = canvas(128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8d887c';
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 700; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    const shade = Math.random();
    ctx.fillStyle = shade < 0.5 ? 'rgba(70,68,60,0.25)' : 'rgba(190,186,172,0.2)';
    ctx.fillRect(x, y, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }

  ctx.strokeStyle = 'rgba(50,48,42,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(128, 64);
  ctx.moveTo(64, 0);
  ctx.lineTo(64, 128);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(40,38,34,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    let x = Math.random() * 128;
    let y = Math.random() * 128;
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (Math.random() - 0.5) * 40;
      y += (Math.random() - 0.5) * 40;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return toTexture(c);
}

export function makeTentTexture() {
  const c = canvas(128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5f6b4a';
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 40; i++) {
    const y = Math.random() * 128;
    ctx.fillStyle = `rgba(${30 + Math.random() * 30}, ${45 + Math.random() * 30}, ${20 + Math.random() * 20}, 0.3)`;
    ctx.fillRect(0, y, 128, 2 + Math.random() * 4);
  }

  ctx.fillStyle = 'rgba(220, 210, 170, 0.85)';
  ctx.beginPath();
  ctx.arc(24, 64, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,30,20,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(35,40,25,0.6)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 120, 120);

  return toTexture(c);
}

export function makeCraterTexture() {
  const c = canvas(128);
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(20,14,8,0.95)');
  grad.addColorStop(0.55, 'rgba(45,36,24,0.7)');
  grad.addColorStop(0.85, 'rgba(90,78,56,0.3)');
  grad.addColorStop(1, 'rgba(120,104,74,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 24; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 20 + Math.random() * 38;
    const x = 64 + Math.cos(angle) * dist;
    const y = 64 + Math.sin(angle) * dist;
    ctx.fillStyle = 'rgba(25,18,10,0.5)';
    ctx.beginPath();
    ctx.arc(x, y, 1 + Math.random() * 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return new THREE.CanvasTexture(c);
}

export function makeFlagTexture() {
  const c = canvas(128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8a2020';
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#c8a028';
  ctx.beginPath();
  ctx.moveTo(20, 30);
  ctx.lineTo(64, 98);
  ctx.lineTo(108, 30);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(60,10,10,0.6)';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, 128, 128);

  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }

  return toTexture(c);
}
