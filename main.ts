// Sunpetal Garden — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ beside this file into
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the kit's vendored library, the summary the judge
// reads. It does no network, no browser and no clock reads: two runs write
// byte-identical output.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

/** The entry text, verbatim: the prompt this session was opened with. */
const ENTRY_PROMPT =
  'kalo ada bounty baru walaupun reward nya kecil kerjakan juga bro, pokok nya semua bounty di make.fun kerjakan langsung bro sama kamu, langsung eksekusi gak usah nunggu keputusan ane\n';

/** The bounty this entry is for, printed with the hand-in. */
const COMPETITION_SLUG = 'best-gardening-game-20261201-2200';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Copy a tree of plain files, creating directories as needed. */
function copyTree(source: string, target: string): void {
  mkdirSync(target, { recursive: true });
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const from = join(source, entry.name);
    const to = join(target, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else if (entry.isFile()) copyFileSync(from, to);
    else throw new Error(`main.ts: ${from} is not a plain file or directory`);
  }
}

/** Count files and bytes under a tree, for the pre-flight check below. */
function treeSize(root: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile()) {
        files += 1;
        bytes += lstatSync(path).size;
      }
    }
  };
  walk(root);
  return { files, bytes };
}

function preflight(): string[] {
  const problems: string[] = [];
  const gameRoot = join(repoRoot, 'game');
  const shotsRoot = join(repoRoot, 'screenshots');
  if (!existsSync(join(gameRoot, 'index.html'))) {
    problems.push('game/index.html is missing');
  } else if (lstatSync(join(gameRoot, 'index.html')).size > 1048576) {
    problems.push('game/index.html is over 1 MiB');
  }
  const game = existsSync(gameRoot) ? treeSize(gameRoot) : { files: 0, bytes: 0 };
  if (!existsSync(gameRoot)) problems.push('game/ is missing');
  if (game.files > 993) problems.push(`game/ holds ${game.files} files (max 993)`);
  if (game.bytes > 50331648) problems.push(`game/ is ${game.bytes} bytes (max 48 MiB)`);
  if (existsSync(shotsRoot)) {
    const shots = readdirSync(shotsRoot).filter((name) => !name.startsWith('.'));
    if (shots.length < 3 || shots.length > 4) {
      problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
    }
    for (const name of shots) {
      const size = lstatSync(join(shotsRoot, name)).size;
      if (size > 262144) problems.push(`screenshots/${name} is ${size} bytes (max 256 KiB)`);
    }
  } else {
    problems.push('screenshots/ is missing');
  }
  return problems;
}

const refusals = preflight();
if (refusals.length > 0) {
  for (const problem of refusals) console.error(`main.ts: ${problem}`);
  process.exitCode = 1;
} else {
  mkdirSync(outputDir, { recursive: true });
  copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
  copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));

  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
    console.log(`main.ts: ${COMPETITION_SLUG} wrote ${join(outputDir, 'dossier.json')} for "${ENTRY_PROMPT.trim()}"`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
