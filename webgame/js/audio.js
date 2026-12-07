let ctx = null;
let masterGain = null;
let musicGain = null;
let musicTimer = null;
let musicStep = 0;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtxClass) return;
  ctx = new AudioCtxClass();
  masterGain = ctx.createGain();
  masterGain.gain.value = 0.5;
  masterGain.connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.16;
  musicGain.connect(masterGain);
}

function blip(freq, duration, type, gainValue, dest) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(dest || masterGain);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function noiseBurst(duration, gainValue, filterFreq) {
  if (!ctx) return;
  const size = ctx.sampleRate * duration;
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / size);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = gainValue;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  src.start();
}

export function sfxShoot() {
  blip(880 + Math.random() * 120, 0.08, 'square', 0.05);
}

export function sfxHit() {
  noiseBurst(0.12, 0.12, 2400);
}

export function sfxExplosion() {
  noiseBurst(0.55, 0.32, 900);
  blip(90, 0.4, 'sawtooth', 0.18);
}

export function sfxCrystal() {
  blip(1320, 0.12, 'sine', 0.14);
  setTimeout(() => blip(1760, 0.16, 'sine', 0.12), 70);
}

export function sfxGameOver() {
  blip(220, 0.5, 'sawtooth', 0.2);
  setTimeout(() => blip(165, 0.6, 'sawtooth', 0.2), 220);
  setTimeout(() => blip(110, 0.9, 'sawtooth', 0.22), 460);
}

const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];

export function startMusic() {
  if (!ctx || musicTimer) return;
  musicStep = 0;
  musicTimer = setInterval(() => {
    if (!ctx) return;
    const step = musicStep % 16;
    if (step % 2 === 0) {
      const note = SCALE[(musicStep / 2) % SCALE.length | 0];
      blip(note, 0.24, 'triangle', 0.5, musicGain);
    }
    if (step === 0 || step === 8) {
      blip(SCALE[0] / 2, 0.5, 'sine', 0.7, musicGain);
    }
    musicStep += 1;
  }, 190);
}

export function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}
