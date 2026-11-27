// Turkey Maze Escape — everything the player sees.
// One clear job: draw the maze, the turkey, the farmers and their vision
// cones, the hazards, the HUD and every menu screen on one canvas.

import { TILE, PALETTE, VIEW_RADIUS } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  resize(w, h) {
    this.canvas.width = w;
    this.canvas.height = h;
  }

  clear() {
    this.ctx.fillStyle = '#2c1a0c';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  drawMaze(maze, time) {
    const ctx = this.ctx;
    for (let y = 0; y < maze.height; y += 1) {
      for (let x = 0; x < maze.width; x += 1) {
        const px = x * TILE;
        const py = y * TILE;
        const ch = maze.rows[y][x];
        if (ch === '#') {
          ctx.fillStyle = PALETTE.wall;
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = PALETTE.wallTop;
          ctx.fillRect(px, py, TILE, 6);
          ctx.fillStyle = PALETTE.hedge;
          ctx.fillRect(px + 4, py + 10, 6, 6);
          ctx.fillRect(px + 24, py + 22, 6, 6);
          continue;
        }
        ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.floor : PALETTE.floorAlt;
        ctx.fillRect(px, py, TILE, TILE);
        if (ch === 'H') this.drawHay(px, py);
        if (ch === 'O') this.drawOven(px, py, time);
        if (ch === 'K') this.drawKnifePost(px, py, time);
      }
    }
    for (const c of maze.corn) {
      if (!c.taken) this.drawCorn(c.x * TILE + TILE / 2, c.y * TILE + TILE / 2, time);
    }
    this.drawExit(maze.exit.x * TILE, maze.exit.y * TILE, time);
  }

  drawHay(px, py) {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.ellipse(px + 20, py + 26, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b89a2e';
    ctx.lineWidth = 2;
    for (const off of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(px + 20 + off, py + 18);
      ctx.lineTo(px + 20 + off, py + 34);
      ctx.stroke();
    }
  }

  drawOven(px, py, time) {
    const ctx = this.ctx;
    const glow = 0.6 + 0.4 * Math.sin(time * 5 + px);
    ctx.fillStyle = PALETTE.oven;
    ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.fillStyle = `rgba(255, 123, 47, ${glow})`;
    ctx.fillRect(px + 9, py + 14, TILE - 18, 14);
    ctx.fillStyle = '#222';
    ctx.fillRect(px + 8, py + 6, TILE - 16, 4);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT', px + 20, py + 25);
  }

  drawKnifePost(px, py, time) {
    const ctx = this.ctx;
    const cx = px + TILE / 2;
    const cy = py + TILE / 2;
    ctx.fillStyle = '#3a2c1a';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    const blade = (time * 1.9 + px) % (Math.PI * 2);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(blade);
    ctx.fillStyle = PALETTE.knife;
    ctx.fillRect(0, -3, 34, 6);
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(-8, -4, 8, 8);
    ctx.restore();
  }

  drawCorn(cx, cy, time) {
    const ctx = this.ctx;
    const bob = Math.sin(time * 3 + cx) * 2;
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.rotate(0.5);
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c79a12';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-3, -6); ctx.lineTo(-3, 6);
    ctx.moveTo(0, -8); ctx.lineTo(0, 8);
    ctx.moveTo(3, -6); ctx.lineTo(3, 6);
    ctx.stroke();
    ctx.restore();
  }

  drawExit(px, py, time) {
    const ctx = this.ctx;
    const pulse = 0.75 + 0.25 * Math.sin(time * 2.5);
    ctx.fillStyle = `rgba(63, 158, 77, ${pulse})`;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#2c6e37';
    ctx.fillRect(px + 4, py + 2, 5, TILE - 2);
    ctx.fillRect(px + TILE - 9, py + 2, 5, TILE - 2);
    ctx.fillStyle = '#7ddc8a';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FOREST', px + 20, py + 22);
    ctx.fillText('EXIT →', px + 20, py + 34);
  }

  drawVisionCone(guard) {
    const ctx = this.ctx;
    const cx = guard.x * TILE;
    const cy = guard.y * TILE;
    const r = VIEW_RADIUS * TILE;
    const half = 0.96;
    const hot = guard.state === 'chase';
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, guard.face - half, guard.face + half);
    ctx.closePath();
    ctx.fillStyle = hot ? 'rgba(255, 60, 40, 0.28)' : 'rgba(255, 220, 90, 0.20)';
    ctx.fill();
    ctx.restore();
  }

  drawGuard(guard, time) {
    const ctx = this.ctx;
    const cx = guard.x * TILE;
    const cy = guard.y * TILE;
    const bob = guard.state === 'chase' ? Math.sin(time * 14) * 2 : Math.sin(time * 6) * 1;
    ctx.save();
    ctx.translate(cx, cy + bob);
    // body: overalls
    ctx.fillStyle = '#3b6ea5';
    ctx.beginPath();
    ctx.ellipse(0, 4, 13, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // head
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(0, -12, 9, 0, Math.PI * 2);
    ctx.fill();
    // straw hat
    ctx.fillStyle = '#d9b64a';
    ctx.beginPath();
    ctx.ellipse(0, -16, 13, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-6, -24, 12, 8);
    // eyes look where he faces
    const ex = Math.cos(guard.face) * 3;
    const ey = Math.sin(guard.face) * 2;
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(-3 + ex, -12 + ey, 1.6, 0, Math.PI * 2);
    ctx.arc(3 + ex, -12 + ey, 1.6, 0, Math.PI * 2);
    ctx.fill();
    // "!" when he has spotted the turkey
    if (guard.alert > 0.35) {
      ctx.fillStyle = guard.alert >= 1 ? '#ff3b28' : '#ffb02e';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -32);
    }
    ctx.restore();
  }

  drawTurkey(turkey, time) {
    const ctx = this.ctx;
    const cx = turkey.x * TILE;
    const cy = turkey.y * TILE;
    const waddle = turkey.moving ? Math.sin(time * 12) * 3 : 0;
    ctx.save();
    ctx.translate(cx, cy + waddle * 0.3);
    ctx.rotate(turkey.face);
    // tail feathers
    ctx.fillStyle = '#a34d1e';
    for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) {
      ctx.save();
      ctx.rotate(Math.PI + a);
      ctx.beginPath();
      ctx.ellipse(-16, 0, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // body
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // wing
    ctx.fillStyle = '#6e4520';
    ctx.beginPath();
    ctx.ellipse(-2, 2, 8, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    // neck + head
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(10, -3, 8, 6);
    ctx.fillStyle = '#c94f43';
    ctx.beginPath();
    ctx.arc(20, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    // beak
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.moveTo(25, -3);
    ctx.lineTo(31, -1);
    ctx.lineTo(25, 1);
    ctx.closePath();
    ctx.fill();
    // wattle
    ctx.fillStyle = '#e33e2f';
    ctx.fillRect(23, 2, 3, 5);
    // eye
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(21, -4, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(22, -4, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // hidden: a hay-coloured ring says "you are hidden"
    if (turkey.hidden) {
      ctx.strokeStyle = PALETTE.hay;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  drawDecoy(x, y, time) {
    const ctx = this.ctx;
    const bob = Math.sin(time * 6 + x) * 2;
    ctx.save();
    ctx.translate((x + 0.5) * TILE, (y + 0.5) * TILE + bob);
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c79a12';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#c79a12';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, 3);
    ctx.restore();
  }

  drawHud(state) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, w, 44);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(state.levelName, 12, 28);
    ctx.textAlign = 'center';
    ctx.fillText(`🌽 ${state.cornGot}/${state.cornTotal}`, w * 0.42, 28);
    ctx.fillText(`🎯 ${state.decoys} decoys`, w * 0.58, 28);
    ctx.fillText(`⏱ ${state.timeLeft}s`, w * 0.72, 28);
    ctx.textAlign = 'right';
    ctx.fillText('♥'.repeat(Math.max(0, state.lives)), w - 12, 28);
    // alert bar under the HUD
    const alert = Math.max(0, ...state.guards.map((g) => g.alert));
    if (alert > 0.05) {
      ctx.fillStyle = '#222';
      ctx.fillRect(12, 50, 220, 10);
      ctx.fillStyle = alert >= 1 ? '#ff3b28' : '#ffb02e';
      ctx.fillRect(12, 50, 220 * alert, 10);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(alert >= 1 ? 'SPOTTED! RUN!' : 'The farmer is suspicious…', 238, 59);
    }
  }

  panel(title, lines, foot) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.fillStyle = 'rgba(20, 10, 4, 0.72)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = PALETTE.panel;
    const pw = Math.min(640, w - 80);
    const ph = 110 + lines.length * 30;
    const px = (w - pw) / 2;
    const py = (h - ph) / 2;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, w / 2, py + 48);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '16px sans-serif';
    lines.forEach((line, i) => {
      ctx.fillText(line, w / 2, py + 88 + i * 30);
    });
    if (foot) {
      ctx.fillStyle = PALETTE.accent;
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(foot, w / 2, py + ph - 18);
    }
  }

  drawTitle(levelName) {
    this.panel('🦃 TURKEY MAZE ESCAPE', [
      'Thanksgiving is coming. The farmer is coming for you.',
      'Sneak through the maze, dodge the patrols, reach the forest gate.',
      'WASD / arrows — move      Space — toss corn to distract a guard',
      'Hide in hay bales. Beware hot ovens and swinging carving knives.',
      levelName,
    ], 'Press ENTER or click to play — M mute, P pause');
  }

  drawLevelClear(levelName, score) {
    this.panel('LEVEL CLEAR!', [
      `${levelName} — the turkey slips away… for now.`,
      `Score so far: ${score}`,
    ], 'Press ENTER for the next level');
  }

  drawCaught(lives) {
    this.panel('CAUGHT!', [
      'The farmer grabs the turkey by the leg!',
      lives > 0 ? `You wriggle free — ${lives} ${lives === 1 ? 'life' : 'lives'} left.` : 'That was the last life.',
    ], lives > 0 ? 'Press ENTER to try again' : 'Press ENTER for the end screen');
  }

  drawGameOver(score) {
    this.panel('DINNER IS SERVED…', [
      'The turkey did not escape. The farmer carves with a smile.',
      `Final score: ${score}`,
    ], 'Press ENTER to play again');
  }

  drawEscaped(score, corn, total) {
    this.panel('🦃 ESCAPED!', [
      'Through the farmyard, the barn and the kitchen —',
      'the turkey bursts into the forest, free at last!',
      `Final score: ${score}   •   Corn: ${corn}/${total}`,
    ], 'Press ENTER to play again');
  }

  drawPaused() {
    this.panel('PAUSED', ['Take a breath. The farmer waits.'], 'Press P to keep sneaking');
  }
}
