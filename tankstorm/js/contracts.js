import { addScore } from './score.js';
import { t } from './i18n.js';
import { state } from './config.js';

const CONTRACT_POOL = [
  {
    id: 'kills',
    icon: '💥',
    nameKey: 'contractKills',
    descKey: 'contractKillsDesc',
    event: 'kill',
    baseTarget: 12,
    targetPerWave: 1.6,
    reward: 260,
    weight: 10,
  },
  {
    id: 'mgKills',
    icon: '🔫',
    nameKey: 'contractMgKills',
    descKey: 'contractMgKillsDesc',
    event: 'kill-machinegun',
    baseTarget: 8,
    targetPerWave: 1.1,
    reward: 300,
    weight: 7,
  },
  {
    id: 'rocketKills',
    icon: '🚀',
    nameKey: 'contractRocketKills',
    descKey: 'contractRocketKillsDesc',
    event: 'kill-rockets',
    baseTarget: 5,
    targetPerWave: 0.8,
    reward: 340,
    weight: 6,
  },
  {
    id: 'cannonKills',
    icon: '🎯',
    nameKey: 'contractCannonKills',
    descKey: 'contractCannonKillsDesc',
    event: 'kill-cannon',
    baseTarget: 7,
    targetPerWave: 1.0,
    reward: 320,
    weight: 6,
  },
  {
    id: 'bossKill',
    icon: '💀',
    nameKey: 'contractBossKill',
    descKey: 'contractBossKillDesc',
    event: 'boss',
    baseTarget: 1,
    targetPerWave: 0.12,
    reward: 480,
    weight: 4,
  },
  {
    id: 'eliteKills',
    icon: '⭐',
    nameKey: 'contractEliteKills',
    descKey: 'contractEliteKillsDesc',
    event: 'elite',
    baseTarget: 3,
    targetPerWave: 0.4,
    reward: 360,
    weight: 5,
  },
  {
    id: 'barrels',
    icon: '🛢️',
    nameKey: 'contractBarrels',
    descKey: 'contractBarrelsDesc',
    event: 'barrel',
    baseTarget: 5,
    targetPerWave: 0.7,
    reward: 300,
    weight: 7,
  },
  {
    id: 'pickups',
    icon: '📦',
    nameKey: 'contractPickups',
    descKey: 'contractPickupsDesc',
    event: 'pickup',
    baseTarget: 4,
    targetPerWave: 0.5,
    reward: 280,
    weight: 7,
  },
  {
    id: 'overclocks',
    icon: '⚡',
    nameKey: 'contractOverclocks',
    descKey: 'contractOverclocksDesc',
    event: 'overclock',
    baseTarget: 6,
    targetPerWave: 0.8,
    reward: 260,
    weight: 5,
  },
  {
    id: 'distance',
    icon: '🛣️',
    nameKey: 'contractDistance',
    descKey: 'contractDistanceDesc',
    event: 'distance',
    baseTarget: 700,
    targetPerWave: 60,
    reward: 240,
    weight: 6,
    distance: true,
  },
  {
    id: 'combo',
    icon: '🔥',
    nameKey: 'contractCombo',
    descKey: 'contractComboDesc',
    event: 'combo',
    baseTarget: 6,
    targetPerWave: 0.25,
    reward: 320,
    weight: 5,
    highest: true,
  },
  {
    id: 'waves',
    icon: '🌊',
    nameKey: 'contractWaves',
    descKey: 'contractWavesDesc',
    event: 'wave',
    baseTarget: 5,
    targetPerWave: 0.3,
    reward: 380,
    weight: 6,
    highest: true,
  },
  {
    id: 'cleanWave',
    icon: '🧹',
    nameKey: 'contractCleanWave',
    descKey: 'contractCleanWaveDesc',
    event: 'no-damage-wave',
    baseTarget: 2,
    targetPerWave: 0.2,
    reward: 420,
    weight: 4,
  },
  {
    id: 'supplyDrops',
    icon: '🚁',
    nameKey: 'contractSupplyDrops',
    descKey: 'contractSupplyDropsDesc',
    event: 'pickup-heli',
    baseTarget: 2,
    targetPerWave: 0.15,
    reward: 300,
    weight: 4,
  },
];

let active = [];
let notifier = null;
let panelElement = null;

function scaledTarget(def, wave) {
  return Math.max(1, Math.round(def.baseTarget + def.targetPerWave * Math.max(0, wave - 1)));
}

export function setContractNotifier(fn) {
  notifier = fn;
}

export function resetContracts() {
  active = [];
  if (panelElement) {
    panelElement.innerHTML = '';
    panelElement.classList.remove('visible');
  }
}

export function rollContracts(wave) {
  const pool = [];
  for (const def of CONTRACT_POOL) {
    for (let i = 0; i < def.weight; i++) {
      pool.push(def);
    }
  }
  active = [];
  const used = new Set();
  let guard = 0;
  while (active.length < 3 && guard < 200) {
    guard += 1;
    const def = pool[Math.floor(Math.random() * pool.length)];
    if (used.has(def.id)) continue;
    used.add(def.id);
    active.push({
      def,
      target: scaledTarget(def, wave),
      progress: 0,
      done: false,
      rewarded: 0,
    });
  }
  refreshContractsPanel();
  return active;
}

export function getActiveContracts() {
  return active;
}

export function contractEvent(event, value = 1) {
  if (!active.length) return;
  for (const contract of active) {
    if (contract.done) continue;
    if (contract.def.event !== event) continue;
    if (contract.def.highest) {
      contract.progress = Math.max(contract.progress, value);
    } else {
      contract.progress += value;
    }
    if (contract.progress >= contract.target) {
      contract.progress = contract.target;
      completeContract(contract);
    }
  }
  refreshContractsPanel();
}

function completeContract(contract) {
  contract.done = true;
  const reward = contract.def.reward;
  addScore(reward);
  contract.rewarded = reward;
  state.shake = Math.min(state.shake + 0.15, 1.0);
  if (notifier) {
    notifier(`${contract.def.icon} ${t('contractComplete')} ${t(contract.def.nameKey)} +${reward}`);
  }
}

export function initContractsPanel() {
  if (panelElement) return panelElement;
  panelElement = document.getElementById('contracts-panel');
  if (!panelElement) {
    panelElement = document.createElement('div');
    panelElement.id = 'contracts-panel';
    const hud = document.getElementById('hud');
    if (hud) hud.appendChild(panelElement);
  }
  return panelElement;
}

export function refreshContractsPanel() {
  if (!panelElement) initContractsPanel();
  if (!panelElement || !active.length) return;
  panelElement.classList.add('visible');
  const parts = [];
  parts.push(`<div class="contract-title">${t('contractsTitle')}</div>`);
  for (const contract of active) {
    const pct = Math.min(100, Math.round((contract.progress / contract.target) * 100));
    const status = contract.done ? t('contractDone') : `${Math.floor(contract.progress)}/${contract.target}`;
    parts.push(`
      <div class="contract-item${contract.done ? ' done' : ''}">
        <div class="contract-row">
          <span class="contract-icon">${contract.def.icon}</span>
          <span class="contract-name">${t(contract.def.nameKey)}</span>
          <span class="contract-progress">${status}</span>
        </div>
        <div class="contract-bar"><div class="contract-fill" style="width:${pct}%"></div></div>
      </div>
    `);
  }
  panelElement.innerHTML = parts.join('');
}

export function hideContractsPanel() {
  if (panelElement) {
    panelElement.classList.remove('visible');
  }
}

export function contractSummaryRows() {
  const rows = [];
  let completed = 0;
  for (const contract of active) {
    if (contract.done) completed += 1;
  }
  if (active.length) {
    rows.push({
      label: t('contractsTitle'),
      value: `${completed}/${active.length}`,
    });
    for (const contract of active) {
      rows.push({
        label: `${contract.def.icon} ${t(contract.def.nameKey)}`,
        value: contract.done ? `✓ +${contract.rewarded}` : `${Math.floor(contract.progress)}/${contract.target}`,
      });
    }
  }
  return rows;
}

export function contractDefsForBestiary() {
  return CONTRACT_POOL.map((def) => ({
    id: def.id,
    icon: def.icon,
    nameKey: def.nameKey,
    descKey: def.descKey,
    reward: def.reward,
  }));
}
