import { t } from './i18n.js';

const TIP_KEYS = [
  'tipMove',
  'tipAim',
  'tipWeapons',
  'tipHeat',
  'tipBarrels',
  'tipSandbags',
  'tipArtillery',
  'tipBoss',
  'tipCombo',
  'tipPickups',
  'tipOverclock',
  'tipRockets',
  'tipReverse',
  'tipKeepMoving',
];

export function randomTip() {
  const key = TIP_KEYS[Math.floor(Math.random() * TIP_KEYS.length)];
  return t(key);
}

export function tipCount() {
  return TIP_KEYS.length;
}

export function tipAt(index) {
  const key = TIP_KEYS[index % TIP_KEYS.length];
  return t(key);
}

export function createTipRotator(element, intervalMs = 5200) {
  let index = Math.floor(Math.random() * TIP_KEYS.length);
  element.textContent = randomTip();
  const timer = setInterval(() => {
    index = (index + 1) % TIP_KEYS.length;
    element.textContent = tipAt(index);
  }, intervalMs);
  return () => clearInterval(timer);
}
