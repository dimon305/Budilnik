import { getCtx, getBus, playTone, playNoise } from './core.js';

let running = false;
let schedulerId = null;
let step = 0;
let nextNoteTime = 0;
let intensity = 0;

const BPM = 92;
const STEP_SEC = 60 / BPM / 4;

export function startMusic() {
  const ctx = getCtx();
  if (!ctx || running) return;
  running = true;
  step = 0;
  nextNoteTime = ctx.currentTime + 0.1;
  schedulerId = setInterval(scheduler, 60);
}

export function stopMusic() {
  running = false;
  if (schedulerId) {
    clearInterval(schedulerId);
    schedulerId = null;
  }
}

export function setMusicIntensity(value) {
  musicIntensityValue = Math.max(0, Math.min(1, value));
  intensity = Math.max(0, Math.min(1, value));
}

function scheduler() {
  const ctx = getCtx();
  if (!ctx || !running) return;
  while (nextNoteTime < ctx.currentTime + 0.18) {
    scheduleStep(step, nextNoteTime);
    nextNoteTime += STEP_SEC;
    step += 1;
  }
}

function kick(time, volumeMul = 1) {
  const ctx = getCtx();
  const bus = getBus('music');
  if (!ctx || !bus) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(110, time);
  osc.frequency.exponentialRampToValueAtTime(38, time + 0.16);
  gain.gain.setValueAtTime(0.5 * volumeMul, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
  osc.connect(gain);
  gain.connect(bus);
  osc.start(time);
  osc.stop(time + 0.25);
}

function snare(time, volume = 0.2) {
  const ctx = getCtx();
  const bus = getBus('music');
  if (!ctx || !bus) return;
  const src = ctx.createBufferSource();
  src.buffer = makeNoiseBuffer(0.16);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(bus);
  src.start(time);
}

function tom(time, freq) {
  const ctx = getCtx();
  const bus = getBus('music');
  if (!ctx || !bus) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, time);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.72, time + 0.3);
  gain.gain.setValueAtTime(0.24, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.32);
  osc.connect(gain);
  gain.connect(bus);
  osc.start(time);
  osc.stop(time + 0.35);
}

function droneNote(time, freq, duration) {
  const ctx = getCtx();
  const bus = getBus('music');
  if (!ctx || !bus) return;
  const osc = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.value = freq;
  sub.type = 'sine';
  sub.frequency.value = freq / 2;
  filter.type = 'lowpass';
  filter.frequency.value = 380 + intensity * 500;
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(0.07, time + 0.4);
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
  osc.connect(filter);
  sub.connect(filter);
  filter.connect(gain);
  gain.connect(bus);
  osc.start(time);
  sub.start(time);
  osc.stop(time + duration + 0.1);
  sub.stop(time + duration + 0.1);
}

const PROGRESSION = [110, 110, 130.81, 98];


function bassNote(time, freq, duration) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(freq, time);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(0.16, time + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(getBus('music'));
  osc.start(time);
  osc.stop(time + duration + 0.05);
}

function hat(time, volume = 0.05) {
  const ctx = getCtx();
  if (!ctx) return;
  const size = Math.floor(ctx.sampleRate * 0.04);
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / size, 2);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 7000;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(getBus('music'));
  src.start(time);
}

function fill(time) {
  for (let i = 0; i < 4; i++) {
    tom(time + i * 0.09, 220 - i * 30);
  }
}

let musicIntensityValue = 0.2;

function getMusicIntensity() {
  return musicIntensityValue;
}

function scheduleStep(s, time) {
  const bar = Math.floor(s / 16) % 4;
  const intensity = getMusicIntensity();

  if (s % 4 === 0) kick(time);
  if (intensity > 0.35 && s % 8 === 4) kick(time, 0.7);

  if (s % 8 === 4) snare(time, 0.16 + intensity * 0.1);
  if (intensity > 0.6 && s % 16 === 14) snare(time, 0.22);

  if (intensity > 0.3 && s % 2 === 1) hat(time, 0.03 + intensity * 0.04);
  if (intensity > 0.7 && s % 4 === 2) hat(time, 0.05);

  const drone = s % 32;
  if (drone === 0) droneNote(time, 55, 2.2);
  if (drone === 16) droneNote(time, 65.4, 1.8);

  if (intensity > 0.25) {
    const bassPattern = [55, 0, 55, 0, 73.4, 0, 55, 0];
    const note = bassPattern[s % 8];
    if (note) bassNote(time, note, 0.22);
  }
  if (intensity > 0.55) {
    const bassPattern2 = [55, 55, 0, 55, 65.4, 0, 82.4, 73.4];
    const note2 = bassPattern2[s % 8];
    if (note2) bassNote(time, note2, 0.18);
  }

  if (intensity > 0.8 && bar === 3 && s % 16 === 12) {
    fill(time);
  }
}
