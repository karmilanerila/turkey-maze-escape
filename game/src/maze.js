// Turkey Maze Escape — maze parsing, collision and line of sight.
// One clear job: turn a level's ASCII map into queries the rest of the
// game asks (is this tile a wall? can a guard see across here? what is the
// shortest walk from here to there?).

export class Maze {
  constructor(level) {
    this.rows = level.map;
    this.height = this.rows.length;
    this.width = this.rows[0].length;
    this.start = null;
    this.exit = null;
    this.corn = [];
    this.hay = [];
    this.ovens = [];
    this.knives = [];
    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) {
        const ch = this.rows[y][x];
        if (ch === 'T') this.start = { x, y };
        if (ch === 'E') this.exit = { x, y };
        if (ch === 'C') this.corn.push({ x, y, taken: false });
        if (ch === 'H') this.hay.push({ x, y });
        if (ch === 'O') this.ovens.push({ x, y });
        if (ch === 'K') this.knives.push({ x, y, angle: 0 });
      }
    }
  }

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  isWall(x, y) {
    if (!this.inBounds(x, y)) return true;
    return this.rows[y][x] === '#';
  }

  // Walls, ovens and knife posts block walking; hay and corn do not.
  isBlocked(x, y) {
    if (this.isWall(x, y)) return true;
    const ch = this.inBounds(x, y) ? this.rows[y][x] : '#';
    return ch === 'O' || ch === 'K';
  }

  isHay(x, y) {
    return this.hay.some((h) => h.x === x && h.y === y);
  }

  isOven(x, y) {
    return this.ovens.some((o) => o.x === x && o.y === y);
  }

  // A knife blade sweeps a circle around its post; anything within
  // 1.45 tiles of the post while the blade passes is cut. The radius
  // reaches the tiles next to the post (the post itself is unwalkable),
  // so the trap threatens the corridor it guards, not just its own tile.
  knifeHits(x, y, time) {
    for (const k of this.knives) {
      const dx = x + 0.5 - (k.x + 0.5);
      const dy = y + 0.5 - (k.y + 0.5);
      if (dx * dx + dy * dy > 1.45 * 1.45) continue;
      const blade = (time * 1.9 + k.x) % (Math.PI * 2);
      const ang = Math.atan2(dy, dx);
      let diff = Math.abs(ang - blade) % (Math.PI * 2);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < 0.45) return true;
    }
    return false;
  }

  // Bresenham line of sight between two tile centres; walls block it.
  sees(ax, ay, bx, by) {
    let x0 = ax;
    let y0 = ay;
    const x1 = bx;
    const y1 = by;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    for (;;) {
      if (!(x0 === ax && y0 === ay) && !(x0 === bx && y0 === by) && this.isWall(x0, y0)) return false;
      if (x0 === x1 && y0 === y1) return true;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }

  // Breadth-first shortest walk on floor tiles; returns a list of tiles
  // from the start (exclusive) to the goal (inclusive), or null.
  findPath(sx, sy, gx, gy) {
    if (this.isBlocked(gx, gy) || this.isBlocked(sx, sy)) return null;
    const key = (x, y) => `${x},${y}`;
    const prev = new Map();
    const queue = [[sx, sy]];
    prev.set(key(sx, sy), null);
    while (queue.length > 0) {
      const [x, y] = queue.shift();
      if (x === gx && y === gy) {
        const path = [];
        let cur = key(gx, gy);
        while (prev.get(cur) !== null) {
          const [px, py] = cur.split(',').map(Number);
          path.unshift({ x: px, y: py });
          cur = prev.get(cur);
        }
        return path;
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (this.isBlocked(nx, ny) || prev.has(key(nx, ny))) continue;
        prev.set(key(nx, ny), key(x, y));
        queue.push([nx, ny]);
      }
    }
    return null;
  }

  // Every corn kernel and the exit must be reachable from the start,
  // or the level cannot be finished. Used by the self-test and by design.
  validate() {
    const problems = [];
    if (!this.start) problems.push('no turkey start (T)');
    if (!this.exit) problems.push('no forest exit (E)');
    if (problems.length > 0) return problems;
    if (!this.findPath(this.start.x, this.start.y, this.exit.x, this.exit.y)) {
      problems.push('exit is unreachable from the start');
    }
    for (const c of this.corn) {
      if (!this.findPath(this.start.x, this.start.y, c.x, c.y)) {
        problems.push(`corn at ${c.x},${c.y} is unreachable`);
      }
    }
    return problems;
  }
}
