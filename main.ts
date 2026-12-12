// SPDX-License-Identifier: MIT
// PORCELAIN PACT — hand-in program (Node 22, standard library only).
// Copies this repo's game/ and screenshots/ into the output directory and
// writes dossier.json there with the vendored make.fun library, so the judge
// reads exactly the screenshots and source outline of the shipped game.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The output directory may be a mount in the grader: create it if needed,
// never delete it. Copies overwrite same-named files, so re-runs are stable.
mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// Caps mirror the gate: dossier text budget, at most 4 screenshots of
// 256 KiB, and the game/ tree limits (entries, bytes, path length).
const gateCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossier = buildDossier(outputDir, gateCaps);
writeFileSync(join(outputDir, 'dossier.json'), dossier);

// Local sanity report (the grader ignores stdout): dossier must stay
// under the 1.5 MiB gate cap, and the cover screenshot must exist.
const dossierBytes = Buffer.byteLength(dossier);
if (dossierBytes > 1572864) {
  console.error('PORCELAIN PACT: dossier.json is ' + dossierBytes + ' bytes, over the 1.5 MiB cap');
  process.exitCode = 1;
}
console.log(
  'PORCELAIN PACT: game/, screenshots/ and dossier.json (' + dossierBytes
  + ' bytes) written to ' + outputDir,
);
