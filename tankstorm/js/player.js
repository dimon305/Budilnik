import * as THREE from 'three';
import { Config } from './config.js';
import { TankCore, clamp, normalizeAngle } from './tank.js';
import { input, keyboardMove, isKeyDown } from './input.js';
import { getSettings } from './storage.js';
import { WeaponState, currentWeapon, updateWeapons } from './weapons.js';

const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const vHitPoint = new THREE.Vector3();
const vMouseNdc = new THREE.Vector2();
const vMoveDir = new THREE.Vector3();

export class PlayerTank extends TankCore {
  constructor(mesh, obstacles) {
    super(mesh, {
      x: 0,
      z: 10,
      heading: Math.PI,
      maxSpeed: Config.playerMaxSpeed,
      turnRate: Config.playerTurnRate,
      turretRate: Config.turretTurnRate,
      radius: Config.playerRadius,
      obstacles,
      typeId: 'player',
    });
    this.maxHealth = Config.playerMaxHealth;
    this.health = this.maxHealth;
    this.invuln = 0;
    this.damageTakenThisWave = 0;
  }

  reset() {
    this.pos.set(0, 0, 10);
    this.heading = Math.PI;
    this.aimHeading = Math.PI;
    this.speed = 0;
    this.health = this.maxHealth;
    this.invuln = 0;
    this.damageTakenThisWave = 0;
  }

  handleHit() {
    if (this.invuln > 0) return false;
    this.health -= 1;
    this.invuln = 1.1;
    this.damageTakenThisWave += 1;
    return true;
  }

  update(dt, camera, tryFire) {
    const kb = keyboardMove();
    const keyboardUsed = kb.x !== 0 || kb.y !== 0;
    let mx = input.moveX;
    let my = input.moveY;
    if (keyboardUsed) {
      mx = kb.x;
      my = kb.y;
    }

    const mag = Math.min(1, Math.hypot(mx, my));
    if (mag > 0.15) {
      vMoveDir.set(mx, 0, -my);
      const targetHeading = Math.atan2(vMoveDir.x, vMoveDir.z);
      const diff = normalizeAngle(targetHeading - this.heading);
      const reverse = Math.cos(diff) < -0.35;

      this.speed = this.maxSpeed * mag * (reverse ? -0.62 : 1);
      const steerTarget = reverse ? targetHeading + Math.PI : targetHeading;
      this.turnHullToward(steerTarget, dt, 0.9 + 0.4 * (1 - mag));
    } else {
      this.speed = 0;
    }

    let aimTarget = null;
    let wantFire = false;

    if (input.aimActive) {
      aimTarget = Math.atan2(input.aimX, -input.aimY);
      wantFire = Math.hypot(input.aimX, input.aimY) > 0.45;
    } else if (input.mouseAim) {
      vMouseNdc.set(input.mouseAim.x, input.mouseAim.y);
      raycaster.setFromCamera(vMouseNdc, camera);
      if (raycaster.ray.intersectPlane(groundPlane, vHitPoint)) {
        const dx = vHitPoint.x - this.pos.x;
        const dz = vHitPoint.z - this.pos.z;
        if (dx * dx + dz * dz > 2) {
          aimTarget = Math.atan2(dx, dz);
        }
      }
      wantFire = input.firing || isKeyDown('Space');
    } else {
      wantFire = input.firing || isKeyDown('Space');
    }

    if (aimTarget === null) {
      aimTarget = this.aimHeading;
    }

    const settings = getSettings();
    const sensitivity = Math.max(0.5, Math.min(2, settings.aimSensitivity || 1));
    const rateScale = (WeaponState.overclockTimer > 0 ? 1.5 : 1) * sensitivity;
    this.aimTurretToward(aimTarget, dt, rateScale);

    const aligned = this.aimErrorTo(aimTarget) < 0.25 || currentWeapon().id === 'machinegun';
    const result = updateWeapons(dt, wantFire && aligned);
    if (result.canFire) {
      tryFire(result.weapon, result.overclock);
    }

    if (this.invuln > 0) this.invuln -= dt;

    this.applyMotion(dt);

    if (keyboardUsed) {
      input.moveX = 0;
      input.moveY = 0;
    }
  }
}
