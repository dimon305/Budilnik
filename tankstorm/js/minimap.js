import { Config, state } from './config.js';

export class Minimap {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d');
    this.size = canvasElement.width;
    this.pulse = 0;
  }

  draw(player, enemies, projectiles, obstacles, pickups) {
    const ctx = this.ctx;
    const s = this.size;
    const half = Config.arenaHalf;
    const scale = s / (half * 2 + 4);
    const toX = (x) => s / 2 + x * scale;
    const toY = (z) => s / 2 + z * scale;
    this.pulse += 0.08;

    ctx.clearRect(0, 0, s, s);

    ctx.fillStyle = 'rgba(16, 20, 12, 0.78)';
    ctx.fillRect(0, 0, s, s);

    ctx.strokeStyle = 'rgba(255, 220, 160, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(toX(-half), toY(-half), half * 2 * scale, half * 2 * scale);

    if (obstacles) {
      for (const o of obstacles) {
        if (o.kind === 'rock') {
          ctx.fillStyle = 'rgba(150, 140, 120, 0.5)';
          ctx.fillRect(toX(o.x) - 2, toY(o.z) - 2, 4, 4);
        } else if (o.kind === 'sandbag') {
          ctx.fillStyle = 'rgba(190, 170, 120, 0.55)';
          if (o.r > 2) {
            ctx.fillRect(toX(o.x) - 5, toY(o.z) - 1.5, 10, 3);
          } else {
            ctx.fillRect(toX(o.x) - 1.5, toY(o.z) - 5, 3, 10);
          }
        } else if (o.kind === 'barrel') {
          ctx.fillStyle = 'rgba(255, 120, 80, 0.85)';
          ctx.beginPath();
          ctx.arc(toX(o.x), toY(o.z), 1.8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(170, 140, 90, 0.55)';
          ctx.fillRect(toX(o.x) - 2, toY(o.z) - 2, 4, 4);
        }
      }
    }

    if (pickups) {
      for (const p of pickups.list) {
        const colors = {
          repair: 'rgba(120, 240, 120, 0.95)',
          rockets: 'rgba(160, 255, 144, 0.95)',
          overclock: 'rgba(255, 224, 102, 0.95)',
        };
        ctx.fillStyle = colors[p.type] || 'rgba(255, 255, 200, 0.9)';
        ctx.fillRect(toX(p.group.position.x) - 2, toY(p.group.position.z) - 2, 4, 4);
      }
    }

    if (projectiles) {
      ctx.fillStyle = 'rgba(255, 240, 180, 0.9)';
      for (const shell of projectiles.shells) {
        const isArc = shell.arc && shell.arcTarget;
        const px = isArc ? shell.arcTarget.x : shell.mesh.position.x;
        const py = isArc ? shell.arcTarget.z : shell.mesh.position.z;
        ctx.fillRect(toX(px) - 1, toY(py) - 1, 2, 2);
      }
    }

    for (const e of enemies.list) {
      const isBoss = !!e.typeDef.boss;
      const blink = isBoss && Math.sin(this.pulse * 2) > 0 ? 1.4 : 1;
      ctx.fillStyle = isBoss ? `rgba(255, 60, 60, ${0.75 + 0.25 * blink})` : 'rgba(225, 90, 70, 0.95)';
      ctx.beginPath();
      ctx.arc(toX(e.pos.x), toY(e.pos.z), isBoss ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
      if (isBoss) {
        ctx.strokeStyle = 'rgba(255, 200, 120, 0.9)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(toX(e.pos.x), toY(e.pos.z), 8, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    const px = toX(player.pos.x);
    const py = toY(player.pos.z);

    ctx.strokeStyle = 'rgba(255, 200, 110, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.sin(player.aimHeading) * 15, py + Math.cos(player.aimHeading) * 15);
    ctx.stroke();

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-player.heading);
    ctx.fillStyle = 'rgba(140, 230, 110, 1)';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (state.bossAlive && enemies.getBoss()) {
      const boss = enemies.getBoss();
      const bx = toX(boss.pos.x);
      const by = toY(boss.pos.z);
      ctx.strokeStyle = 'rgba(255, 80, 80, 0.8)';
      ctx.lineWidth = 1;
      const r = 10 + Math.sin(this.pulse * 3) * 2;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
