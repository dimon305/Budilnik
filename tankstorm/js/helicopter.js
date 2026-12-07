import * as THREE from 'three';
import { Config } from './config.js';

const HELI_SPEED = 26;
const FLY_HEIGHT = 16;

export class SupplyHelicopter {
  constructor(scene) {
    this.scene = scene;
    this.group = null;
    this.rotor = null;
    this.tailRotor = null;
    this.active = false;
    this.direction = new THREE.Vector3();
    this.timer = 24 + Math.random() * 14;
    this.dropTimer = 0;
    this.dropPosition = null;
    this.onDrop = null;
    this.build();
  }

  build() {
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x4a5240,
      roughness: 0.7,
      metalness: 0.35,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x2a2e26,
      roughness: 0.6,
      metalness: 0.5,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x8fb4c8,
      roughness: 0.15,
      metalness: 0.7,
      transparent: true,
      opacity: 0.75,
    });

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.0, 2.6, 6, 10), bodyMat);
    body.rotation.z = Math.PI / 2;
    body.position.y = 0;
    group.add(body);

    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), glassMat);
    cockpit.scale.set(1.1, 0.8, 0.9);
    cockpit.position.set(1.7, 0.15, 0);
    group.add(cockpit);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 0.42), bodyMat);
    tail.position.set(-2.8, 0.28, 0);
    group.add(tail);

    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.1, 0.16), bodyMat);
    tailFin.position.set(-4.2, 0.75, 0);
    group.add(tailFin);

    const skids = new THREE.Group();
    for (const sz of [-0.85, 0.85]) {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 6), darkMat);
      skid.rotation.z = Math.PI / 2;
      skid.position.set(0, -1.25, sz);
      skids.add(skid);
    }
    for (const sx of [-1.1, 1.1]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 2.0), darkMat);
      strut.position.set(sx, -0.95, 0);
      skids.add(strut);
    }
    group.add(skids);

    this.rotor = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.05, 0.34), darkMat);
      blade.rotation.y = (i * Math.PI) / 4;
      this.rotor.add(blade);
    }
    this.rotor.position.y = 1.05;
    group.add(this.rotor);

    this.tailRotor = new THREE.Group();
    for (let i = 0; i < 2; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.4, 0.16), darkMat);
      blade.rotation.z = (i * Math.PI) / 2;
      this.tailRotor.add(blade);
    }
    this.tailRotor.position.set(-4.2, 0.75, 0.22);
    group.add(this.tailRotor);

    this.crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.9, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x8a7a4a, roughness: 0.8 }),
    );
    this.crate.visible = false;
    this.crate.position.y = -1.9;
    group.add(this.crate);

    group.visible = false;
    this.group = group;
    scene.add(group);
  }

  trigger(onDrop) {
    if (this.active) return;
    this.active = true;
    this.onDrop = onDrop || null;
    this.crate.visible = true;
    this.dropTimer = 0;

    const half = Config.arenaHalf;
    const fromWest = Math.random() < 0.5;
    const z = (Math.random() * 2 - 1) * (half - 10);
    if (fromWest) {
      this.group.position.set(-half - 24, FLY_HEIGHT, z);
      this.direction.set(1, 0, 0);
    } else {
      this.group.position.set(half + 24, FLY_HEIGHT, z);
      this.direction.set(-1, 0, 0);
    }
    this.group.rotation.y = this.direction.x > 0 ? Math.PI / 2 : -Math.PI / 2;
    this.group.visible = true;

    this.dropPosition = new THREE.Vector3(
      (Math.random() * 2 - 1) * (half - 12),
      0,
      (Math.random() * 2 - 1) * (half - 12),
    );
  }

  update(dt, effects) {
    if (!this.active) {
      this.timer -= dt;
      return;
    }

    this.rotor.rotation.y += dt * 28;
    this.tailRotor.rotation.x += dt * 34;

    this.group.position.addScaledVector(this.direction, HELI_SPEED * dt);
    this.group.position.y = FLY_HEIGHT + Math.sin(this.group.position.x * 0.08) * 0.6;

    const dropReached =
      this.dropPosition &&
      Math.abs(this.group.position.x - this.dropPosition.x) < 2.5 &&
      Math.abs(this.group.position.z - this.dropPosition.z) < 8;

    if (this.crate.visible && dropReached) {
      this.crate.visible = false;
      this.dropTimer = 0.7;
    }

    if (this.dropTimer > 0) {
      this.dropTimer -= dt;
      if (this.dropTimer <= 0 && this.onDrop) {
        this.onDrop(this.dropPosition);
        this.dropPosition = null;
      }
    }

    if (Math.abs(this.group.position.x) > Config.arenaHalf + 28) {
      this.active = false;
      this.group.visible = false;
      this.timer = 34 + Math.random() * 20;
    }

    if (effects && Math.random() < dt * 10) {
      effects.particles.dust(this.group.position, 1, 0x9a8a6a, 2);
    }
  }

  ready() {
    return !this.active && this.timer <= 0;
  }

  forceReady() {
    this.timer = 0;
  }
}
