let ctx = null;
let masterGain = null;

let engineOsc = null;
let engineFilter = null;
let engineGain = null;

let ambientSrc = null;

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
}

function noiseBuffer(duration) {
  const size = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function startEngine() {
  if (!ctx || engineOsc) return;
  engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 55;
  engineFilter = ctx.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 220;
  engineGain = ctx.createGain();
  engineGain.gain.value = 0.05;
  engineOsc.connect(engineFilter);
  engineFilter.connect(engineGain);
  engineGain.connect(masterGain);
  engineOsc.start();
}

export function stopEngine() {
  if (engineOsc) {
    engineOsc.stop();
    engineOsc.disconnect();
    engineOsc = null;
  }
}

export function setEngine(speedNorm) {
  if (!engineOsc) return;
  engineOsc.frequency.value = 52 + speedNorm * 42;
  engineGain.gain.value = 0.045 + speedNorm * 0.05;
}

export function startAmbient() {
  if (!ctx || ambientSrc) return;
  ambientSrc = ctx.createBufferSource();
  ambientSrc.buffer = noiseBuffer(3);
  ambientSrc.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 380;
  filter.Q.value = 0.4;
  const gain = ctx.createGain();
  gain.gain.value = 0.02;
  ambientSrc.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  ambientSrc.start();
}

export function stopAmbient() {
  if (ambientSrc) {
    ambientSrc.stop();
    ambientSrc.disconnect();
    ambientSrc = null;
  }
}

export function sfxShot(quiet = false) {
  if (!ctx) return;
  const size = Math.floor(ctx.sampleRate * 0.18);
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / size, 2.2);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = quiet ? 900 : 2600;
  const gain = ctx.createGain();
  gain.gain.value = quiet ? 0.12 : 0.3;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  src.start();

  const thump = ctx.createOscillator();
  const thumpGain = ctx.createGain();
  thump.type = 'sine';
  thump.frequency.setValueAtTime(quiet ? 70 : 95, ctx.currentTime);
  thump.frequency.exponentialRampToValueAtTime(38, ctx.currentTime + 0.15);
  thumpGain.gain.setValueAtTime(quiet ? 0.14 : 0.3, ctx.currentTime);
  thumpGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
  thump.connect(thumpGain);
  thumpGain.connect(masterGain);
  thump.start();
  thump.stop(ctx.currentTime + 0.2);
}

export function sfxExplosion() {
  if (!ctx) return;
  const size = Math.floor(ctx.sampleRate * 0.8);
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / size, 1.6);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(160, ctx.currentTime + 0.7);
  const gain = ctx.createGain();
  gain.gain.value = 0.45;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  src.start();

  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(60, ctx.currentTime);
  sub.frequency.exponentialRampToValueAtTime(28, ctx.currentTime + 0.6);
  subGain.gain.setValueAtTime(0.4, ctx.currentTime);
  subGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
  sub.connect(subGain);
  subGain.connect(masterGain);
  sub.start();
  sub.stop(ctx.currentTime + 0.75);
}

export function sfxClank() {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(310, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.12);
  gain.gain.setValueAtTime(0.16, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start();
  osc.stop(ctx.currentTime + 0.15);
}

export function sfxWave() {
  if (!ctx) return;
  const notes = [196, 261.63, 329.63];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const t0 = ctx.currentTime + i * 0.14;
    gain.gain.setValueAtTime(0.16, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.4);
  });
}

export function sfxRepair() {
  if (!ctx) return;
  const notes = [392, 493.88, 587.33];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const t0 = ctx.currentTime + i * 0.08;
    gain.gain.setValueAtTime(0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.35);
  });
}

export function sfxGameOver() {
  if (!ctx) return;
  const notes = [220, 174.61, 146.83, 110];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    const t0 = ctx.currentTime + i * 0.24;
    gain.gain.setValueAtTime(0.16, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.6);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.65);
  });
}
