import { state } from './config.js';
import { loadProfile, grantAchievement, hasAchievement, bumpCounter, saveProfile } from './storage.js';

export const ACHIEVEMENTS = [
  {
    id: 'firstBlood',
    icon: '🩸',
    nameKey: 'achFirstBlood',
    descKey: 'achFirstBloodDesc',
    check: (session, profile) => profile.totalKills + session.kills >= 1,
  },
  {
    id: 'wave5',
    icon: '🛡️',
    nameKey: 'achWave5',
    descKey: 'achWave5Desc',
    check: (session) => session.waveReached >= 5,
  },
  {
    id: 'wave10',
    icon: '⭐',
    nameKey: 'achWave10',
    descKey: 'achWave10Desc',
    check: (session) => session.waveReached >= 10,
  },
  {
    id: 'wave15',
    icon: '🏆',
    nameKey: 'achWave15',
    descKey: 'achWave15Desc',
    check: (session) => session.waveReached >= 15,
  },
  {
    id: 'kills25',
    icon: '💥',
    nameKey: 'achKills25',
    descKey: 'achKills25Desc',
    check: (session) => session.kills >= 25,
  },
  {
    id: 'kills100',
    icon: '☠️',
    nameKey: 'achKills100',
    descKey: 'achKills100Desc',
    check: (session, profile) => profile.totalKills + session.kills >= 100,
  },
  {
    id: 'kills500',
    icon: '⚰️',
    nameKey: 'achKills500',
    descKey: 'achKills500Desc',
    check: (session, profile) => profile.totalKills + session.kills >= 500,
  },
  {
    id: 'bossHunter',
    icon: '👹',
    nameKey: 'achBoss',
    descKey: 'achBossDesc',
    check: (session, profile) => profile.bossKills + session.bossKills >= 1,
  },
  {
    id: 'bossHunter3',
    icon: '🐉',
    nameKey: 'achBoss3',
    descKey: 'achBoss3Desc',
    check: (session, profile) => profile.bossKills + session.bossKills >= 3,
  },
  {
    id: 'barrels10',
    icon: '🛢️',
    nameKey: 'achBarrels',
    descKey: 'achBarrelsDesc',
    check: (session, profile) => profile.barrelsDestroyed + session.barrels >= 10,
  },
  {
    id: 'pickups10',
    icon: '📦',
    nameKey: 'achPickups',
    descKey: 'achPickupsDesc',
    check: (session, profile) => profile.pickupsTaken + session.pickups >= 10,
  },
  {
    id: 'untouchedWave',
    icon: '✨',
    nameKey: 'achUntouched',
    descKey: 'achUntouchedDesc',
    check: (session) => session.untouchedWave,
  },
  {
    id: 'score1k',
    icon: '🎖️',
    nameKey: 'achScore1k',
    descKey: 'achScore1kDesc',
    check: (session) => session.score >= 1000,
  },
  {
    id: 'score5k',
    icon: '🏅',
    nameKey: 'achScore5k',
    descKey: 'achScore5kDesc',
    check: (session) => session.score >= 5000,
  },
  {
    id: 'combo10',
    icon: '🔥',
    nameKey: 'achCombo',
    descKey: 'achComboDesc',
    check: (session) => session.bestCombo >= 10,
  },
  {
    id: 'games10',
    icon: '🎯',
    nameKey: 'achGames',
    descKey: 'achGamesDesc',
    check: (session, profile) => profile.gamesPlayed >= 10,
  },
];

  {
    id: 'wave20',
    icon: '👑',
    nameKey: 'achWave20',
    descKey: 'achWave20Desc',
    check: (session) => session.waveReached >= 20,
  },
  {
    id: 'score10k',
    icon: '💎',
    nameKey: 'achScore10k',
    descKey: 'achScore10kDesc',
    check: (session) => session.score >= 10000,
  },
  {
    id: 'overclockUser',
    icon: '⚡',
    nameKey: 'achOverclock',
    descKey: 'achOverclockDesc',
    check: (session) => session.overclocksUsed >= 1,
  },
  {
    id: 'mgMaster',
    icon: '🔫',
    nameKey: 'achMgMaster',
    descKey: 'achMgMasterDesc',
    check: (session) => session.mgKills >= 50,
  },
  {
    id: 'rocketMaster',
    icon: '🚀',
    nameKey: 'achRocketMaster',
    descKey: 'achRocketMasterDesc',
    check: (session) => session.rocketKills >= 30,
  },
  {
    id: 'collector',
    icon: '🎒',
    nameKey: 'achCollector',
    descKey: 'achCollectorDesc',
    check: (session, profile) => profile.pickupsTaken + session.pickups >= 25,
  },
  {
    id: 'barrelChain',
    icon: '🧨',
    nameKey: 'achBarrelChain',
    descKey: 'achBarrelChainDesc',
    check: (session) => session.barrelsThisWave >= 3,
  },
  {
    id: 'padawan',
    icon: '🎮',
    nameKey: 'achPadawan',
    descKey: 'achPadawanDesc',
    check: (session) => session.tutorialDone,
  },
];

export function getAchievementDef(id) {
  return ACHIEVEMENTS.find((a) => a.id === id) || null;
}

export function createSession() {
  return {
    kills: 0,
    bossKills: 0,
    barrels: 0,
    pickups: 0,
    waveReached: 0,
    bestCombo: 0,
    score: 0,
    untouchedWave: false,
    finished: false,
    overclocksUsed: 0,
    mgKills: 0,
    rocketKills: 0,
    barrelsThisWave: 0,
    tutorialDone: false,
  };
}

export function checkAchievements(session, toastFn) {
  const profile = loadProfile();
  let changed = false;
  for (const def of ACHIEVEMENTS) {
    if (hasAchievement(def.id)) continue;
    let unlocked = false;
    try {
      unlocked = !!def.check(session, profile);
    } catch (e) {
      unlocked = false;
    }
    if (unlocked) {
      grantAchievement(def.id);
      changed = true;
      if (toastFn) {
        toastFn(def);
      }
    }
  }
  if (changed) {
    saveProfile();
  }
  return changed;
}

export function unlockedCount() {
  const profile = loadProfile();
  let count = 0;
  for (const def of ACHIEVEMENTS) {
    if (profile.achievements[def.id]) count += 1;
  }
  return count;
}

export function sessionKill(session) {
  session.kills += 1;
}

export function sessionBossKill(session) {
  session.bossKills += 1;
}

export function sessionBarrel(session) {
  session.barrels += 1;
  session.barrelsThisWave += 1;
  bumpCounter('barrelsDestroyed');
}

export function sessionOverclock(session) {
  session.overclocksUsed += 1;
}

export function sessionWeaponKill(session, weaponId) {
  if (weaponId === 'machinegun') {
    session.mgKills += 1;
  } else if (weaponId === 'rockets') {
    session.rocketKills += 1;
  }
}

export function resetWaveBarrels(session) {
  session.barrelsThisWave = 0;
}

export function sessionPickup(session) {
  session.pickups += 1;
  bumpCounter('pickupsTaken');
}

export function sessionWave(session, wave) {
  if (wave > session.waveReached) {
    session.waveReached = wave;
  }
}
