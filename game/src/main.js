// Turkey Maze Escape — game state, loop and input.
// One clear job: own the screens (title, playing, caught, escaped…),
// run the loop, read the keys, and wire the maze, guards, turkey,
// renderer and sound together.

import { TILE, LEVELS, START_LIVES, START_DECOYS } from './config.js';
import { Maze } from './maze.js';
import { Guard } from './guards.js';
import { Turkey } from './player.js';
import { Sound } from './audio.js';
import { Renderer } from './render.js';

const LEVEL_TIME = 150; // seconds per level; 0 left means caught by the clock

export class Game {
  constructor(canvas) {
    this.renderer = new Renderer(canvas);
    this.sound = new Sound();
    this.keys = {};
    this.screen = 'title';
    this.levelIndex = 0;
    this.score = 0;
    this.cornGot = 0;
    this.cornTotal = 0;
    this.lives = START_LIVES;
    this.timeLeft = LEVEL_TIME;
    this.time = 0;
    this.decoy = null; // a thrown kernel lying on the floor
    this.hurtCooldown = 0;
    this.loadLevel(0);
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.renderer.resize(this.maze.width * TILE, this.maze.height * TILE + 44);
  }

  loadLevel(i) {
    this.levelIndex = i;
    this.level = LEVELS[i];
    this.maze = new Maze(this.level);
    this.turkey = new Turkey(this.maze);
    this.turkey.decoys = START_DECOYS;
    this.guards = this.level.guards.map((g) => new Guard(g, this.maze));
    this.cornTotal = this.maze.corn.length;
    this.cornGot = 0;
    this.timeLeft = LEVEL_TIME;
    this.decoy = null;
    this.hurtCooldown = 0;
    this.resize();
  }

  startGame() {
    this.score = 0;
    this.lives = START_LIVES;
    this.loadLevel(0);
    this.screen = 'playing';
  }

  nextLevel() {
    if (this.levelIndex + 1 >= LEVELS.length) {
      this.screen = 'escaped';
      this.sound.win();
      return;
    }
    this.loadLevel(this.levelIndex + 1);
    this.screen = 'playing';
  }

  // The turkey is caught: lose a life, and either retry the level or
  // end the game.
  caught(reason) {
    this.lives -= 1;
    this.sound.hurt();
    if (this.lives <= 0) {
      this.screen = 'gameover';
      return;
    }
    this.screen = 'caught';
    this.caughtReason = reason;
  }

  retryLevel() {
    this.loadLevel(this.levelIndex);
    this.screen = 'playing';
  }

  hurtByHazard() {
    if (this.time < this.hurtCooldown) return;
    this.hurtCooldown = this.time + 1.2;
    this.caught('hazard');
  }

  update(dt) {
    this.time += dt;
    if (this.screen !== 'playing') return;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.caught('time');
      return;
    }

    // Movement keys.
    let dx = 0;
    let dy = 0;
    if (this.keys.ArrowLeft || this.keys.KeyA) dx -= 1;
    if (this.keys.ArrowRight || this.keys.KeyD) dx += 1;
    if (this.keys.ArrowUp || this.keys.KeyW) dy -= 1;
    if (this.keys.ArrowDown || this.keys.KeyS) dy += 1;
    this.turkey.move(dx, dy, dt);

    // Corn pickup.
    for (const c of this.maze.corn) {
      if (!c.taken && c.x === this.turkey.tileX() && c.y === this.turkey.tileY()) {
        c.taken = true;
        this.cornGot += 1;
        this.score += 100;
        this.sound.pickup();
      }
    }

    // Thrown decoy pulls nearby guards to it.
    if (this.decoy) {
      for (const g of this.guards) {
        const d = Math.hypot(g.x - (this.decoy.x + 0.5), g.y - (this.decoy.y + 0.5));
        if (d < 5) g.distractTo(this.decoy.x, this.decoy.y, 4, this.time);
      }
      this.decoy = null;
    }

    // Guards think and move.
    for (const g of this.guards) g.update(dt, this.turkey, this.time);

    // A chasing guard that touches the turkey catches it.
    for (const g of this.guards) {
      const d = Math.hypot(g.x - this.turkey.x, g.y - this.turkey.y);
      if (d < 0.55 && !this.turkey.hidden) {
        this.caught('guard');
        return;
      }
    }

    // Hazards: hot ovens burn on touch, swinging knives cut on contact.
    if (this.maze.isOven(this.turkey.tileX(), this.turkey.tileY())) {
      this.hurtByHazard();
      return;
    }
    if (this.maze.knifeHits(this.turkey.x, this.turkey.y, this.time)) {
      this.hurtByHazard();
      return;
    }

    // Reached the forest gate?
    if (this.turkey.onExit()) {
      this.score += 500 + Math.round(this.timeLeft) * 2;
      this.sound.levelClear();
      this.screen = 'levelclear';
    }
  }

  draw() {
    const r = this.renderer;
    const HUD_H = 44;
    r.clear();
    if (this.screen === 'title') {
      r.ctx.save();
      r.ctx.translate(0, HUD_H);
      r.drawMaze(this.maze, this.time);
      for (const g of this.guards) r.drawGuard(g, this.time);
      r.drawTurkey(this.turkey, this.time);
      r.ctx.restore();
      r.drawTitle(this.level.name);
      return;
    }
    r.ctx.save();
    r.ctx.translate(0, HUD_H);
    r.drawMaze(this.maze, this.time);
    for (const g of this.guards) r.drawVisionCone(g);
    for (const g of this.guards) r.drawGuard(g, this.time);
    if (this.decoy) r.drawDecoy(this.decoy.x, this.decoy.y, this.time);
    r.drawTurkey(this.turkey, this.time);
    r.ctx.restore();
    r.drawHud({
      levelName: this.level.name,
      cornGot: this.cornGot,
      cornTotal: this.cornTotal,
      decoys: this.turkey.decoys,
      timeLeft: Math.max(0, Math.ceil(this.timeLeft)),
      lives: this.lives,
      guards: this.guards,
    });
    if (this.screen === 'levelclear') r.drawLevelClear(this.level.name, this.score);
    if (this.screen === 'caught') r.drawCaught(this.lives);
    if (this.screen === 'gameover') r.drawGameOver(this.score);
    if (this.screen === 'escaped') r.drawEscaped(this.score, this.cornGot, this.cornTotal);
    if (this.screen === 'paused') r.drawPaused();
  }

  onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    this.sound.unlock();
    if (e.repeat) return;
    this.keys[e.code] = true;

    if (e.code === 'KeyM') {
      const muted = this.sound.toggleMute();
      console.log(muted ? 'sound muted' : 'sound on');
      return;
    }
    if (e.code === 'KeyP' && (this.screen === 'playing' || this.screen === 'paused')) {
      this.screen = this.screen === 'playing' ? 'paused' : 'playing';
      return;
    }
    if (e.code === 'Space' && this.screen === 'playing') {
      const spot = this.turkey.throwDecoy();
      if (spot) {
        this.decoy = spot;
        this.sound.toss();
      }
      return;
    }
    if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      if (this.screen === 'title' || this.screen === 'gameover' || this.screen === 'escaped') {
        this.startGame();
      } else if (this.screen === 'levelclear') {
        this.nextLevel();
      } else if (this.screen === 'caught') {
        this.retryLevel();
      }
    }
    if (e.code === 'KeyR' && this.screen !== 'title') this.startGame();
  }

  onKeyUp(e) {
    this.keys[e.code] = false;
  }

  onClick() {
    this.sound.unlock();
    if (this.screen === 'title') this.startGame();
    else if (this.screen === 'levelclear') this.nextLevel();
    else if (this.screen === 'caught') this.retryLevel();
    else if (this.screen === 'gameover' || this.screen === 'escaped') this.startGame();
  }

  // Screenshot scenes (?scene=title|play|caught|escaped): the same game,
  // opened on a chosen screen so its maker can photograph it.
  applyScene(scene) {
    if (scene === 'play') {
      this.startGame();
      // Park the turkey mid-maze where the first farmer patrols nearby.
      this.turkey.x = 8.5;
      this.turkey.y = 7.5;
      this.turkey.face = 0;
      this.guards[0].x = 11.5;
      this.guards[0].y = 7.5;
      this.guards[0].face = Math.PI;
      this.guards[0].alert = 0.6;
    } else if (scene === 'caught') {
      this.startGame();
      this.lives = 2; // caught() spends one life: 2 -> 1 shows the CAUGHT retry panel
      this.caught('guard');
    } else if (scene === 'escaped') {
      this.startGame();
      this.score = 2450;
      this.cornGot = 3;
      this.screen = 'escaped';
    } else if (scene === 'kitchen') {
      // Level 3 in play: the kitchen, with its hot oven and swinging
      // carving knife in frame, for the screenshots.
      this.startGame();
      this.loadLevel(2);
      this.screen = 'playing';
      this.turkey.x = 10.5;
      this.turkey.y = 13.5;
      this.turkey.face = Math.PI;
      this.guards[0].x = 14.5;
      this.guards[0].y = 12.5;
      this.guards[0].face = Math.PI;
      this.guards[0].alert = 0.5;
    } else if (scene === 'levelclear') {
      this.startGame();
      this.score = 1200;
      this.screen = 'levelclear';
    }
  }

  // Headless self-test (?selftest=1): steer the turkey along the maze's
  // own shortest path to the exit and report whether the level completes.
  // It exercises the real update loop, keys and all.
  runSelfTest() {
    const results = [];
    const check = (name, ok) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
    check('level 1 map validates', this.maze.validate().length === 0);
    check('level 2 map validates', new Maze(LEVELS[1]).validate().length === 0);
    check('level 3 map validates', new Maze(LEVELS[2]).validate().length === 0);
    this.startGame();
    const path = this.maze.findPath(this.turkey.tileX(), this.turkey.tileY(), this.maze.exit.x, this.maze.exit.y);
    check('path to exit exists', !!path && path.length > 0);
    let steps = 0;
    let target = 0;
    // Walk the path tile by tile; the guards are parked off the map with
    // their AI switched off, so the test measures the maze and the
    // movement, not the stealth AI.
    this.guards.forEach((g) => {
      g.x = -5;
      g.y = -5;
      g.alert = 0;
      g.update = () => {};
    });
    while (this.screen === 'playing' && steps < 20000 && target < path.length) {
      const t = path[target];
      const dx = (t.x + 0.5) - this.turkey.x;
      const dy = (t.y + 0.5) - this.turkey.y;
      if (Math.hypot(dx, dy) < 0.12) { target += 1; continue; }
      this.keys = {};
      if (dx > 0.05) this.keys.ArrowRight = true;
      if (dx < -0.05) this.keys.ArrowLeft = true;
      if (dy > 0.05) this.keys.ArrowDown = true;
      if (dy < -0.05) this.keys.ArrowUp = true;
      this.update(1 / 60);
      steps += 1;
    }
    check('turkey reached the exit', this.screen === 'levelclear');
    check('score grew past zero', this.score > 0);
    const fails = results.filter((r) => r.startsWith('FAIL')).length;
    console.log(`SELFTEST ${fails === 0 ? 'OK' : 'FAILED'} (${steps} steps)`);
    results.forEach((r) => console.log(r));
    document.title = `SELFTEST ${fails === 0 ? 'OK' : 'FAILED'}`;
  }
}

export function boot() {
  const canvas = document.getElementById('game');
  const game = new Game(canvas);
  const params = new URLSearchParams(window.location.search);
  const scene = params.get('scene');
  if (params.get('selftest') === '1') {
    game.runSelfTest();
  } else if (scene) {
    game.applyScene(scene);
  }
  window.addEventListener('keydown', (e) => game.onKeyDown(e));
  window.addEventListener('keyup', (e) => game.onKeyUp(e));
  canvas.addEventListener('click', () => game.onClick());
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.update(dt);
    game.draw();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  // Exposed for headless play-testing only; the game never reads it.
  window.__game = game;
  return game;
}
