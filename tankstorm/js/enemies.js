import * as THREE from 'three';
import { Config, EnemyTypes, state } from './config.js';
import { TankCore, createTank } from './tank.js';
import { registerKill } from './score.js';

export class EnemyTank extends TankCore {
  constructor(mesh, typeDef, obstacles, wave, x, z) {
    super(mesh, {
      x,
      z,
      heading: Math.atan2(-x, -z),
      maxSpeed: typeDef.speed * (1 + Math.min(wave * 0.02, 0.3)),
      turnRate: typeDef.turnRate,
      turretRate: typeDef.turretRate,
      radius: typeDef.radius,
      obstacles,
      typeId: typeDef.id,
      scale: typeDef.scale,
    });
    this.typeDef = typeDef;
    this.maxHealth = Math.round(typeDef.hp * (1 + Math.max(0, wave - typeDef.hp) * 0.06));
    this.health = this.maxHealth;
    this.fireCooldown = 1.2 + Math.random() * 1.6;
    this.strafeDir = Math.random() < 0.5 ? 1 : -1;
    this.strafeTimer = 2 + Math.random() * 2.5;
    this.hitFlash = 0;
    this.mgBurstLeft = 0;
    this.mgCooldown = 0;
    this.elite = false;
    this.scoreMultiplier = 1;
  }

  markElite() {
    this.elite = true;
    this.scoreMultiplier = 2;
    this.health = Math.round(this.maxHealth * 1.6);
    this.maxHealth = this.health;
    this.maxSpeed *= 1.08;
    this.mesh.scale.multiplyScalar(1.12);
    this.radius *= 1.1;
    this.mesh.traverse((node) => {
      if (node.isMesh && node.material && node.material.emissive) {
        node.material = node.material.clone();
        node.material.emissive = new THREE.Color(0x6a4a08);
        node.material.emissiveIntensity = 0.8;
      }
    });
  }

  updateAI(dt, player, fireShell) {
    const dx = player.pos.x - this.pos.x;
    const dz = player.pos.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    const toPlayer = Math.atan2(dx, dz);

    this.strafeTimer -= dt;
    if (this.strafeTimer <= 0) {
      this.strafeDir *= -1;
      this.strafeTimer = 2 + Math.random() * 2.5;
    }

    const type = this.typeDef;

    if (type.keepDistance) {
      if (dist > type.range) {
        this.turnHullToward(toPlayer, dt);
        this.speed = this.maxSpeed;
      } else if (dist < type.minRange) {
        this.turnHullToward(toPlayer + Math.PI, dt);
        this.speed = this.maxSpeed * 0.8;
      } else {
        const strafeAngle = toPlayer + (Math.PI / 2) * this.strafeDir;
        this.turnHullToward(strafeAngle, dt);
        this.speed = this.maxSpeed * 0.5;
      }
    } else if (dist > type.range) {
      this.turnHullToward(toPlayer, dt);
      this.speed = this.maxSpeed * 0.9;
    } else {
      const strafeAngle = toPlayer + (Math.PI / 2) * this.strafeDir;
      this.turnHullToward(strafeAngle, dt);
      this.speed = this.maxSpeed * 0.4;
      const lim = Config.arenaHalf - 5;
      if (Math.abs(this.pos.x) > lim || Math.abs(this.pos.z) > lim) {
        this.strafeDir *= -1;
        this.strafeTimer = 2.5;
      }
    }

    const lead = Math.min(dist / type.shellSpeed, 1.2);
    const aimX = player.pos.x + player.velocity.x * lead * (type.arc ? 0.4 : 1);
    const aimZ = player.pos.z + player.velocity.z * lead * (type.arc ? 0.4 : 1);
    const aimAngle = Math.atan2(aimX - this.pos.x, aimZ - this.pos.z);
    this.aimTurretToward(aimAngle, dt);

    this.fireCooldown -= dt;
    if (
      this.fireCooldown <= 0 &&
      this.aimErrorTo(aimAngle) < 0.14 &&
      (!type.keepDistance || dist > type.minRange) &&
      dist < type.range + 6
    ) {
      this.fireCooldown = type.fireCooldown * (0.85 + Math.random() * 0.4);
      fireShell(this, type);
    }

    if (type.boss) {
      this.mgCooldown -= dt;
      if (this.mgBurstLeft > 0 && this.mgCooldown <= 0) {
        this.mgCooldown = 0.12;
        this.mgBurstLeft -= 1;
        fireShell(this, type, true);
      } else if (this.mgBurstLeft <= 0 && this.mgCooldown <= 0 && dist < 20) {
        this.mgBurstLeft = type.mgBurst;
        this.mgCooldown = 1.2;
      }
    }

    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
      this.mesh.visible = Math.sin(this.hitFlash * 40) > -0.4;
    } else {
      this.mesh.visible = true;
    }

    this.applyMotion(dt);
  }

  takeHit(damage = 1) {
    this.health -= damage;
    this.hitFlash = 0.3;
    return this.health <= 0;
  }
}

export class EnemyManager {
  constructor(scene, obstacles) {
    this.scene = scene;
    this.obstacles = obstacles;
    this.list = [];
  }

  spawn(typeId, wave, playerPos) {
    const type = EnemyTypes[typeId];
    const half = Config.arenaHalf;
    let x = 0;
    let z = 0;
    let tries = 0;
    do {
      const side = Math.floor(Math.random() * 4);
      const along = (Math.random() * 2 - 1) * (half - 6);
      if (side === 0) { x = along; z = -half + 5; }
      else if (side === 1) { x = along; z = half - 5; }
      else if (side === 2) { x = -half + 5; z = along; }
      else { x = half - 5; z = along; }
      tries += 1;
    } while (Math.hypot(x - playerPos.x, z - playerPos.z) < 22 && tries < 40);

    const mesh = createTank({
      ...type.colors,
      barrelLength: type.id === 'heavy' ? 3.8 : type.id === 'scout' ? 2.6 : 3.1,
      barrelRadius: type.id === 'boss' ? 0.2 : type.id === 'heavy' ? 0.17 : 0.12,
      boss: !!type.boss,
    });
    this.scene.add(mesh);
    const enemy = new EnemyTank(mesh, type, this.obstacles, wave, x, z);
    this.list.push(enemy);
    return enemy;
  }

  update(dt, player, fireShell, onDeath) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      e.updateAI(dt, player, fireShell);

      const dx = e.pos.x - player.pos.x;
      const dz = e.pos.z - player.pos.z;
      const minD = e.radius + player.radius;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD * minD && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        const push = (minD - d) * 0.5;
        e.pos.x += (dx / d) * push;
        e.pos.z += (dz / d) * push;
        player.pos.x -= (dx / d) * push;
        player.pos.z -= (dz / d) * push;
      }

      for (let j = i - 1; j >= 0; j--) {
        const o = this.list[j];
        const ex = e.pos.x - o.pos.x;
        const ez = e.pos.z - o.pos.z;
        const minE = e.radius + o.radius;
        const ed2 = ex * ex + ez * ez;
        if (ed2 < minE * minE && ed2 > 0.0001) {
          const ed = Math.sqrt(ed2);
          const epush = (minE - ed) * 0.5;
          e.pos.x += (ex / ed) * epush;
          e.pos.z += (ez / ed) * epush;
          o.pos.x -= (ex / ed) * epush;
          o.pos.z -= (ez / ed) * epush;
        }
      }

      if (e.health <= 0) {
        registerKill(e.typeDef.score * (e.scoreMultiplier || 1));
        onDeath(e);
        this.scene.remove(e.mesh);
        this.list.splice(i, 1);
      }
    }
  }

  getBoss() {
    return this.list.find((e) => e.typeDef.boss) || null;
  }

  clear() {
    for (const e of this.list) this.scene.remove(e.mesh);
    this.list = [];
  }
}
