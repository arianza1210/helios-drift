// HELIOS DRIFT's entrypoint. Node 22, standard library only: it copies the game and its screenshots
// into the output directory (MAKEFUN_OUTPUT_DIR locally, /output in the grader) and writes
// dossier.json there with the kit's vendored buildDossier, byte for byte, every run.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, INDEX_HTML_MAX_BYTES } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, copied from the gate: text 160 KiB, at most 4 screenshots of 256 KiB, 993
// files and 48 MiB under game/, no path over 1000 bytes. The dossier text cap is what shapes the bytes.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// The page the browser opens must stay under 1 MiB. buildDossier refuses it too, but this says why
// before anything is copied, and names the size it found.
function refuseOversizedPage(): void {
  const page = join(here, 'game', 'index.html');
  if (!existsSync(page)) return;
  const bytes = statSync(page).size;
  if (bytes <= INDEX_HTML_MAX_BYTES) return;
  console.error(`main.ts: game/index.html is ${bytes} bytes, past the ${INDEX_HTML_MAX_BYTES}-byte cap: refusing to hand in`);
  process.exit(1);
}

function copyIntoOutput(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(here, 'game'), join(outputDir, 'game'), { recursive: true });
  const screens = join(here, 'screenshots');
  if (existsSync(screens)) cpSync(screens, join(outputDir, 'screenshots'), { recursive: true });
}

function writeDossier(): void {
  const target = join(outputDir, 'dossier.json');
  try {
    const bytes = buildDossier(outputDir, CAPS);
    writeFileSync(target, bytes);
    console.log(`main.ts: wrote ${target} (${bytes.byteLength} bytes)`);
  } catch (error) {
    // A stale dossier from an earlier run must never be mistaken for this run's.
    if (existsSync(target)) unlinkSync(target);
    if (!(error instanceof DossierError)) throw error;
    console.error(`main.ts: the entry is refused, no dossier written: ${error.message}`);
    process.exitCode = 1;
  }
}

refuseOversizedPage();
copyIntoOutput();
writeDossier();
