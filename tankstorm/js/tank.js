import * as THREE from 'three';
import { Config } from './config.js';
import { makeTrackTexture, makeCamoTexture, makeMetalTexture, makeHullPlateTexture } from './textures.js';

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function normalizeAngle(a) {
  a = a % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function turnToward(current, target, maxStep) {
  const diff = normalizeAngle(target - current);
  return normalizeAngle(current + clamp(diff, -maxStep, maxStep));
}

export function createTank(opts = {}) {
  const group = new THREE.Group();

  const hullTexture = makeCamoTexture(
    opts.base || '#5a6b45',
    opts.blotchA || '#42502f',
    opts.blotchB || '#6e7a4e',
  );
  const plateTexture = makeHullPlateTexture(opts.turret || '#616f49', '#3d4434');
  const trackTexture = makeTrackTexture();

  const hullMat = new THREE.MeshStandardMaterial({ map: hullTexture, roughness: 0.8, metalness: 0.25 });
  const turretMat = new THREE.MeshStandardMaterial({ map: plateTexture, roughness: 0.6, metalness: 0.45 });
  const trackMat = new THREE.MeshStandardMaterial({ map: trackTexture, roughness: 0.95, metalness: 0.2 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x23261e, roughness: 0.9 });

  const barrelLength = opts.barrelLength || 3.1;
  const barrelRadius = opts.barrelRadius || 0.12;

  const trackGeometry = new THREE.BoxGeometry(0.95, 0.75, 4.6);
  const trackL = new THREE.Mesh(trackGeometry, trackMat);
  trackL.position.set(-1.18, 0.38, 0);
  group.add(trackL);
  const trackR = new THREE.Mesh(trackGeometry, trackMat);
  trackR.position.set(1.18, 0.38, 0);
  group.add(trackR);

  const fender = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.14, 4.8), darkMat);
  fender.position.y = 0.82;
  group.add(fender);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.75, 4.4), hullMat);
  hull.position.y = 1.25;
  group.add(hull);

  const glacis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.7, 1.1), hullMat);
  glacis.position.set(0, 1.2, 2.25);
  glacis.rotation.x = 0.6;
  group.add(glacis);

  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.7, 0.6), hullMat);
  rearPlate.position.set(0, 1.2, -2.2);
  rearPlate.rotation.x = -0.35;
  group.add(rearPlate);

  const turret = new THREE.Group();
  turret.position.set(0, 1.62, -0.15);
  group.add(turret);

  const turretBody = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.6, 12), turretMat);
  turretBody.position.y = 0.3;
  turret.add(turretBody);

  const turretTop = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.05, 0.25, 12), turretMat);
  turretTop.position.y = 0.72;
  turret.add(turretTop);

  const mantlet = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.5), turretMat);
  mantlet.position.set(0, 0.42, 1.05);
  turret.add(mantlet);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(barrelRadius, barrelRadius * 1.25, barrelLength, 10), darkMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.42, 1.2 + barrelLength / 2);
  turret.add(barrel);

  const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(barrelRadius * 1.45, barrelRadius * 1.45, 0.35, 10), darkMat);
  muzzleBrake.rotation.x = Math.PI / 2;
  muzzleBrake.position.set(0, 0.42, 1.2 + barrelLength + 0.12);
  turret.add(muzzleBrake);

  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 10), darkMat);
  hatch.position.set(-0.35, 0.9, -0.3);
  turret.add(hatch);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 4), darkMat);
  antenna.position.set(0.75, 1.4, -0.7);
  antenna.rotation.z = 0.12;
  turret.add(antenna);

  const exhaustL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.8), darkMat);
  exhaustL.position.set(-0.85, 1.15, -2.35);
  group.add(exhaustL);
  const exhaustR = exhaustL.clone();
  exhaustR.position.x = 0.85;
  group.add(exhaustR);

  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff2c0 });
  const headlightL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), headlightMat);
  headlightL.position.set(-0.9, 1.25, 2.6);
  group.add(headlightL);
  const headlightR = headlightL.clone();
  headlightR.position.x = 0.9;
  group.add(headlightR);

  if (opts.boss) {
    const mgPod = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.7), darkMat);
    mgPod.position.set(-0.6, 1.0, 0.5);
    turret.add(mgPod);
    const mgBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), darkMat);
    mgBarrel.rotation.x = Math.PI / 2;
    mgBarrel.position.set(-0.6, 1.06, 1.1);
    turret.add(mgBarrel);
    const commandAntenna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.0, 4), darkMat);
    commandAntenna.position.set(-0.75, 1.7, -0.7);
    commandAntenna.rotation.z = -0.15;
    turret.add(commandAntenna);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.5, 0.8), new THREE.MeshBasicMaterial({ color: 0xaa2222 }));
    flag.position.set(-0.75, 2.6, -0.3);
    turret.add(flag);
  }

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.42, 1.2 + barrelLength + 0.35);
  turret.add(muzzlePoint);

  group.userData.turret = turret;
  group.userData.muzzle = muzzlePoint;

  if (opts.scale && opts.scale !== 1) {
    group.scale.setScalar(opts.scale);
  }

  return group;
}

export class TankCore {
  constructor(mesh, opts = {}) {
    this.mesh = mesh;
    this.typeId = opts.typeId || 'medium';
    this.pos = new THREE.Vector3(opts.x || 0, 0, opts.z || 0);
    this.heading = opts.heading || 0;
    this.aimHeading = this.heading;
    this.speed = 0;
    this.maxSpeed = opts.maxSpeed || 10;
    this.turnRate = opts.turnRate || 2.0;
    this.turretRate = opts.turretRate || 3.0;
    this.radius = opts.radius || 1.9;
    this.obstacles = opts.obstacles || [];
    this.velocity = new THREE.Vector3();
    this.scale = opts.scale || 1;
  }

  forwardVec(target) {
    return target.set(Math.sin(this.heading), 0, Math.cos(this.heading));
  }

  aimVec(target) {
    return target.set(Math.sin(this.aimHeading), 0, Math.cos(this.aimHeading));
  }

  turnHullToward(target, dt, rateScale = 1) {
    this.heading = turnToward(this.heading, target, this.turnRate * rateScale * dt);
  }

  aimTurretToward(target, dt, rateScale = 1) {
    this.aimHeading = turnToward(this.aimHeading, target, this.turretRate * rateScale * dt);
  }

  aimErrorTo(target) {
    return Math.abs(normalizeAngle(target - this.aimHeading));
  }

  applyMotion(dt) {
    this.pos.x += Math.sin(this.heading) * this.speed * dt;
    this.pos.z += Math.cos(this.heading) * this.speed * dt;
    this.velocity.set(Math.sin(this.heading) * this.speed, 0, Math.cos(this.heading) * this.speed);

    const lim = Config.arenaHalf - 2.4;
    this.pos.x = clamp(this.pos.x, -lim, lim);
    this.pos.z = clamp(this.pos.z, -lim, lim);

    for (const o of this.obstacles) {
      const dx = this.pos.x - o.x;
      const dz = this.pos.z - o.z;
      const minD = o.r + this.radius;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD * minD && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        const push = minD - d;
        this.pos.x += (dx / d) * push;
        this.pos.z += (dz / d) * push;
      }
    }

    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.heading;
    this.mesh.userData.turret.rotation.y = normalizeAngle(this.aimHeading - this.heading);
  }

  muzzleWorld(target) {
    this.mesh.userData.muzzle.getWorldPosition(target);
    return target;
  }
}
