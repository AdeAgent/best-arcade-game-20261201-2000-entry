// Emberlight — entry program (Node 22, standard library only).
// Hands the game in: copies game/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json with the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the rest
// refuse an entry the scorer would refuse (too many/large screenshots, game/ too
// big or too many files, a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(listRefusals(out, caps, err));
  process.exitCode = 1;
}

// ---- refusal listing (own implementation) ----

/** Walk a directory tree and return every file's path (relative) and size. */
function walkTree(root: string, rel = ''): { path: string; bytes: number; dir: boolean }[] {
  const found: { path: string; bytes: number; dir: boolean }[] = [];
  let entries;
  try {
    entries = readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true });
  } catch {
    return found;
  }
  for (const entry of entries) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    const full = join(root, path);
    if (entry.isDirectory()) {
      found.push({ path, bytes: 0, dir: true });
      found.push(...walkTree(root, path));
    } else if (entry.isFile()) {
      found.push({ path, bytes: lstatSync(full).size, dir: false });
    } else {
      found.push({ path, bytes: 0, dir: false });
    }
  }
  return found;
}

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line each.
 * buildDossier itself stops at the first; this lists them all so a local run
 * shows the whole picture before submit.
 */
function listRefusals(dir: string, caps: DossierCaps, err: Error): string {
  const lines: string[] = [];
  const gameFiles = walkTree(join(dir, 'game'));
  const gameEntries = gameFiles.length;
  const gameBytes = gameFiles.reduce((sum, f) => sum + f.bytes, 0);
  if (gameEntries > caps.game_max_files) lines.push(`dossier cap: game/ has ${gameEntries} files and directories (max ${caps.game_max_files})`);
  if (gameBytes > caps.game_max_bytes) lines.push(`dossier cap: game/ files come to ${gameBytes} bytes (max ${caps.game_max_bytes})`);
  const longPaths = gameFiles.filter((f) => Buffer.byteLength(f.path) > caps.game_path_max_bytes);
  for (const f of longPaths.slice(0, 5)) lines.push(`dossier cap: game/${f.path} is a path over ${caps.game_path_max_bytes} bytes`);
  const index = gameFiles.find((f) => f.path === 'index.html');
  if (!index) lines.push('dossier: game/index.html is missing (the page a browser opens, at game/ root)');
  else if (index.bytes > 1048576) lines.push(`dossier cap: game/index.html is ${index.bytes} bytes (max 1048576)`);
  const shotNames = (() => {
    try {
      return readdirSync(join(dir, 'screenshots'), { withFileTypes: true })
        .filter((e) => e.isFile() && !e.name.startsWith('.'))
        .map((e) => e.name)
        .sort();
    } catch {
      return [];
    }
  })();
  if (shotNames.length === 0) lines.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shotNames.length > 4) lines.push(`dossier cap: screenshots/ has ${shotNames.length} files (max 4)`);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shotNames) {
    const full = join(dir, 'screenshots', name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) lines.push(`dossier: screenshots/${name}: bad name (letters, digits and . _ -, 1 to 128 characters)`);
    if (lstatSync(full).size > DOSSIER_MAX_BYTES) lines.push(`dossier cap: screenshots/${name} is over ${DOSSIER_MAX_BYTES} bytes`);
    const head = readFileSync(full).subarray(0, 8);
    if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      lines.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  if (lines.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${lines.length} ${lines.length === 1 ? 'reason' : 'reasons'}):`,
    ...lines.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
