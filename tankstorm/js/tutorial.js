import { t } from './i18n.js';
import { loadProfile, saveProfile } from './storage.js';
import { isKeyDown, input } from './input.js';
import { WeaponState } from './weapons.js';

const STEPS = [
  {
    id: 'drive',
    textKey: 'tutorialDrive',
    check: () => Math.hypot(input.moveX, input.moveY) > 0.5,
  },
  {
    id: 'aim',
    textKey: 'tutorialAim',
    check: () => input.aimActive || !!input.mouseAim,
  },
  {
    id: 'fire',
    textKey: 'tutorialFire',
    check: () => WeaponState.cooldown < 0.9,
  },
  {
    id: 'switch',
    textKey: 'tutorialSwitch',
    check: () => WeaponState.current !== 'cannon',
  },
];

const STEP_DURATION = 14;

let overlay = null;
let textNode = null;
let progressNode = null;
let active = false;
let stepIndex = 0;
let stepTimer = 0;

function buildOverlay() {
  overlay = document.createElement('div');
  overlay.id = 'tutorial';
  overlay.innerHTML = `
    <div class="tutorial-card">
      <span class="tutorial-badge">📚</span>
      <span id="tutorial-text"></span>
      <div class="tutorial-progress"><div id="tutorial-progress-fill"></div></div>
    </div>
  `;
  document.body.appendChild(overlay);
  textNode = document.getElementById('tutorial-text');
  progressNode = document.getElementById('tutorial-progress-fill');
}

export function shouldRunTutorial() {
  const profile = loadProfile();
  return !profile.tutorialDone;
}

export function startTutorial() {
  if (!overlay) buildOverlay();
  active = true;
  stepIndex = 0;
  stepTimer = STEP_DURATION;
  overlay.classList.add('visible');
  updateText();
}

export function stopTutorial(completed) {
  if (!active) return;
  active = false;
  overlay.classList.remove('visible');
  if (completed) {
    const profile = loadProfile();
    profile.tutorialDone = true;
    saveProfile();
  }
}

export function isTutorialActive() {
  return active;
}

function updateText() {
  const step = STEPS[stepIndex];
  textNode.textContent = t(step.textKey);
  progressNode.style.width = `${(stepIndex / STEPS.length) * 100}%`;
}

export function updateTutorial(dt) {
  if (!active) return;
  const step = STEPS[stepIndex];
  stepTimer -= dt;

  if (step.check()) {
    stepIndex += 1;
    stepTimer = STEP_DURATION;
    if (stepIndex >= STEPS.length) {
      stopTutorial(true);
      return;
    }
    updateText();
    return;
  }

  if (stepTimer <= 0) {
    stepIndex += 1;
    stepTimer = STEP_DURATION;
    if (stepIndex >= STEPS.length) {
      stopTutorial(true);
      return;
    }
    updateText();
  }
}
