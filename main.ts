// Turkey Maze Escape — make.fun entry hand-in (Node 22+, standard library only).
//
// The game lives in game/ as plain static files (index.html + ES modules, no
// network requests, no build step). This program hands it in: it copies game/
// and screenshots/ from beside this file into the output directory and writes
// /output/dossier.json, the summary the judge reads, using the vendored
// make.fun library (vendor/makefun-game.ts, the kit's copy, unchanged).
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the result with any static server and open game/index.html.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function countEntries(dir: string): number {
  let total = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    total += 1;
    if (statSync(p).isDirectory()) total += countEntries(p);
  }
  return total;
}

function handIn(): void {
  // Fail fast, before copying anything: the game and its screenshots
  // are the entry, and a half-copied hand-in helps nobody.
  const gameSrc = join(here, 'game');
  if (!existsSync(join(gameSrc, 'index.html'))) {
    throw new Error('game/index.html is missing — nothing to hand in');
  }
  const shotsSrc = join(here, 'screenshots');
  const shotNames = existsSync(shotsSrc)
    ? readdirSync(shotsSrc).filter((n) => !n.startsWith('.'))
    : [];
  if (shotNames.length < 3 || shotNames.length > 4) {
    throw new Error(`need 3 or 4 screenshots, found ${shotNames.length}`);
  }

  mkdirSync(outDir, { recursive: true });

  const gameDst = join(outDir, 'game');
  cpSync(gameSrc, gameDst, { recursive: true });

  const shotsDst = join(outDir, 'screenshots');
  mkdirSync(shotsDst, { recursive: true });
  cpSync(shotsSrc, shotsDst, { recursive: true });

  // Caps mirror the scorer's own limits (see the kit's RULES.txt): the game
  // must stay small enough that game/ + screenshots/ + dossier.json fit the
  // platform's 1,000-entry / 64 MiB output cap with room to spare.
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  // Verify what was just written: the dossier must parse and carry the
  // schema the gate expects, or the hand-in is worthless.
  const written = JSON.parse(readFileSync(join(outDir, 'dossier.json'), 'utf8')) as {
    schema?: string;
  };
  if (written.schema !== 'makefun/dossier/v1') {
    throw new Error(`dossier.json has unexpected schema: ${String(written.schema)}`);
  }

  const shotCount = shotNames.length;
  console.log(
    `Turkey Maze Escape handed in: ${countEntries(gameDst)} game entries, ` +
      `${shotCount} screenshots, dossier ${Buffer.byteLength(dossier)} bytes -> ${outDir}`,
  );
}

handIn();
