import * as THREE from 'three';
import { Config } from './game.js';
import { TankCore, clamp } from './tank.js';
import { input, keyboardMove, isKeyDown } from './input.js';

const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const vCamForward = new THREE.Vector3();
const vCamRight = new THREE.Vector3();
const vAimDir = new THREE.Vector3();
const vHitPoint = new THREE.Vector3();
const vMouseNdc = new THREE.Vector2();

export class PlayerTank extends TankCore {
  constructor(mesh, obstacles) {
    super(mesh, {
      x: 0,
      z: -12,
      heading: 0,
      maxSpeed: Config.playerMaxSpeed,
      turnRate: Config.playerTurnRate,
      turretRate: Config.turretTurnRate,
      radius: 1.9,
      obstacles,
    });
    this.maxHealth = Config.playerMaxHealth;
    this.health = this.maxHealth;
    this.cooldown = 0;
    this.fireRate = Config.playerFireRate;
    this.invuln = 0;
  }

  reset() {
    this.pos.set(0, 0, -12);
    this.heading = 0;
    this.aimHeading = 0;
    this.speed = 0;
    this.health = this.maxHealth;
    this.cooldown = 0;
    this.invuln = 0;
  }

  handleHit() {
    if (this.invuln > 0) return false;
    this.health -= 1;
    this.invuln = 1.2;
    return true;
  }

  update(dt, camera, fireShell) {
    const kb = keyboardMove();
    let keyboardUsed = Math.abs(kb.y) > 0 || Math.abs(kb.x) > 0;
    if (keyboardUsed) {
      input.moveX = kb.x;
      input.moveY = kb.y;
    }

    const throttle = clamp(input.moveY, -0.6, 1);
    this.speed = throttle * this.maxSpeed;
    const turn = clamp(-input.moveX, -1, 1);
    this.heading += turn * this.turnRate * dt * (0.45 + 0.55 * Math.min(1, Math.abs(this.speed) / this.maxSpeed));

    let targetAim = null;

    if (input.aimActive) {
      camera.getWorldDirection(vCamForward);
      vCamForward.y = 0;
      if (vCamForward.lengthSq() < 0.001) vCamForward.set(0, 0, -1);
      vCamForward.normalize();
      vCamRight.set(-vCamForward.z, 0, vCamForward.x);
      vAimDir.set(0, 0, 0);
      vAimDir.addScaledVector(vCamForward, input.aimY);
      vAimDir.addScaledVector(vCamRight, input.aimX);
      if (vAimDir.lengthSq() > 0.001) {
        targetAim = Math.atan2(vAimDir.x, vAimDir.z);
      }
    } else if (input.mouseAim) {
      vMouseNdc.set(input.mouseAim.x, input.mouseAim.y);
      raycaster.setFromCamera(vMouseNdc, camera);
      if (raycaster.ray.intersectPlane(groundPlane, vHitPoint)) {
        const dx = vHitPoint.x - this.pos.x;
        const dz = vHitPoint.z - this.pos.z;
        if (dx * dx + dz * dz > 1) {
          targetAim = Math.atan2(dx, dz);
        }
      }
    }

    if (targetAim === null) targetAim = this.aimHeading;

    this.aimTurretToward(targetAim, dt);

    this.cooldown -= dt;
    const wantFire = input.aimActive || input.firing || isKeyDown('Space');
    if (wantFire && this.cooldown <= 0 && this.aimErrorTo(targetAim) < 0.2) {
      this.cooldown = this.fireRate;
      fireShell(this);
    }

    if (this.invuln > 0) this.invuln -= dt;

    this.applyMotion(dt);

    if (keyboardUsed) {
      input.moveX = 0;
      input.moveY = 0;
    }
  }
}
