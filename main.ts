// Fern Hollow — handover program (Node 22, standard library only).
//
// What this does, in plain order:
//   1. works out where the finished entry has to land — the folder in
//      MAKEFUN_OUTPUT_DIR, or /output when that variable is absent;
//   2. copies this repository's game/ and screenshots/ folders there,
//      untouched, so the judges receive exactly what sits beside this
//      file;
//   3. asks the vendored make.fun library to summarise that output
//      folder into dossier.json, under the scorer's published caps;
//   4. if the library refuses, says so on stderr and exits non-zero
//      instead of handing in a broken entry.
//
// Run it locally before submitting:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

// The folder this file lives in; every source path is relative to it,
// never to the caller's working directory.
const repoDir = fileURLToPath(new URL('.', import.meta.url));
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Step 2: lay down the playable game and the screenshots.
mkdirSync(targetDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(targetDir, 'game'), { recursive: true });
mkdirSync(join(targetDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(targetDir, 'screenshots'), { recursive: true });
}

// Step 3: the dossier, capped the way the scorer caps it — the text
// budget shapes the document, the rest only refuse entries the scorer
// itself would refuse (too many or too-large screenshots, an oversized
// game tree, an over-long path).
const scorerCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(targetDir, 'dossier.json'), buildDossier(targetDir, scorerCaps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: dossier.json not written — ${err.message}`);
  process.exitCode = 1;
}
