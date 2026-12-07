import { playSample, playNoise, playTone, hasSample } from './core.js';

function att(distance, ref = 30) {
  return Math.max(0.06, 1 - distance / ref);
}

export function sfxCannonShot(distance = 0) {
  const v = att(distance);
  if (hasSample('cannonShot')) {
    playSample('cannonShot', { volume: 0.5 * v, rate: 0.94 + Math.random() * 0.12 });
  } else {
    playNoise({ duration: 0.25, gainValue: 0.4 * v, filterFreq: 2600, freqEnd: 300 });
    playTone({ freq: 95, freqEnd: 38, type: 'sine', duration: 0.2, gainValue: 0.4 * v });
  }
  if (hasSample('cannonThud') && distance < 15) {
    playSample('cannonThud', { volume: 0.18 * v, rate: 0.8 });
  }
}

export function sfxMGShot(distance = 0) {
  const v = att(distance, 24);
  if (hasSample('mgShot')) {
    playSample('mgShot', { volume: 0.22 * v, rate: 1.05 + Math.random() * 0.3 });
  } else {
    playNoise({ duration: 0.07, gainValue: 0.16 * v, filterFreq: 3200, freqEnd: 700 });
  }
}

export function sfxRocketLaunch(distance = 0) {
  const v = att(distance);
  playNoise({ duration: 0.5, gainValue: 0.22 * v, filterType: 'bandpass', filterFreq: 900, filterQ: 1.2, freqEnd: 2400 });
  playTone({ freq: 180, freqEnd: 520, type: 'sawtooth', duration: 0.35, gainValue: 0.08 * v });
}

export function sfxMetalHit(distance = 0) {
  const v = att(distance, 26);
  const which = Math.random() < 0.5 ? 'metalHit1' : 'metalHit2';
  if (hasSample(which)) {
    playSample(which, { volume: 0.4 * v, rate: 0.9 + Math.random() * 0.25 });
  } else {
    playTone({ freq: 310, freqEnd: 120, type: 'square', duration: 0.14, gainValue: 0.18 * v });
  }
}

export function sfxExplosionSmall(distance = 0) {
  const v = att(distance);
  if (hasSample('explosionSmall')) {
    playSample('explosionSmall', { volume: 0.55 * v, rate: 0.95 + Math.random() * 0.1 });
  } else {
    playNoise({ duration: 0.5, gainValue: 0.4 * v, filterFreq: 1400, freqEnd: 160 });
  }
}

export function sfxExplosionMedium(distance = 0) {
  const v = att(distance, 36);
  if (hasSample('explosionMechanical')) {
    playSample('explosionMechanical', { volume: 0.6 * v, rate: 0.92 + Math.random() * 0.16 });
  } else if (hasSample('explosionSmall')) {
    playSample('explosionSmall', { volume: 0.6 * v, rate: 0.8 });
  } else {
    playNoise({ duration: 0.8, gainValue: 0.45 * v, filterFreq: 1400, freqEnd: 120 });
    playTone({ freq: 60, freqEnd: 28, type: 'sine', duration: 0.7, gainValue: 0.4 * v });
  }
}

export function sfxExplosionBig(distance = 0) {
  const v = att(distance, 50);
  if (hasSample('explosionDeep')) {
    playSample('explosionDeep', { volume: 0.7 * v, rate: 1 });
    playSample('explosionDistant', { volume: 0.4 * v, rate: 0.7 });
  } else if (hasSample('explosionMechanical')) {
    playSample('explosionMechanical', { volume: 0.75 * v, rate: 0.7 });
  } else {
    playNoise({ duration: 1.2, gainValue: 0.55 * v, filterFreq: 1600, freqEnd: 90 });
    playTone({ freq: 55, freqEnd: 24, type: 'sine', duration: 1.1, gainValue: 0.5 * v });
  }
}

export function sfxExplosionDistant(distance = 0) {
  const v = att(distance, 60);
  if (hasSample('explosionDistant')) {
    playSample('explosionDistant', { volume: 0.5 * v, rate: 0.85 + Math.random() * 0.1 });
  } else {
    playNoise({ duration: 0.9, gainValue: 0.25 * v, filterFreq: 500, freqEnd: 100 });
  }
}

export function sfxRicochet(distance = 0) {
  const v = att(distance, 30);
  playTone({ freq: 900 + Math.random() * 500, freqEnd: 2200, type: 'sine', duration: 0.18, gainValue: 0.1 * v });
}

export function sfxPickup() {
  playTone({ freq: 392, type: 'sine', duration: 0.25, gainValue: 0.14 });
  playTone({ freq: 493.88, type: 'sine', duration: 0.25, gainValue: 0.12, delay: 0.08 });
  playTone({ freq: 587.33, type: 'sine', duration: 0.32, gainValue: 0.12, delay: 0.16 });
}

export function sfxOverheatWarning() {
  playTone({ freq: 660, type: 'square', duration: 0.12, gainValue: 0.08 });
  playTone({ freq: 660, type: 'square', duration: 0.12, gainValue: 0.08, delay: 0.18 });
}

export function sfxWave() {
  playTone({ freq: 196, type: 'triangle', duration: 0.35, gainValue: 0.16 });
  playTone({ freq: 261.63, type: 'triangle', duration: 0.35, gainValue: 0.16, delay: 0.15 });
  playTone({ freq: 329.63, type: 'triangle', duration: 0.45, gainValue: 0.16, delay: 0.3 });
  playNoise({ duration: 0.6, gainValue: 0.06, filterFreq: 800, freqEnd: 200 });
}

export function sfxBossIncoming() {
  playTone({ freq: 65, type: 'sawtooth', duration: 1.4, gainValue: 0.2 });
  playTone({ freq: 98, type: 'sawtooth', duration: 1.4, gainValue: 0.14, delay: 0.2 });
  playNoise({ duration: 1.2, gainValue: 0.1, filterFreq: 400, freqEnd: 120 });
}

export function sfxGameOver() {
  const notes = [220, 174.61, 146.83, 110];
  notes.forEach((freq, i) => {
    playTone({ freq, type: 'sawtooth', duration: 0.6, gainValue: 0.16, delay: i * 0.24 });
  });
  if (hasSample('explosionDeep')) {
    playSample('explosionDeep', { volume: 0.5, rate: 0.8 });
  }
}

export function sfxAchievement() {
  playTone({ freq: 523.25, type: 'triangle', duration: 0.2, gainValue: 0.12 });
  playTone({ freq: 659.25, type: 'triangle', duration: 0.2, gainValue: 0.12, delay: 0.1 });
  playTone({ freq: 783.99, type: 'triangle', duration: 0.35, gainValue: 0.12, delay: 0.2 });
}

export function sfxClick() {
  playTone({ freq: 440, freqEnd: 330, type: 'square', duration: 0.06, gainValue: 0.07 });
}
