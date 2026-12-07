import { t, getLang } from '../i18n.js';

let enabled = true;
let voicesReady = false;
let ruVoice = null;
let enVoice = null;
let lastAnnounceTime = 0;
const MIN_GAP_MS = 1600;

function pickVoices() {
  if (typeof speechSynthesis === 'undefined') return;
  const voices = speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return;
  ruVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ru')) || null;
  enVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('en')) || null;
  voicesReady = true;
}

export function initVoice() {
  if (typeof speechSynthesis === 'undefined') {
    enabled = false;
    return;
  }
  pickVoices();
  speechSynthesis.onvoiceschanged = pickVoices;
}

export function setVoiceEnabled(value) {
  enabled = !!value;
  if (!enabled && typeof speechSynthesis !== 'undefined') {
    speechSynthesis.cancel();
  }
}

export function isVoiceEnabled() {
  return enabled;
}

export function speak(textKeyOrText, { rate = 0.95, pitch = 0.9, volume = 0.85, force = false } = {}) {
  if (!enabled || typeof speechSynthesis === 'undefined') return;

  const now = Date.now();
  if (!force && now - lastAnnounceTime < MIN_GAP_MS) return;
  lastAnnounceTime = now;

  let text = textKeyOrText;
  const translated = t(textKeyOrText);
  if (translated !== textKeyOrText) {
    text = translated;
  }
  if (!text) return;

  try {
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    if (!voicesReady) pickVoices();
    const lang = getLang();
    if (lang === 'ru' && ruVoice) utterance.voice = ruVoice;
    if (lang !== 'ru' && enVoice) utterance.voice = enVoice;
    utterance.lang = lang === 'ru' ? 'ru-RU' : 'en-US';
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;
    speechSynthesis.speak(utterance);
  } catch (e) {
    /* speech unavailable */
  }
}

export function announceWaveNumber(n) {
  speak(`Волна ${n}`, { force: false });
}

export function announceBoss() {
  speak('annBoss', { rate: 0.85, pitch: 0.75, force: true });
}

export function announceGameOver() {
  speak('annGameOver', { rate: 0.9, pitch: 0.8, force: true });
}

export function announceRecord() {
  speak('annRecord', { rate: 1.0, pitch: 1.0, force: true });
}

export function announcePickup(kind) {
  if (kind === 'repair') speak('annRepair', { force: false });
  else if (kind === 'rockets') speak('annRockets', { force: false });
  else if (kind === 'overclock') speak('annOverclock', { force: false });
}

export function announceMission(nameText) {
  speak(nameText, { rate: 0.95, force: true });
}

export function stopVoice() {
  if (typeof speechSynthesis !== 'undefined') {
    speechSynthesis.cancel();
  }
}
