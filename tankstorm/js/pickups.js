import * as THREE from 'three';

const boxGeometry = new THREE.BoxGeometry(1.2, 1.2, 1.2);
const crossGeometry = new THREE.BoxGeometry(1.3, 0.28, 0.42);

export class PickupManager {
  constructor(scene) {
    this.scene = scene;
    this.list = [];

    this.boxMaterial = new THREE.MeshStandardMaterial({
      color: 0x3f7a3a,
      roughness: 0.6,
      metalness: 0.2,
      emissive: 0x1c3a18,
      emissiveIntensity: 0.5,
    });
    this.crossMaterial = new THREE.MeshBasicMaterial({ color: 0xc8ffc0 });
  }

  spawnRepair(position) {
    const group = new THREE.Group();

    const box = new THREE.Mesh(boxGeometry, this.boxMaterial);
    group.add(box);

    const crossH = new THREE.Mesh(crossGeometry, this.crossMaterial);
    crossH.position.set(0, 0, 0.62);
    group.add(crossH);
    const crossV = new THREE.Mesh(crossGeometry, this.crossMaterial);
    crossV.rotation.z = Math.PI / 2;
    crossV.position.set(0, 0, 0.62);
    group.add(crossV);

    group.position.set(position.x, 0.8, position.z);
    this.scene.add(group);
    this.list.push({ group, baseY: 0.8, life: 22 });
  }

  update(dt, player, onPickup) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life -= dt;
      p.group.rotation.y += dt * 1.6;
      p.group.position.y = p.baseY + Math.sin(p.life * 3) * 0.18;

      const dx = p.group.position.x - player.pos.x;
      const dz = p.group.position.z - player.pos.z;
      const taken = dx * dx + dz * dz < 7.3;
      const expired = p.life <= 0;

      if (taken || expired) {
        if (taken) onPickup(p.group.position);
        this.scene.remove(p.group);
        this.list.splice(i, 1);
      } else if (p.life < 4) {
        p.group.visible = Math.sin(p.life * 10) > -0.3;
      }
    }
  }

  clear() {
    for (const p of this.list) this.scene.remove(p.group);
    this.list = [];
  }
}
