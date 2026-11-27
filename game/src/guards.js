// Turkey Maze Escape — the farmers who guard the maze.
// One clear job: patrol waypoints, watch a vision cone, get suspicious,
// chase a spotted turkey, and get pulled away by a thrown corn decoy.

import { VIEW_RADIUS, VIEW_HALF_ANGLE, ALERT_RISE, ALERT_FALL, CHASE_SPEED, PATROL_SPEED } from './config.js';

export class Guard {
  constructor(def, maze) {
    this.maze = maze;
    this.x = def.spawn[0] + 0.5; // continuous tile coords (centre-based)
    this.y = def.spawn[1] + 0.5;
    this.waypoints = def.waypoints.map(([x, y]) => ({ x: x + 0.5, y: y + 0.5 }));
    this.wpIndex = 0;
    this.face = 0; // facing angle, radians
    this.alert = 0; // 0 calm .. 1 chasing
    this.state = 'patrol'; // patrol | suspicious | chase | distracted
    this.distract = null; // { x, y, until } when walking to thrown corn
    this.loseTimer = 0; // seconds since the turkey was last seen
    this.speed = PATROL_SPEED;
  }

  tileX() { return Math.floor(this.x); }
  tileY() { return Math.floor(this.y); }

  canSee(tx, ty) {
    const dx = tx + 0.5 - this.x;
    const dy = ty + 0.5 - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > VIEW_RADIUS) return false;
    if (dist > 0.4) {
      const ang = Math.atan2(dy, dx);
      let diff = Math.abs(ang - this.face) % (Math.PI * 2);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > VIEW_HALF_ANGLE) return false;
    }
    return this.maze.sees(this.tileX(), this.tileY(), tx, ty);
  }

  // Step toward a target point without walking through walls; slides
  // along one axis when the diagonal is blocked.
  stepToward(tx, ty, speed, dt) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.02) return true;
    const step = Math.min(dist, speed * dt);
    const nx = this.x + (dx / dist) * step;
    const ny = this.y + (dy / dist) * step;
    this.face = Math.atan2(dy, dx);
    if (!this.maze.isBlocked(Math.floor(nx), Math.floor(this.y))) this.x = nx;
    if (!this.maze.isBlocked(Math.floor(this.x), Math.floor(ny))) this.y = ny;
    return Math.hypot(tx - this.x, ty - this.y) < 0.05;
  }

  distractTo(x, y, seconds, now) {
    this.distract = { x: x + 0.5, y: y + 0.5, until: now + seconds };
    this.state = 'distracted';
    this.alert = Math.min(this.alert, 0.4);
  }

  update(dt, turkey, now) {
    const hidden = turkey.hidden;
    const seen = !hidden && this.canSee(turkey.tileX(), turkey.tileY());

    if (this.state === 'distracted') {
      if (now > this.distract.until) {
        this.state = this.alert >= 1 ? 'chase' : 'patrol';
        this.distract = null;
      } else {
        const arrived = this.stepToward(this.distract.x, this.distract.y, PATROL_SPEED * 1.25, dt);
        if (arrived) this.distract.until = Math.min(this.distract.until, now + 1.2);
        return;
      }
    }

    if (seen) {
      this.alert = Math.min(1, this.alert + ALERT_RISE * dt);
      this.loseTimer = 0;
    } else {
      this.alert = Math.max(0, this.alert - ALERT_FALL * dt);
      this.loseTimer += dt;
    }

    if (this.alert >= 1) {
      this.state = 'chase';
      this.speed = CHASE_SPEED;
      if (seen) {
        this.stepToward(turkey.x, turkey.y, this.speed, dt);
      } else if (this.loseTimer > 4) {
        // Lost the trail: give up and go back to the patrol route.
        this.state = 'patrol';
        this.alert = 0.4;
      } else {
        // Keep pushing to the last place the turkey was seen.
        this.stepToward(turkey.x, turkey.y, this.speed, dt);
      }
      return;
    }

    this.state = this.alert > 0.35 ? 'suspicious' : 'patrol';
    this.speed = this.alert > 0.35 ? PATROL_SPEED * 1.4 : PATROL_SPEED;
    const wp = this.waypoints[this.wpIndex];
    if (this.stepToward(wp.x, wp.y, this.speed, dt)) {
      this.wpIndex = (this.wpIndex + 1) % this.waypoints.length;
    }
  }
}
