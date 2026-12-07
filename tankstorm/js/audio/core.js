let ctx = null;
let buses = null;
const buffers = new Map();
const failed = new Set();

export const SAMPLE_FILES = {
  cannonShot: 'cannon-shot.wav',
  cannonThud: 'cannon-thud.wav',
  mgShot: 'gunshot-small.mp3',
  explosionSmall: 'explosion-1.mp3',
  explosionDistant: 'explosion-distant.mp3',
  explosionMechanical: 'explosion-mechanical.wav',
  explosionDeep: 'explosion-deep.wav',
  explosionBig: 'explosion-big.mp3',
  metalHit1: 'metal-hit-1.ogg',
  metalHit2: 'metal-hit-2.ogg',
  engineLoop: 'engine-loop.ogg',
  engineRev: 'engine-rev.ogg',
};

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtxClass) return null;
  ctx = new AudioCtxClass();
  const master = ctx.createGain();
  master.connect(ctx.destination);
  const sfx = ctx.createGain();
  sfx.connect(master);
  const engine = ctx.createGain();
  engine.connect(master);
  const music = ctx.createGain();
  music.connect(master);
  buses = { master, sfx, engine, music };
  return ctx;
}

export function getCtx() {
  return ctx;
}

export function setBusVolume(bus, volume) {
  if (!buses || !buses[bus]) return;
  buses[bus].gain.value = volume;
}

export function applyVolumes(settings) {
  if (!buses) return;
  buses.master.gain.value = settings.volMaster;
  buses.sfx.gain.value = settings.volSfx;
  buses.music.gain.value = settings.volMusic;
  buses.engine.gain.value = settings.volSfx * 0.9;
}

export function suspendAudio() {
  if (ctx && ctx.state === 'running') ctx.suspend();
}

export function resumeAudio() {
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export async function loadSamples() {
  if (!ctx) return;
  const jobs = Object.entries(SAMPLE_FILES).map(async ([name, file]) => {
    if (buffers.has(name) || failed.has(name)) return;
    try {
      const response = await fetch(`sounds/${file}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.arrayBuffer();
      const decoded = await ctx.decodeAudioData(data);
      buffers.set(name, decoded);
    } catch (e) {
      failed.add(name);
    }
  });
  await Promise.all(jobs);
}

export function hasSample(name) {
  return buffers.has(name);
}

export function playSample(name, { volume = 1, rate = 1, bus = 'sfx' } = {}) {
  if (!ctx || !buses) return null;
  const buffer = buffers.get(name);
  if (!buffer) return null;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(buses[bus]);
  source.start();
  return source;
}

export function makeNoiseBuffer(duration) {
  const size = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function playNoise({
  duration = 0.3,
  gainValue = 0.2,
  filterType = 'lowpass',
  filterFreq = 1200,
  filterQ = 0.7,
  freqEnd = null,
  bus = 'sfx',
} = {}) {
  if (!ctx || !buses) return;
  const src = ctx.createBufferSource();
  src.buffer = makeNoiseBuffer(duration);
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
  filter.Q.value = filterQ;
  if (freqEnd !== null) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), ctx.currentTime + duration);
  }
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(buses[bus]);
  src.start();
}

export function playTone({
  freq = 220,
  freqEnd = null,
  type = 'sine',
  duration = 0.3,
  gainValue = 0.15,
  delay = 0,
  bus = 'sfx',
} = {}) {
  if (!ctx || !buses) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t0 = ctx.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
  }
  gain.gain.setValueAtTime(gainValue, t0);
  gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);
  osc.connect(gain);
  gain.connect(buses[bus]);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export function getBus(bus) {
  return buses ? buses[bus] : null;
}

export function getBuffer(name) {
  return buffers.get(name) || null;
}
