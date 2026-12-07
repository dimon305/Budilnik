export const gamepadState = {
  connected: false,
  index: null,
  moveX: 0,
  moveY: 0,
  aimX: 0,
  aimY: 0,
  firing: false,
};

const previousButtons = {};

function deadzone(value, threshold = 0.18) {
  if (Math.abs(value) < threshold) return 0;
  return (value - Math.sign(value) * threshold) / (1 - threshold);
}

export function pollGamepad() {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) {
    return null;
  }
  const pads = navigator.getGamepads();
  let pad = null;
  for (const p of pads) {
    if (p && p.connected) {
      pad = p;
      break;
    }
  }
  if (!pad) {
    gamepadState.connected = false;
    gamepadState.index = null;
    return null;
  }

  gamepadState.connected = true;
  gamepadState.index = pad.index;

  const lx = deadzone(pad.axes[0] || 0);
  const ly = deadzone(pad.axes[1] || 0);
  const rx = deadzone(pad.axes[2] || 0, 0.22);
  const ry = deadzone(pad.axes[3] || 0, 0.22);

  gamepadState.moveX = lx;
  gamepadState.moveY = -ly;
  gamepadState.aimX = rx;
  gamepadState.aimY = -ry;
  gamepadState.aimActive = Math.hypot(rx, ry) > 0.22;
  gamepadState.firing = buttonHeld(pad, 7) || buttonHeld(pad, 5);

  return { pad, gamepadState };
}

function buttonHeld(pad, index) {
  return !!(pad.buttons[index] && pad.buttons[index].pressed);
}

export function buttonPressed(pad, index) {
  const key = `${pad.index}:${index}`;
  const held = buttonHeld(pad, index);
  const wasHeld = !!previousButtons[key];
  previousButtons[key] = held;
  return held && !wasHeld;
}

export function resetPreviousButtons() {
  for (const key of Object.keys(previousButtons)) {
    delete previousButtons[key];
  }
}

export function isGamepadConnected() {
  return gamepadState.connected;
}

export function describeGamepad() {
  if (!gamepadState.connected) return null;
  const pads = navigator.getGamepads();
  const pad = pads[gamepadState.index];
  return pad ? pad.id : null;
}
