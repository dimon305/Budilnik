export const stats = {
  shots: {},
  hits: {},
  killsByWeapon: {},
  barrels: 0,
  pickups: 0,
  damageTaken: 0,
  distanceMoved: 0,
  timePlayed: 0,
};

export function resetStats() {
  stats.shots = {};
  stats.hits = {};
  stats.killsByWeapon = {};
  stats.barrels = 0;
  stats.pickups = 0;
  stats.damageTaken = 0;
  stats.distanceMoved = 0;
  stats.timePlayed = 0;
}

export function trackShot(weaponId) {
  stats.shots[weaponId] = (stats.shots[weaponId] || 0) + 1;
}

export function trackHit(weaponId, killed) {
  stats.hits[weaponId] = (stats.hits[weaponId] || 0) + 1;
  if (killed) {
    stats.killsByWeapon[weaponId] = (stats.killsByWeapon[weaponId] || 0) + 1;
  }
}

export function trackBarrel() {
  stats.barrels += 1;
}

export function trackPickup() {
  stats.pickups += 1;
}

export function trackDamage(amount = 1) {
  stats.damageTaken += amount;
}

export function trackDistance(meters) {
  stats.distanceMoved += meters;
}

export function trackTime(dt) {
  stats.timePlayed += dt;
}

function weaponTotal(map) {
  let sum = 0;
  for (const key of Object.keys(map)) {
    sum += map[key];
  }
  return sum;
}

export function accuracyPercent() {
  const shots = weaponTotal(stats.shots);
  const hits = weaponTotal(stats.hits);
  if (shots === 0) return 0;
  return Math.round((hits / shots) * 100);
}

export function totalShots() {
  return weaponTotal(stats.shots);
}

export function totalHits() {
  return weaponTotal(stats.hits);
}

export function weaponAccuracy(weaponId) {
  const shots = stats.shots[weaponId] || 0;
  const hits = stats.hits[weaponId] || 0;
  if (shots === 0) return null;
  return Math.round((hits / shots) * 100);
}

export function bestWeapon() {
  let bestId = null;
  let bestKills = -1;
  for (const id of Object.keys(stats.killsByWeapon)) {
    if (stats.killsByWeapon[id] > bestKills) {
      bestKills = stats.killsByWeapon[id];
      bestId = id;
    }
  }
  return bestId;
}

export function reportRows() {
  return [
    { labelKey: 'statShots', value: totalShots() },
    { labelKey: 'statHits', value: totalHits() },
    { labelKey: 'statAccuracy', value: `${accuracyPercent()}%` },
    { labelKey: 'statDamageTaken', value: stats.damageTaken },
    { labelKey: 'statDistance', value: `${Math.round(stats.distanceMoved)} м` },
    { labelKey: 'statTime', value: formatTime(stats.timePlayed) },
  ];
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
