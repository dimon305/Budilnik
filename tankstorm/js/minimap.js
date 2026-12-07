import { Config } from './game.js';

export class Minimap {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext('2d');
    this.size = canvasElement.width;
  }

  draw(player, enemies, projectiles) {
    const ctx = this.ctx;
    const s = this.size;
    const half = Config.arenaHalf;
    const scale = s / (half * 2 + 4);
    const toX = (x) => s / 2 + x * scale;
    const toY = (z) => s / 2 + z * scale;

    ctx.clearRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(20, 24, 14, 0.75)';
    ctx.fillRect(0, 0, s, s);

    ctx.strokeStyle = 'rgba(255, 220, 160, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(toX(-half), toY(-half), half * 2 * scale, half * 2 * scale);

    ctx.fillStyle = 'rgba(220, 220, 180, 0.9)';
    for (const shell of projectiles.shells) {
      ctx.fillRect(toX(shell.mesh.position.x) - 1, toY(shell.mesh.position.z) - 1, 2, 2);
    }

    ctx.fillStyle = 'rgba(220, 90, 70, 0.95)';
    for (const e of enemies.list) {
      ctx.beginPath();
      ctx.arc(toX(e.pos.x), toY(e.pos.z), 4, 0, Math.PI * 2);
      ctx.fill();
    }

    const px = toX(player.pos.x);
    const py = toY(player.pos.z);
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

    ctx.strokeStyle = 'rgba(255, 200, 110, 0.6)';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.sin(player.aimHeading) * 14, py + Math.cos(player.aimHeading) * 14);
    ctx.stroke();
  }
}
