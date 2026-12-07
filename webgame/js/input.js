export const input = {
  targetX: 0,
  targetY: 0,
  firing: false,
  boost: false,
};

const pointerActive = new Map();

function pointerPos(e) {
  const nx = (e.clientX / window.innerWidth) * 2 - 1;
  const ny = -((e.clientY / window.innerHeight) * 2 - 1);
  return { nx, ny };
}

function onPointerDown(e) {
  if (e.target && e.target.id === 'boost-btn') return;
  pointerActive.set(e.pointerId, pointerPos(e));
  input.firing = true;
}

function onPointerMove(e) {
  if (!pointerActive.has(e.pointerId)) return;
  const { nx, ny } = pointerPos(e);
  input.targetX = Math.max(-1, Math.min(1, nx * 1.6));
  input.targetY = Math.max(-1, Math.min(1, ny * 1.6));
  pointerActive.set(e.pointerId, { nx, ny });
}

function onPointerUp(e) {
  pointerActive.delete(e.pointerId);
  if (pointerActive.size === 0) input.firing = false;
}

const keys = new Set();

export function initInput(boostButton) {
  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (e.code === 'ShiftLeft' || e.code === 'Space') input.boost = true;
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (e.code === 'ShiftLeft' || e.code === 'Space') input.boost = false;
  });

  const setBoost = (on) => {
    input.boost = on;
    boostButton.classList.toggle('active', on);
  };
  boostButton.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    setBoost(true);
  });
  boostButton.addEventListener('pointerup', () => setBoost(false));
  boostButton.addEventListener('pointerleave', () => setBoost(false));

  window.addEventListener('blur', () => {
    keys.clear();
    input.boost = false;
    input.firing = false;
    pointerActive.clear();
  });
}

export function keyboardAxes() {
  let x = 0;
  let y = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) y += 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) y -= 1;
  return { x, y };
}

export function driftTowardCenter(dt) {
  input.targetX *= 1 - Math.min(1, dt * 0.8);
  input.targetY *= 1 - Math.min(1, dt * 0.8);
}
