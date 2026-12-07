import * as THREE from 'three';
import { Config, state } from './game.js';
import { input, keyboardAxes, driftTowardCenter } from './input.js';

export function createShip() {
  const ship = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({ color: 0x9fb6d9, metalness: 0.75, roughness: 0.32 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2a3550, metalness: 0.6, roughness: 0.45 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x66e0ff });
  const engineMat = new THREE.MeshBasicMaterial({ color: 0xffa640, transparent: true, opacity: 0.9 });

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.6, 8), hullMat);
  body.rotation.x = -Math.PI / 2;
  ship.add(body);

  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), glowMat);
  cockpit.position.set(0, 0.22, -0.25);
  cockpit.scale.set(1, 0.7, 1.5);
  ship.add(cockpit);

  const wingShape = new THREE.BoxGeometry(2.6, 0.1, 0.9);
  const wing = new THREE.Mesh(wingShape, darkMat);
  wing.position.set(0, -0.05, 0.55);
  ship.add(wing);

  const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.8), hullMat);
  tipL.position.set(-1.3, 0.2, 0.55);
  ship.add(tipL);
  const tipR = tipL.clone();
  tipR.position.x = 1.3;
  ship.add(tipR);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.7), hullMat);
  fin.position.set(0, 0.4, 1.0);
  ship.add(fin);

  const gunL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 6), darkMat);
  gunL.rotation.x = Math.PI / 2;
  gunL.position.set(-0.55, 0, -0.4);
  ship.add(gunL);
  const gunR = gunL.clone();
  gunR.position.x = 0.55;
  ship.add(gunR);

  const exhaustGeo = new THREE.ConeGeometry(0.22, 1.2, 8);
  const exhaustL = new THREE.Mesh(exhaustGeo, engineMat);
  exhaustL.rotation.x = -Math.PI / 2;
  exhaustL.position.set(-0.55, 0, 1.5);
  ship.add(exhaustL);
  const exhaustR = exhaustL.clone();
  exhaustR.position.x = 0.55;
  ship.add(exhaustR);

  const navL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4466 }));
  navL.position.set(-1.3, 0.5, 0.55);
  ship.add(navL);
  const navR = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0x44ff88 }));
  navR.position.set(1.3, 0.5, 0.55);
  ship.add(navR);

  const light = new THREE.PointLight(0x66ccff, 2.2, 14);
  light.position.set(0, 1.4, -1);
  ship.add(light);

  ship.userData.exhausts = [exhaustL, exhaustR];
  ship.userData.navL = navL;
  ship.userData.navR = navR;

  return ship;
}

export function updateShip(ship, dt) {
  const kb = keyboardAxes();
  if (kb.x !== 0 || kb.y !== 0) {
    input.targetX = Math.max(-1, Math.min(1, input.targetX + kb.x * dt * 2.2));
    input.targetY = Math.max(-1, Math.min(1, input.targetY + kb.y * dt * 2.2));
  } else if (!input.firing) {
    driftTowardCenter(dt);
  }

  const targetPosX = input.targetX * Config.fieldHalfWidth;
  const targetPosY = input.targetY * Config.fieldHalfHeight;

  ship.position.x += (targetPosX - ship.position.x) * Math.min(1, dt * 7);
  ship.position.y += (targetPosY - ship.position.y) * Math.min(1, dt * 7);
  ship.position.z = Config.shipZ;

  ship.rotation.z = -(targetPosX - ship.position.x) * 0.28 - input.targetX * 0.35;
  ship.rotation.y = -input.targetX * 0.22;
  ship.rotation.x = input.targetY * 0.14;

  state.boost = input.boost;
  const flick = 0.75 + Math.random() * 0.5 + (state.boost ? 0.6 : 0);
  for (const ex of ship.userData.exhausts) {
    ex.scale.set(1, flick, 1);
    const m = ex.material;
    m.color.setHSL(state.boost ? 0.02 : 0.07, 1, 0.55 + flick * 0.12);
  }

  const blink = Math.sin(state.time * 6) > 0;
  ship.userData.navL.visible = state.invuln > 0 ? blink : true;
  ship.userData.navR.visible = !blink || state.invuln <= 0;

  if (state.invuln > 0) {
    ship.visible = Math.sin(state.time * 24) > -0.3;
  } else {
    ship.visible = true;
  }
}

export function shipMuzzlePositions(ship) {
  const left = new THREE.Vector3(-0.55, 0, -1.1).applyEuler(ship.rotation).add(ship.position);
  const right = new THREE.Vector3(0.55, 0, -1.1).applyEuler(ship.rotation).add(ship.position);
  return [left, right];
}
