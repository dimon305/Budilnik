import * as THREE from 'three';
import { Config } from './config.js';
import { damageObstacle } from './world.js';

const SHELL_GEOMETRIES = {
  small: new THREE.SphereGeometry(0.11, 8, 6),
  normal: new THREE.SphereGeometry(0.16, 8, 6),
  big: new THREE.SphereGeometry(0.24, 10, 8),
  rocket: new THREE.ConeGeometry(0.14, 0.62, 8),
};

function makeShellMaterial(color) {
  return new THREE.MeshBasicMaterial({ color });
}

function makeRocketMaterial() {
  return new THREE.MeshStandardMaterial({
    color: 0x9fae86,
    roughness: 0.5,
    metalness: 0.4,
    emissive: 0x2a4a20,
    emissiveIntensity: 0.6,
  });
}

const MATERIALS = {
  playerCannon: makeShellMaterial(0xffe9a0),
  playerMG: makeShellMaterial(0xffd070),
  playerRocket: makeRocketMaterial(),
  enemy: makeShellMaterial(0xff8860),
  enemyHeavy: makeShellMaterial(0xff7048),
  enemyArc: makeShellMaterial(0xffb060),
  enemyMG: makeShellMaterial(0xffcc88),
};

function geometryFor(weaponId, shellScale) {
  if (weaponId === 'rockets') return SHELL_GEOMETRIES.rocket;
  if (weaponId === 'machinegun') return SHELL_GEOMETRIES.small;
  return shellScale > 1.1 ? SHELL_GEOMETRIES.big : SHELL_GEOMETRIES.normal;
}

export class ProjectileManager {
  constructor(scene, particles, effects) {
    this.scene = scene;
    this.particles = particles;
    this.effects = effects;
    this.shells = [];
    this.tmp = new THREE.Vector3();
    this.tmp2 = new THREE.Vector3();
    this.shakeRequest = 0;
  }

  spawnPlayer(tank, weapon, overclock = 1) {
    const muzzle = tank.muzzleWorld(this.tmp);
    const geometry = geometryFor(weapon.id, weapon.shellScale);
    const material = weapon.id === 'rockets' ? MATERIALS.playerRocket
      : weapon.id === 'machinegun' ? MATERIALS.playerMG : MATERIALS.playerCannon;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(muzzle);
    if (weapon.id === 'rockets') {
      mesh.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        this.tmp2.set(Math.sin(tank.aimHeading), 0, Math.cos(tank.aimHeading)),
      );
    }
    this.scene.add(mesh);

    const spread = weapon.spread * (Math.random() - 0.5) * 2;
    const angle = tank.aimHeading + spread;
    this.shells.push({
      mesh,
      owner: 'player',
      weaponId: weapon.id,
      dirX: Math.sin(angle),
      dirZ: Math.cos(angle),
      speed: weapon.shellSpeed * (1 + (overclock - 1) * 0.15),
      damage: weapon.damage,
      splash: weapon.splash || 0,
      homing: weapon.homing || 0,
      arc: false,
      arcT: 0,
      arcDur: 0,
      arcStart: null,
      arcTarget: null,
      arcHeight: 0,
      life: weapon.id === 'rockets' ? 3.2 : 2.4,
      trail: weapon.id === 'rockets' ? 0 : 0.02,
      target: null,
    });
  }

  spawnEnemy(enemy, type, isMG = false) {
    const muzzle = enemy.muzzleWorld(this.tmp);
    const geometry = isMG ? SHELL_GEOMETRIES.small
      : type.arc ? SHELL_GEOMETRIES.big
        : type.id === 'heavy' ? SHELL_GEOMETRIES.big : SHELL_GEOMETRIES.normal;
    const material = isMG ? MATERIALS.enemyMG
      : type.arc ? MATERIALS.enemyArc
        : type.id === 'heavy' ? MATERIALS.enemyHeavy : MATERIALS.enemy;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(muzzle);
    this.scene.add(mesh);

    if (isMG) {
      const spread = (Math.random() - 0.5) * 0.09;
      const angle = enemy.aimHeading + spread;
      this.shells.push({
        mesh,
        owner: 'enemy',
        weaponId: 'mg',
        dirX: Math.sin(angle),
        dirZ: Math.cos(angle),
        speed: 46,
        damage: 1,
        splash: 0,
        homing: 0,
        arc: false,
        arcT: 0,
        arcDur: 0,
        arcStart: null,
        arcTarget: null,
        arcHeight: 0,
        life: 1.6,
        trail: 0,
        target: null,
      });
      return;
    }

    const aimX = enemy.aimVec(this.tmp2).x;
    const aimZ = enemy.aimVec(this.tmp2).z;

    if (type.arc) {
      const targetX = enemy.pos.x + aimX * type.range * 0.9;
      const targetZ = enemy.pos.z + aimZ * type.range * 0.9;
      const dist = Math.hypot(targetX - muzzle.x, targetZ - muzzle.z);
      this.shells.push({
        mesh,
        owner: 'enemy',
        weaponId: 'arc',
        dirX: 0,
        dirZ: 0,
        speed: 0,
        damage: type.damage,
        splash: type.splash || 0,
        homing: 0,
        arc: true,
        arcT: 0,
        arcDur: Math.max(0.9, dist / type.shellSpeed),
        arcStart: muzzle.clone(),
        arcTarget: new THREE.Vector3(targetX, 0.2, targetZ),
        arcHeight: Math.max(3, dist * 0.22),
        life: 6,
        trail: 0.05,
        target: null,
      });
      return;
    }

    this.shells.push({
      mesh,
      owner: 'enemy',
      weaponId: type.id,
      dirX: aimX,
      dirZ: aimZ,
      speed: type.shellSpeed,
      damage: type.damage,
      splash: 0,
      homing: 0,
      arc: false,
      arcT: 0,
      arcDur: 0,
      arcStart: null,
      arcTarget: null,
      arcHeight: 0,
      life: 2.6,
      trail: 0,
      target: null,
    });
  }

  applySplash(center, radius, damage, player, enemies, callbacks) {
    for (const e of enemies.list) {
      const d = Math.hypot(e.pos.x - center.x, e.pos.z - center.z);
      if (d < radius + e.radius) {
        const falloff = 1 - Math.min(1, d / (radius + e.radius)) * 0.55;
        const dealt = damage * falloff;
        const killed = e.takeHit(dealt);
        callbacks.onTankHit(e.pos, 'enemy', killed, true, null, dealt);
      }
    }
    const dp = Math.hypot(player.pos.x - center.x, player.pos.z - center.z);
    if (dp < radius + player.radius) {
      const hurt = player.handleHit();
      if (hurt) {
        callbacks.onTankHit(player.pos, 'player', player.health <= 0, true);
      }
    }
    for (const o of [...callbacks.obstacles]) {
      const d = Math.hypot(o.x - center.x, o.z - center.z);
      if (d < radius + o.r && o.hp !== Infinity) {
        this.destroyObstacle(o, callbacks);
      }
    }
  }

  destroyObstacle(o, callbacks) {
    const idx = callbacks.obstacles.indexOf(o);
    if (idx === -1) return;
    callbacks.obstacles.splice(idx, 1);
    this.scene.remove(o.mesh);
    const pos = this.tmp.set(o.x, 0.8, o.z);
    if (o.kind === 'barrel') {
      callbacks.onBarrelDestroyed(pos);
    } else {
      this.particles.debris(pos, o.kind === 'sandbag' ? 0xa89468 : 0x7a5f3e, 12, 8);
      this.particles.dust(pos, 6, 0xb5a077, 3);
    }
    callbacks.onObstacleDestroyed(o, pos);
  }

  update(dt, player, enemies, callbacks) {
    const half = Config.arenaHalf;
    this.shakeRequest = 0;

    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      const p = s.mesh.position;
      let consumed = false;

      if (s.arc) {
        s.arcT += dt;
        const t = Math.min(1, s.arcT / s.arcDur);
        p.x = s.arcStart.x + (s.arcTarget.x - s.arcStart.x) * t;
        p.z = s.arcStart.z + (s.arcTarget.z - s.arcStart.z) * t;
        p.y = 0.2 + 4 * s.arcHeight * t * (1 - t);
        s.mesh.rotation.x -= dt * 4;
        if (t >= 1) {
          this.effects.explosionMedium(p);
          callbacks.onShellExplode(p, s.weaponId, false);
          this.applySplash(s.arcTarget, s.splash, s.damage, player, enemies, callbacks);
          consumed = true;
        }
      } else {
        if (s.homing > 0) {
          if (!s.target || s.target.health <= 0 || enemies.list.indexOf(s.target) === -1) {
            s.target = this.findNearestEnemy(p, enemies);
          }
          if (s.target) {
            const wantAngle = Math.atan2(
              s.target.pos.x - p.x,
              s.target.pos.z - p.z,
            );
            const currentAngle = Math.atan2(s.dirX, s.dirZ);
            let diff = wantAngle - currentAngle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const turn = Math.max(-s.homing * dt, Math.min(s.homing * dt, diff));
            const newAngle = currentAngle + turn;
            s.dirX = Math.sin(newAngle);
            s.dirZ = Math.cos(newAngle);
            s.mesh.quaternion.setFromUnitVectors(
              new THREE.Vector3(0, 1, 0),
              this.tmp2.set(s.dirX, 0, s.dirZ),
            );
          }
        }

        p.x += s.dirX * s.speed * dt;
        p.z += s.dirZ * s.speed * dt;

        if (s.trail > 0) {
          s.trail -= dt;
          if (s.trail <= 0) {
            s.trail = s.weaponId === 'rockets' ? 0.03 : 0.06;
            this.particles.smokeColumn(this.tmp.set(p.x, p.y, p.z), 1, 0.22);
          }
        }

        s.life -= dt;

        if (Math.abs(p.x) > half - 1 || Math.abs(p.z) > half - 1) {
          callbacks.onWallHit(p, s);
          consumed = true;
        }

        if (!consumed) {
          for (const o of callbacks.obstacles) {
            const dx = p.x - o.x;
            const dz = p.z - o.z;
            const hitR = o.kind === 'sandbag' && o.r > 2 ? o.r * 0.55 : o.r;
            if (dx * dx + dz * dz < hitR * hitR * 0.85) {
              const destroyed = damageObstacle(o, s.damage);
              if (destroyed) {
                this.destroyObstacle(o, callbacks);
              } else {
                callbacks.onObstacleHit(o, p, s);
              }
              if (s.splash > 0) {
                this.applySplash(p, s.splash, s.damage, player, enemies, callbacks);
              }
              consumed = true;
              break;
            }
          }
        }

        if (!consumed && s.owner === 'player') {
          for (const e of enemies.list) {
            const dx = p.x - e.pos.x;
            const dz = p.z - e.pos.z;
            const hitR = e.radius + (s.weaponId === 'rockets' ? 0.6 : 0.35);
            if (dx * dx + dz * dz < hitR * hitR) {
              if (s.splash > 0) {
                this.effects.explosionMedium(p);
                callbacks.onShellExplode(p, s.weaponId, true);
                this.applySplash(p, s.splash, s.damage, player, enemies, callbacks);
              } else {
                const killed = e.takeHit(s.damage);
                callbacks.onTankHit(p, 'enemy', killed, false, s.weaponId, s.damage);
              }
              consumed = true;
              break;
            }
          }
        } else if (!consumed && s.owner === 'enemy') {
          const dx = p.x - player.pos.x;
          const dz = p.z - player.pos.z;
          const hitR = player.radius + 0.35;
          if (dx * dx + dz * dz < hitR * hitR) {
            if (s.splash > 0) {
              this.effects.explosionMedium(p);
              callbacks.onShellExplode(p, s.weaponId, false);
              this.applySplash(p, s.splash, s.damage, player, enemies, callbacks);
            } else {
              const hurt = player.handleHit();
              if (hurt) {
                callbacks.onTankHit(p, 'player', player.health <= 0, false, s.weaponId, s.damage);
              } else {
                callbacks.onWallHit(p, s);
              }
            }
            consumed = true;
          }
        }
      }

      if (!s.arc) {
        s.life -= 0;
      }

      if (consumed || (s.life <= 0 && !s.arc)) {
        if (!consumed) {
          callbacks.onShellExplode(p, s.weaponId, false);
          if (s.splash > 0) {
            this.applySplash(p, s.splash, s.damage, player, enemies, callbacks);
          }
        }
        this.scene.remove(s.mesh);
        this.shells.splice(i, 1);
      }
    }
  }

  findNearestEnemy(position, enemies) {
    let best = null;
    let bestDist = 34;
    for (const e of enemies.list) {
      const d = Math.hypot(e.pos.x - position.x, e.pos.z - position.z);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  activeCount() {
    return this.shells.length;
  }

  clear() {
    for (const s of this.shells) this.scene.remove(s.mesh);
    this.shells = [];
  }
}
