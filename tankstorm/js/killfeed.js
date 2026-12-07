import { t } from './i18n.js';

const MAX_ROWS = 5;
const ROW_LIFE_MS = 3200;

const TYPE_ICONS = {
  scout: '🟤',
  medium: '🟠',
  heavy: '🔴',
  artillery: '🟡',
  boss: '💀',
};

let container = null;
let rows = [];

export function initKillfeed(element) {
  container = element;
  container.innerHTML = '';
  rows = [];
}

export function addKill(typeId, label) {
  if (!container) return;
  const row = document.createElement('div');
  row.className = `killfeed-row kill-${typeId}`;
  const icon = TYPE_ICONS[typeId] || '💥';
  row.innerHTML = `<span class="killfeed-icon">${icon}</span><span>${label || t('killfeedKill')}</span>`;
  container.appendChild(row);
  const record = { row, born: Date.now() };
  rows.push(record);
  requestAnimationFrame(() => row.classList.add('visible'));
  setTimeout(() => {
    row.classList.remove('visible');
    setTimeout(() => {
      row.remove();
      rows = rows.filter((r) => r !== record);
    }, 300);
  }, ROW_LIFE_MS);

  while (container.children.length > MAX_ROWS) {
    container.firstChild.remove();
    rows.shift();
  }
}

export function addEvent(text, icon = '📡') {
  if (!container) return;
  const row = document.createElement('div');
  row.className = 'killfeed-row kill-event';
  row.innerHTML = `<span class="killfeed-icon">${icon}</span><span>${text}</span>`;
  container.appendChild(row);
  requestAnimationFrame(() => row.classList.add('visible'));
  setTimeout(() => {
    row.classList.remove('visible');
    setTimeout(() => row.remove(), 300);
  }, ROW_LIFE_MS + 600);
}

export function clearKillfeed() {
  if (!container) return;
  container.innerHTML = '';
  rows = [];
}
