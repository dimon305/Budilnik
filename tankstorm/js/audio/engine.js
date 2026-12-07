import { getCtx, getBus, hasSample, getBuffer, makeNoiseBuffer } from './core.js';

let loopSource = null;
let loopGain = null;

let rumbleSource = null;
let rumbleGain = null;

let rattleTimer = 0;

export function startEngine() {
  const ctx = getCtx();
  const bus = getBus('engine');
  if (!ctx || !bus || loopSource) return;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  loopGain = ctx.createGain();
  loopGain.gain.value = 0;
  filter.connect(loopGain);
  loopGain.connect(bus);

  if (hasSample('engineLoop')) {
    loopSource = ctx.createBufferSource();
    loopSource.buffer = getBuffer('engineLoop');
    loopSource.loop = true;
    loopSource.playbackRate.value = 0.85;
    loopSource.connect(filter);
    loopSource.start();
  }

  rumbleSource = ctx.createBufferSource();
  rumbleSource.buffer = makeNoiseBuffer(2);
  rumbleSource.loop = true;
  const rumbleFilter = ctx.createBiquadFilter();
  rumbleFilter.type = 'lowpass';
  rumbleFilter.frequency.value = 140;
  rumbleGain = ctx.createGain();
  rumbleGain.gain.value = 0;
  rumbleSource.connect(rumbleFilter);
  rumbleFilter.connect(rumbleGain);
  rumbleGain.connect(bus);
  rumbleSource.start();
}

export function updateEngine(dt, speedNorm, moving) {
  if (!loopGain) return;
  const target = moving ? 0.16 + speedNorm * 0.14 : 0.08;
  loopGain.gain.value += (target - loopGain.gain.value) * Math.min(1, dt * 4);

  if (loopSource) {
    loopSource.playbackRate.value = 0.7 + speedNorm * 0.75;
  }
  if (rumbleGain) {
    rumbleGain.gain.value = moving ? 0.05 + speedNorm * 0.09 : 0.02;
  }

  rattleTimer -= dt;
  if (moving && rattleTimer <= 0) {
    rattleTimer = 0.09 + Math.random() * 0.08;
    const ctx = getCtx();
    const bus = getBus('engine');
    if (ctx && bus) {
      const src = ctx.createBufferSource();
      src.buffer = makeNoiseBuffer(0.035);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 300 + Math.random() * 500;
      const gain = ctx.createGain();
      gain.gain.value = 0.05 + speedNorm * 0.06;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      src.start();
    }
  }
}

export function stopEngine() {
  if (loopSource) {
    try { loopSource.stop(); } catch (e) { /* already stopped */ }
    loopSource = null;
  }
  if (rumbleSource) {
    try { rumbleSource.stop(); } catch (e) { /* already stopped */ }
    rumbleSource = null;
  }
  loopGain = null;
  rumbleGain = null;
}
