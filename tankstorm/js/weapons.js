import { Weapons, WEAPON_ORDER } from './config.js';

export const WeaponState = {
  current: 'cannon',
  heat: 0,
  overheated: false,
  rocketAmmo: Weapons.rockets.ammoMax,
  rocketRegenTimer: 0,
  cooldown: 0,
  overclockTimer: 0,
};

export function resetWeapons() {
  WeaponState.current = 'cannon';
  WeaponState.heat = 0;
  WeaponState.overheated = false;
  WeaponState.rocketAmmo = Weapons.rockets.ammoMax;
  WeaponState.rocketRegenTimer = 0;
  WeaponState.cooldown = 0;
  WeaponState.overclockTimer = 0;
}

export function switchWeapon(id) {
  if (!Weapons[id]) return false;
  if (id === WeaponState.current) return false;
  WeaponState.current = id;
  WeaponState.cooldown = Math.max(WeaponState.cooldown, 0.25);
  return true;
}

export function cycleWeapon(dir = 1) {
  const idx = WEAPON_ORDER.indexOf(WeaponState.current);
  const next = WEAPON_ORDER[(idx + dir + WEAPON_ORDER.length) % WEAPON_ORDER.length];
  return switchWeapon(next);
}

export function currentWeapon() {
  return Weapons[WeaponState.current];
}

export function updateWeapons(dt, firingHeld) {
  const w = currentWeapon();

  if (WeaponState.overclockTimer > 0) {
    WeaponState.overclockTimer -= dt;
  }
  const overclock = WeaponState.overclockTimer > 0 ? 1.5 : 1;

  WeaponState.cooldown -= dt * overclock;

  if (w.id === 'machinegun') {
    WeaponState.heat = Math.max(0, WeaponState.heat - Weapons.machinegun.coolRate * dt);
    if (WeaponState.overheated && WeaponState.heat < 0.35) {
      WeaponState.overheated = false;
    }
  }

  if (w.id === 'rockets' && WeaponState.rocketAmmo < Weapons.rockets.ammoMax) {
    WeaponState.rocketRegenTimer -= dt;
    if (WeaponState.rocketRegenTimer <= 0) {
      WeaponState.rocketRegenTimer = Weapons.rockets.ammoRegen;
      WeaponState.rocketAmmo += 1;
    }
  }

  let canFire = false;
  if (WeaponState.cooldown <= 0 && firingHeld) {
    if (w.id === 'machinegun') {
      if (!WeaponState.overheated) {
        canFire = true;
        WeaponState.heat += Weapons.machinegun.overheatPerShot;
        if (WeaponState.heat >= Weapons.machinegun.maxHeat) {
          WeaponState.overheated = true;
        }
      }
    } else if (w.id === 'rockets') {
      if (WeaponState.rocketAmmo > 0) {
        canFire = true;
        WeaponState.rocketAmmo -= 1;
        if (WeaponState.rocketRegenTimer <= 0) {
          WeaponState.rocketRegenTimer = Weapons.rockets.ammoRegen;
        }
      }
    } else {
      canFire = true;
    }
  }

  if (canFire) {
    WeaponState.cooldown = w.cooldown;
  }

  return {
    canFire,
    weapon: w,
    overclock,
  };
}

export function grantOverclock(duration) {
  WeaponState.overclockTimer = Math.max(WeaponState.overclockTimer, duration);
}

export function addRockets(amount) {
  WeaponState.rocketAmmo = Math.min(Weapons.rockets.ammoMax, WeaponState.rocketAmmo + amount);
}
