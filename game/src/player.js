// Turkey Maze Escape — the turkey itself.
// One clear job: smooth tile movement, hiding in hay, and throwing corn
// decoys to pull guards away.

import { TURKEY_SPEED } from './config.js';

export class Turkey {
  constructor(maze) {
    this.maze = maze;
    this.reset();
  }

  reset() {
    this.x = this.maze.start.x + 0.5;
    this.y = this.maze.start.y + 0.5;
    this.face = 0; // facing angle; 0 = east
    this.moving = false;
    this.hidden = false;
    this.decoys = 0;
    this.invulnerableUntil = 0;
  }

  tileX() { return Math.floor(this.x); }
  tileY() { return Math.floor(this.y); }

  // Try to move; walls stop the turkey, and it slides along a wall when
  // pushing diagonally into it.
  move(dx, dy, dt) {
    if (dx === 0 && dy === 0) {
      this.moving = false;
      return;
    }
    const len = Math.hypot(dx, dy);
    const nx = dx / len;
    const ny = dy / len;
    this.face = Math.atan2(ny, nx);
    const step = TURKEY_SPEED * dt;
    const tryX = this.x + nx * step;
    const tryY = this.y + ny * step;
    // A tile edge is a wall only when the turkey's centre would cross it;
    // a small margin keeps the bird from snagging on corners.
    const margin = 0.22;
    const blockedAt = (px, py) => {
      const corners = [
        [px - margin, py - margin], [px + margin, py - margin],
        [px - margin, py + margin], [px + margin, py + margin],
      ];
      return corners.some(([cx, cy]) => this.maze.isBlocked(Math.floor(cx), Math.floor(cy)));
    };
    if (!blockedAt(tryX, this.y)) this.x = tryX;
    if (!blockedAt(this.x, tryY)) this.y = tryY;
    this.moving = true;
    this.hidden = this.maze.isHay(this.tileX(), this.tileY());
  }

  // Toss a decoy kernel ahead in the facing direction. It lands up to
  // three tiles away, stopping at the first wall.
  throwDecoy() {
    if (this.decoys <= 0) return null;
    const stepX = Math.round(Math.cos(this.face));
    const stepY = Math.round(Math.sin(this.face));
    if (stepX === 0 && stepY === 0) return null;
    let lx = this.tileX();
    let ly = this.tileY();
    for (let i = 0; i < 3; i += 1) {
      const nx = lx + stepX;
      const ny = ly + stepY;
      if (this.maze.isBlocked(nx, ny)) break;
      lx = nx;
      ly = ny;
    }
    if (lx === this.tileX() && ly === this.tileY()) return null;
    this.decoys -= 1;
    return { x: lx, y: ly };
  }

  onExit() {
    return this.tileX() === this.maze.exit.x && this.tileY() === this.maze.exit.y;
  }
}
