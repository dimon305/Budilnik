import { getCtx, getBus, makeNoiseBuffer, playTone } from './core.js';

let windSource = null;
let windGain = null;
let rumbleTimer = 0;
let running = false;

function createWindLoop(ctx) {
  const duration = 6;
  const size = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  let last = 0;
  for (let i = 0; i < size; i++) {
    const white = Math.random() * 2 - 1;
    last = 0.985 * last + 0.015 * white;
    data[i] = last * 3.2;
  }

  for (let i = 0; i < size; i++) {
    const t = i / size;
    const swell = 0.55 + 0.45 * Math.sin(t * Math.PI * 4);
    data[i] *= swell;
  }

  return buffer;
}

export function startAmbience() {
  const ctx = getCtx();
  if (!ctx || running) return;
  running = true;

  const bus = getBus('music');
  if (!bus) return;

  windGain = ctx.createGain();
  windGain.gain.value = 0.12;
  windGain.connect(bus);

  windSource = ctx.createBufferSource();
  windSource.buffer = createWindLoop(ctx);
  windSource.loop = true;
  windSource.connect(windGain);
  windSource.start();
}

export function stopAmbience() {
  running = false;
  if (windSource) {
    try {
      windSource.stop();
    } catch (e) {
      /* already stopped */
    }
    windSource.disconnect();
    windSource = null;
  }
  if (windGain) {
    windGain.disconnect();
    windGain = null;
  }
}

export function setAmbienceIntensity(value) {
  if (windGain) {
    windGain.gain.value = 0.08 + Math.min(1, Math.max(0, value)) * 0.14;
  }
}

export function updateAmbience(dt, intensity = 0) {
  if (!running) return;
  rumbleTimer -= dt;
  if (rumbleTimer <= 0) {
    rumbleTimer = 7 + Math.random() * 9 - intensity * 3;
    playTone({
      freq: 42 + Math.random() * 18,
      freqEnd: 24,
      type: 'sine',
      duration: 1.6 + Math.random(),
      gainValue: 0.05 + intensity * 0.05,
      bus: 'music',
    });
  }
}
