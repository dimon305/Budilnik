import * as THREE from 'three';

const MAX_MARKS = 90;
const MARK_LIFE = 7.0;

export class TrackMarks {
  constructor(scene) {
    this.scene = scene;
    this.cursor = 0;
    this.marks = [];

    const geometry = new THREE.PlaneGeometry(0.55, 1.4);
    this.material = new THREE.MeshBasicMaterial({
      color: 0x4a3d2a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    for (let i = 0; i < MAX_MARKS; i++) {
      const left = new THREE.Mesh(geometry, this.material.clone());
      const right = new THREE.Mesh(geometry, this.material.clone());
      left.rotation.x = -Math.PI / 2;
      right.rotation.x = -Math.PI / 2;
      left.visible = false;
      right.visible = false;
      scene.add(left);
      scene.add(right);
      this.marks.push({ left, right, life: 0 });
    }
  }

  stamp(x, z, heading, width = 1.55) {
    const mark = this.marks[this.cursor];
    this.cursor = (this.cursor + 1) % this.marks.length;
    mark.life = MARK_LIFE;

    const sin = Math.sin(heading);
    const cos = Math.cos(heading);
    const ox = cos * width;
    const oz = -sin * width;

    mark.left.position.set(x - ox, 0.02, z - oz);
    mark.left.rotation.z = -heading;
    mark.left.visible = true;
    mark.left.material.opacity = 0.32;

    mark.right.position.set(x + ox, 0.02, z + oz);
    mark.right.rotation.z = -heading;
    mark.right.visible = true;
    mark.right.material.opacity = 0.32;
  }

  update(dt) {
    for (const mark of this.marks) {
      if (mark.life <= 0) continue;
      mark.life -= dt;
      if (mark.life <= 0) {
        mark.left.visible = false;
        mark.right.visible = false;
        continue;
      }
      const fade = Math.min(mark.life / MARK_LIFE, 1);
      mark.left.material.opacity = 0.32 * fade;
      mark.right.material.opacity = 0.32 * fade;
    }
  }

  clear() {
    for (const mark of this.marks) {
      mark.life = 0;
      mark.left.visible = false;
      mark.right.visible = false;
    }
    this.cursor = 0;
  }
}
