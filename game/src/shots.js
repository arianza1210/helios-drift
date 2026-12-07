// The scripted frames. ?shot=map paints exactly one frame from the seed alone, so the cover is the
// same image every run: no clock, no animation, no input.

import { PALETTE, VIEW } from './config.js';
import { drawMapScene } from './render.js';
import { drawTopBar, drawResourcePanel, drawLogPanel, drawFooter } from './hud.js';

// One whole screen: background, title bar, resources, the map, the log, the hint strip.
export function paintFrame(ctx, world) {
  ctx.save();
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const vignette = ctx.createRadialGradient(
    VIEW.width / 2, VIEW.height * 0.42, 180,
    VIEW.width / 2, VIEW.height * 0.42, VIEW.width * 0.78,
  );
  vignette.addColorStop(0, 'rgba(20, 46, 74, 0.28)');
  vignette.addColorStop(1, 'rgba(4, 13, 25, 0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.restore();

  drawTopBar(ctx, world.state);
  drawResourcePanel(ctx, world.state);
  drawMapScene(ctx, world);
  drawLogPanel(ctx, world.state);
  drawFooter(ctx);
}

// The star map, as the cover. Later shots (surface, log, route) hang off this same painter.
export const SHOTS = {
  map: {
    name: 'map',
    caption: 'the whole system, eight bodies, the Kestrel on the Vesta–Aurelia lane',
    draw(ctx, world) {
      paintFrame(ctx, world);
    },
  },
};

export function shotByName(name) {
  return Object.prototype.hasOwnProperty.call(SHOTS, name) ? SHOTS[name] : null;
}
