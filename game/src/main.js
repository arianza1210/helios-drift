// Boot. It sizes the canvas, builds the system from ?seed=, and either paints one scripted frame
// (?shot=map) or runs the live loop the player will fly in. No network, no libraries, no build.

import { VIEW } from './config.js';
import { buildWorld } from './world.js';
import { makeRng, seedFromQuery } from './rng.js';
import { makeStars } from './render.js';
import { paintFrame, shotByName } from './shots.js';
import { attachInput } from './input.js';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const status = document.querySelector('#status');

function fitCanvas() {
  // The drawing space is always 1280x720; CSS fits that rectangle inside the window with letterboxing.
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}

function boot() {
  fitCanvas();
  const params = new URLSearchParams(window.location.search);
  const seed = seedFromQuery(window.location.search);
  const world = buildWorld(seed);
  const rng = makeRng(seed * 2654435761 + 17);
  world.stars = makeStars(rng, world.map);
  const input = attachInput(canvas);

  const shot = shotByName(params.get('shot'));
  if (shot) {
    // A scripted frame: its own fixed state, one paint, then say so, so the screenshot tool can wait.
    if (shot.state) world.state = shot.state();
    shot.draw(ctx, world, rng);
    canvas.dataset.shot = shot.name;
    status.textContent = `Helios Drift: scripted frame ${shot.name}, seed ${seed}.`;
    window.__shotReady = true;
    return;
  }

  let last = performance.now();
  let pulse = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    pulse += dt;
    // For now the map is the game: the ship idles on its lane and the selection holds.
    world.ship.y += Math.sin(pulse * 0.9) * 0.08;
    paintFrame(ctx, world);
    input.consumePress();
    requestAnimationFrame(frame);
  };
  status.textContent = 'Helios Drift: the star map of Kepler-442. Select a body, jump, scan.';
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => {
  if (!window.__shotReady) fitCanvas();
}, { passive: true });

boot();
