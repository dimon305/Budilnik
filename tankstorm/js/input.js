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

const STICK_MAX_RADIUS_BASE = 46;
const STICK_BASE_SIZE_BASE = 110;
const STICK_KNOB_SIZE_BASE = 48;

let stickScale = 1.0;

function stickMaxRadius() {
  return STICK_MAX_RADIUS_BASE * stickScale;
}

function stickBaseSize() {
  return STICK_BASE_SIZE_BASE * stickScale;
}

function stickKnobSize() {
  return STICK_KNOB_SIZE_BASE * stickScale;
}

export function applyStickScale(scale) {
  stickScale = Math.max(0.7, Math.min(1.5, scale || 1));
}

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
  visual.base.style.width = `${stickBaseSize()}px`;
  visual.base.style.height = `${stickBaseSize()}px`;
  visual.knob.style.width = `${stickKnobSize()}px`;
  visual.knob.style.height = `${stickKnobSize()}px`;
  visual.base.style.left = `${x - stickBaseSize() / 2}px`;
  visual.base.style.top = `${y - stickBaseSize() / 2}px`;
  visual.knob.style.left = `${x - stickKnobSize() / 2}px`;
  visual.knob.style.top = `${y - stickKnobSize() / 2}px`;
}

function moveStick(visual, ox, oy, dx, dy) {
  const maxR = stickMaxRadius();
  const len = Math.hypot(dx, dy);
  const scale = len > maxR ? maxR / len : 1;
  const kx = dx * scale;
  const ky = dy * scale;
  visual.knob.style.left = `${ox + kx - stickKnobSize() / 2}px`;
  visual.knob.style.top = `${oy + ky - stickKnobSize() / 2}px`;
  return { x: kx / maxR, y: ky / maxR };
}

function hideStick(visual) {
  visual.base.style.display = 'none';
  visual.knob.style.display = 'none';
}

function isUiTarget(e) {
  const target = e.target;
  if (!target) return false;
  return !!target.closest('button, #overlay, #minimap, #weapon-bar, #pause-btn');
}

function onPointerDown(e) {
  if (isUiTarget(e)) return;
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

export function resetInput() {
  input.moveX = 0;
  input.moveY = 0;
  input.aimX = 0;
  input.aimY = 0;
  input.aimActive = false;
  input.firing = false;
  input.mouseAim = null;
  activePointers.clear();
  for (const role of Object.keys(sticks)) hideStick(sticks[role]);
}

export function initInput() {
  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) !== -1) {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  window.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', () => {
    keys.clear();
    resetInput();
  });
}
