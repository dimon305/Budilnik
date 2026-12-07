import { t } from './i18n.js';

export const MEDALS = [
  {
    id: 'untouchable',
    icon: '🕊️',
    nameKey: 'medalUntouchable',
    descKey: 'medalUntouchableDesc',
    tier: 'gold',
    check: (summary, session) => summary.kills >= 10 && session.untouchedWave,
  },
  {
    id: 'sharpshooter',
    icon: '🎯',
    nameKey: 'medalSharpshooter',
    descKey: 'medalSharpshooterDesc',
    tier: 'silver',
    check: (summary, session, accuracy) => accuracy >= 0.55 && summary.kills >= 12,
  },
  {
    id: 'demolisher',
    icon: '🛢️',
    nameKey: 'medalDemolisher',
    descKey: 'medalDemolisherDesc',
    tier: 'silver',
    check: (summary, session) => session.barrels >= 6,
  },
  {
    id: 'bossSlayer',
    icon: '💀',
    nameKey: 'medalBossSlayer',
    descKey: 'medalBossSlayerDesc',
    tier: 'gold',
    check: (summary, session) => session.bossKills >= 2,
  },
  {
    id: 'comboMaster',
    icon: '🔥',
    nameKey: 'medalComboMaster',
    descKey: 'medalComboMasterDesc',
    tier: 'gold',
    check: (summary) => summary.bestCombo >= 10,
  },
  {
    id: 'survivor',
    icon: '🛡️',
    nameKey: 'medalSurvivor',
    descKey: 'medalSurvivorDesc',
    tier: 'bronze',
    check: (summary) => summary.wave >= 8,
  },
  {
    id: 'veteran',
    icon: '🎖️',
    nameKey: 'medalVeteran',
    descKey: 'medalVeteranDesc',
    tier: 'gold',
    check: (summary) => summary.wave >= 12,
  },
  {
    id: 'collector',
    icon: '📦',
    nameKey: 'medalCollector',
    descKey: 'medalCollectorDesc',
    tier: 'bronze',
    check: (summary, session) => session.pickups >= 6,
  },
  {
    id: 'overclocker',
    icon: '⚡',
    nameKey: 'medalOverclocker',
    descKey: 'medalOverclockerDesc',
    tier: 'bronze',
    check: (summary, session) => session.overclocksUsed >= 5,
  },
  {
    id: 'mgSpecialist',
    icon: '🔫',
    nameKey: 'medalMgSpecialist',
    descKey: 'medalMgSpecialistDesc',
    tier: 'silver',
    check: (summary, session) => session.mgKills >= 15,
  },
  {
    id: 'rocketSpecialist',
    icon: '🚀',
    nameKey: 'medalRocketSpecialist',
    descKey: 'medalRocketSpecialistDesc',
    tier: 'silver',
    check: (summary, session) => session.rocketKills >= 8,
  },
  {
    id: 'scorer',
    icon: '💎',
    nameKey: 'medalScorer',
    descKey: 'medalScorerDesc',
    tier: 'gold',
    check: (summary) => summary.score >= 5000,
  },
  {
    id: 'legend',
    icon: '👑',
    nameKey: 'medalLegend',
    descKey: 'medalLegendDesc',
    tier: 'gold',
    check: (summary) => summary.score >= 10000,
  },
  {
    id: 'firstSteps',
    icon: '🥾',
    nameKey: 'medalFirstSteps',
    descKey: 'medalFirstStepsDesc',
    tier: 'bronze',
    check: (summary, session) => summary.kills >= 3 && summary.wave >= 2,
  },
];

const TIER_ORDER = { gold: 0, silver: 1, bronze: 2 };
const TIER_SCORE = { gold: 60, silver: 30, bronze: 15 };

export function computeMedals(summary, session, accuracy) {
  const earned = [];
  for (const medal of MEDALS) {
    let pass = false;
    try {
      pass = !!medal.check(summary, session, accuracy);
    } catch (e) {
      pass = false;
    }
    if (pass) {
      earned.push(medal);
    }
  }
  earned.sort((a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier]);
  return earned;
}

export function medalBonusScore(earned) {
  let bonus = 0;
  for (const medal of earned) {
    bonus += TIER_SCORE[medal.tier] || 10;
  }
  return bonus;
}

export function medalRows(earned) {
  if (!earned.length) {
    return [{
      label: t('medalsTitle'),
      value: t('medalsNone'),
    }];
  }
  const rows = [{
    label: t('medalsTitle'),
    value: `×${earned.length}`,
  }];
  for (const medal of earned) {
    rows.push({
      label: `${medal.icon} ${t(medal.nameKey)}`,
      value: t(`medalTier${medal.tier.charAt(0).toUpperCase()}${medal.tier.slice(1)}`),
    });
  }
  return rows;
}

export function medalToastLines(earned) {
  const lines = [];
  for (const medal of earned) {
    if (medal.tier === 'gold') {
      lines.push(`${medal.icon} ${t(medal.nameKey)}`);
    }
  }
  return lines;
}

export function medalCount() {
  return MEDALS.length;
}

export function medalById(id) {
  return MEDALS.find((m) => m.id === id) || null;
}
