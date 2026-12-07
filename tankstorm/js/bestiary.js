import { t } from './i18n.js';
import { EnemyTypes } from './config.js';

const ENEMY_ORDER = ['scout', 'medium', 'heavy', 'artillery', 'boss'];

const STAT_KEYS = {
  scout: { speed: 'bestiaryFast', armor: 'bestiaryFragile', threat: 'bestiaryLow' },
  medium: { speed: 'bestiaryMedium', armor: 'bestiaryMedium', threat: 'bestiaryMedium' },
  heavy: { speed: 'bestiarySlow', armor: 'bestiaryTough', threat: 'bestiaryHigh' },
  artillery: { speed: 'bestiaryMedium', armor: 'bestiaryMedium', threat: 'bestiaryHigh' },
  boss: { speed: 'bestiarySlow', armor: 'bestiaryVeryTough', threat: 'bestiaryExtreme' },
};

const TYPE_ICONS = {
  scout: '🟫',
  medium: '🟧',
  heavy: '🟥',
  artillery: '🟨',
  boss: '💀',
};

export function bestiaryRows() {
  return ENEMY_ORDER.map((id) => {
    const def = EnemyTypes[id];
    const stats = STAT_KEYS[id];
    return {
      id,
      icon: TYPE_ICONS[id],
      name: t(`enemy${id.charAt(0).toUpperCase()}${id.slice(1)}`),
      desc: t(`bestiary${id.charAt(0).toUpperCase()}${id.slice(1)}Desc`),
      hp: def.hp,
      speed: t(stats.speed),
      armor: t(stats.armor),
      threat: t(stats.threat),
      score: def.score,
    };
  });
}

export function weaponRows() {
  return [
    {
      id: 'cannon',
      icon: '💥',
      name: t('weaponCannon'),
      desc: t('armoryCannonDesc'),
    },
    {
      id: 'machinegun',
      icon: '🔫',
      name: t('weaponMG'),
      desc: t('armoryMGDesc'),
    },
    {
      id: 'rockets',
      icon: '🚀',
      name: t('weaponRockets'),
      desc: t('armoryRocketsDesc'),
    },
  ];
}

export function pickupRows() {
  return [
    { id: 'repair', icon: '🟩', name: t('repair'), desc: t('repairSub') },
    { id: 'rockets', icon: '🚀', name: t('weaponRockets'), desc: t('rocketsSub') },
    { id: 'overclock', icon: '⚡', name: t('overclock'), desc: t('overclockSub') },
  ];
}
