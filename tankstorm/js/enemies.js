import { Config, state, registerKill } from './game.js';
import { TankCore, createTank } from './tank.js';

export class EnemyTank extends TankCore {
  constructor(mesh, obstacles, wave, x, z) {
    super(mesh, {
      x,
      z,
      heading: Math.atan2(-x, -z),
      maxSpeed: Math.min(6.2 + wave * 0.35, 10),
      turnRate: 1.6,
      turretRate: 2.0,
      radius: Config.enemyRadius,
      obstacles,
    });
    this.maxHealth = 2 + Math.floor(wave / 2);
    this.health = this.maxHealth;
    this.fireCooldown = 1.2 + Math.random() * 1.6;
    this.strafeDir = Math.random() < 0.5 ? 1 : -1;
    this.strafeTimer = 2 + Math.random() * 2.5;
    this.hitFlash = 0;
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

    if (dist > Config.enemyRange) {
      this.turnHullToward(toPlayer, dt);
      this.speed = this.maxSpeed * 0.85;
    } else {
      const strafeAngle = toPlayer + (Math.PI / 2) * this.strafeDir;
      this.turnHullToward(strafeAngle, dt);
      this.speed = this.maxSpeed * 0.4;
      const lim = Config.arenaHalf - 4;
      if (Math.abs(this.pos.x) > lim || Math.abs(this.pos.z) > lim) {
        this.strafeDir *= -1;
        this.strafeTimer = 2.5;
      }
    }

    const lead = Math.min(dist / Config.enemyShellSpeed, 1.2);
    const aimX = player.pos.x + player.velocity.x * lead;
    const aimZ = player.pos.z + player.velocity.z * lead;
    const aimAngle = Math.atan2(aimX - this.pos.x, aimZ - this.pos.z);
    this.aimTurretToward(aimAngle, dt);

    this.fireCooldown -= dt;
    if (
      dist < Config.enemyRange + 3 &&
      this.aimErrorTo(aimAngle) < 0.12 &&
      this.fireCooldown <= 0
    ) {
      this.fireCooldown = Math.max(1.3, 2.6 - state.wave * 0.08) + Math.random() * 0.8;
      fireShell(this);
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
    this.hitFlash = 0.35;
    return this.health <= 0;
  }
}

export class EnemyManager {
  constructor(scene, obstacles) {
    this.scene = scene;
    this.obstacles = obstacles;
    this.list = [];
  }

  spawn(wave, playerPos) {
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
    } while (Math.hypot(x - playerPos.x, z - playerPos.z) < 20 && tries < 30);

    const mesh = createTank({
      base: '#6b4f43',
      blotchA: '#4f3a30',
      blotchB: '#7d6a54',
      turret: '#6a5648',
    });
    this.scene.add(mesh);
    const enemy = new EnemyTank(mesh, this.obstacles, wave, x, z);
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
        registerKill(100 + state.wave * 20);
        onDeath(e);
        this.scene.remove(e.mesh);
        this.list.splice(i, 1);
      }
    }
  }

  clear() {
    for (const e of this.list) this.scene.remove(e.mesh);
    this.list = [];
  }
}
