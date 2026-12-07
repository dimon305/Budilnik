import * as THREE from 'three';
import { Config } from './game.js';

const shellGeometry = new THREE.SphereGeometry(0.14, 8, 6);
const playerShellMaterial = new THREE.MeshBasicMaterial({ color: 0xffe9a0 });
const enemyShellMaterial = new THREE.MeshBasicMaterial({ color: 0xff8860 });

export class ProjectileManager {
  constructor(scene) {
    this.scene = scene;
    this.shells = [];
    this.tmp = new THREE.Vector3();
  }

  spawn(owner, tank, speed, damage = 1) {
    const mesh = new THREE.Mesh(
      shellGeometry,
      owner === 'player' ? playerShellMaterial : enemyShellMaterial,
    );
    tank.muzzleWorld(this.tmp);
    mesh.position.copy(this.tmp);
    this.scene.add(mesh);
    this.shells.push({
      mesh,
      owner,
      dirX: Math.sin(tank.aimHeading),
      dirZ: Math.cos(tank.aimHeading),
      speed,
      life: Config.shellLife,
      damage,
    });
  }

  update(dt, player, enemies, callbacks) {
    const half = Config.arenaHalf;

    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.mesh.position.x += s.dirX * s.speed * dt;
      s.mesh.position.z += s.dirZ * s.speed * dt;
      s.life -= dt;

      let consumed = false;
      const p = s.mesh.position;

      if (Math.abs(p.x) > half - 1 || Math.abs(p.z) > half - 1) {
        callbacks.onWallHit(p);
        consumed = true;
      }

      if (!consumed) {
        for (const o of callbacks.obstacles) {
          const dx = p.x - o.x;
          const dz = p.z - o.z;
          if (dx * dx + dz * dz < o.r * o.r * 0.8) {
            callbacks.onWallHit(p);
            consumed = true;
            break;
          }
        }
      }

      if (!consumed && s.owner === 'player') {
        for (const e of enemies.list) {
          const dx = p.x - e.pos.x;
          const dz = p.z - e.pos.z;
          if (dx * dx + dz * dz < (e.radius + 0.4) * (e.radius + 0.4)) {
            const killed = e.takeHit(s.damage);
            callbacks.onTankHit(p, 'enemy', killed);
            consumed = true;
            break;
          }
        }
      } else if (!consumed && s.owner === 'enemy') {
        const dx = p.x - player.pos.x;
        const dz = p.z - player.pos.z;
        if (dx * dx + dz * dz < (player.radius + 0.4) * (player.radius + 0.4)) {
          const hurt = player.handleHit();
          if (hurt) {
            callbacks.onTankHit(p, 'player', player.health <= 0);
          } else {
            callbacks.onWallHit(p);
          }
          consumed = true;
        }
      }

      if (consumed || s.life <= 0) {
        this.scene.remove(s.mesh);
        this.shells.splice(i, 1);
      }
    }
  }

  clear() {
    for (const s of this.shells) this.scene.remove(s.mesh);
    this.shells = [];
  }
}
