export const input = {
  moveX: 0,
  moveY: 0,
  aimX: 0,
  aimY: 0,
  aimActive: false,
  firing: false,
  mouseAim: null,
};

const sticks = {};
const activePointers = new Map();
const keys = new Set();

function makeStickVisuals() {
  const base = document.createElement('div');
  base.className = 'stick-base';
  const knob = document.createElement('div');
  knob.className = 'stick-knob';
  document.body.appendChild(base);
  document.body.appendChild(knob);
  return { base, knob };
}

function showStick(visual, x, y) {
  visual.base.style.display = 'block';
  visual.knob.style.display = 'block';
  visual.base.style.left = `${x - 55}px`;
  visual.base.style.top = `${y - 55}px`;
  visual.knob.style.left = `${x - 24}px`;
  visual.knob.style.top = `${y - 24}px`;
}

function moveStick(visual, ox, oy, dx, dy) {
  const maxR = 46;
  const len = Math.hypot(dx, dy);
  const scale = len > maxR ? maxR / len : 1;
  const kx = dx * scale;
  const ky = dy * scale;
  visual.knob.style.left = `${ox + kx - 24}px`;
  visual.knob.style.top = `${oy + ky - 24}px`;
  return { x: kx / maxR, y: ky / maxR };
}

function hideStick(visual) {
  visual.base.style.display = 'none';
  visual.knob.style.display = 'none';
}

function onPointerDown(e) {
  if (e.pointerType === 'mouse') {
    if (e.button === 0) input.firing = true;
    return;
  }
  const role = e.clientX < window.innerWidth / 2 ? 'move' : 'aim';
  if (activePointers.has(role)) return;
  const origin = { x: e.clientX, y: e.clientY };
  activePointers.set(e.pointerId, { role, origin });
  if (!sticks[role]) sticks[role] = makeStickVisuals();
  showStick(sticks[role], origin.x, origin.y);
}

function onPointerMove(e) {
  if (e.pointerType === 'mouse') {
    input.mouseAim = {
      x: (e.clientX / window.innerWidth) * 2 - 1,
      y: -((e.clientY / window.innerHeight) * 2 - 1),
    };
    return;
  }
  const p = activePointers.get(e.pointerId);
  if (!p) return;
  const visual = sticks[p.role];
  const dx = e.clientX - p.origin.x;
  const dy = e.clientY - p.origin.y;
  const { x, y } = moveStick(visual, p.origin.x, p.origin.y, dx, dy);
  if (p.role === 'move') {
    input.moveX = x;
    input.moveY = -y;
  } else {
    input.aimX = x;
    input.aimY = y;
    input.aimActive = Math.hypot(x, y) > 0.25;
  }
}

function onPointerUp(e) {
  if (e.pointerType === 'mouse') {
    if (e.button === 0) input.firing = false;
    return;
  }
  const p = activePointers.get(e.pointerId);
  if (!p) return;
  activePointers.delete(e.pointerId);
  hideStick(sticks[p.role]);
  if (p.role === 'move') {
    input.moveX = 0;
    input.moveY = 0;
  } else {
    input.aimX = 0;
    input.aimY = 0;
    input.aimActive = false;
  }
}

export function keyboardMove() {
  let x = 0;
  let y = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) y += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) y -= 1;
  return { x, y };
}

export function isKeyDown(code) {
  return keys.has(code);
}

export function initInput() {
  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  window.addEventListener('keydown', (e) => keys.add(e.code));
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  window.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', () => {
    keys.clear();
    input.firing = false;
    input.moveX = 0;
    input.moveY = 0;
    input.aimX = 0;
    input.aimY = 0;
    input.aimActive = false;
    activePointers.clear();
    for (const role of Object.keys(sticks)) hideStick(sticks[role]);
  });
}
