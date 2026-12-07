# Helios Drift

[![best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/arianza1210/helios-drift/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/arianza1210/helios-drift/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A star-survey game in one HTML canvas, entered in make.fun's **best space exploration game** bounty.

You fly the survey ship *Kestrel* through a newly opened system, Kepler-442: pick a body on the
star map, pay the fuel for the leg, jump, hold the scan, send the rover, and log what you found.
Credits buy fuel, O₂ and better scanners. One screen, keyboard and pointer, no network, no library.

## Play it

The game is static files under `game/` and needs no build step:

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Or open `game/index.html` through any static file server.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` into the output directory and writes `dossier.json`
there with `vendor/makefun-game.ts`.

## Screenshots

`screenshots/` holds renders of the game's own code, taken from `shots.json` with
`?shot=<name>&seed=1`, so every one of them is reproducible from the seed alone.

## Layout

```
main.ts                  entrypoint: copies the game out, writes dossier.json
serve.ts                 local static server for game/
vendor/makefun-game.ts   the kit's dossier builder, unchanged
game/index.html          canvas and boot
game/src/config.js       palette, layout, the eight-body table
game/src/rng.js          mulberry32, seeded from ?seed=
game/src/world.js        bodies, lanes, fuel costs, the ship's trail
game/src/hud.js          resources, survey log, title bar
game/src/render.js       starfield, lanes, bodies, selection, minimap
game/src/shots.js        the scripted frames
game/src/input.js        keyboard and pointer
game/src/main.js         boot, canvas fit, shot dispatch
```

## Licence

MIT, see [LICENSE](LICENSE).
