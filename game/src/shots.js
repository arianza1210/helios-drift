// The four scripted frames. Each one paints from ?seed= alone — no clock, no animation, no input —
// so a screenshot taken today is the same image tomorrow.

import { PALETTE, VIEW, SURFACE, DISCOVERIES, ROUTE } from './config.js';
import { buildState, dockShip } from './world.js';
import { drawMapScene } from './render.js';
import { drawTopBar, drawResourcePanel, drawLogPanel, drawFooter } from './hud.js';
import { drawSurfaceScene } from './surface.js';
import { drawSurveyStrip, drawDiscoveryLog } from './logview.js';
import { planLegs, routeTotals, drawRouteOverlay, drawRoutePanel } from './route.js';

// The frame every screen shares: background, title bar with the system time. The resource panel is
// optional, because the log screen gives the left column to the survey strip instead.
export function paintChrome(ctx, state, { resources = true } = {}) {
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

  drawTopBar(ctx, state);
  if (resources) drawResourcePanel(ctx, state);
}

// The cover: the whole star map, the resources, the six-line log.
export function paintFrame(ctx, world) {
  paintChrome(ctx, world.state);
  drawMapScene(ctx, world);
  drawLogPanel(ctx, world.state);
  drawFooter(ctx);
}

// Shot 2: the rover on Aurelia, mid-scan, with the O₂ falling.
function surfaceState() {
  const state = buildState();
  state.clock = 'T+07:18';
  state.o2 = { value: SURFACE.o2, max: 100, warn: true };
  state.selected = SURFACE.body;
  state.log = [
    { time: 'T+07:18', body: 'Aurelia', text: 'rover on the shelf, silica glass' },
    { time: 'T+07:02', body: 'Aurelia', text: 'O2 reserve 34%, still falling' },
    { time: 'T+06:42', body: 'Aurelia', text: 'ocean bloom logged, 4,800 cr' },
    { time: 'T+06:05', body: 'Aurelia', text: 'rover sample +1,240 cr' },
    { time: 'T+05:58', body: 'Vesta Gate', text: 'lane cleared, gate spinning' },
    { time: 'T+04:31', body: 'Kryo-9', text: 'ice core drilled, +180 cr' },
  ];
  return state;
}

// Shot 3: the ship's record. Its totals are summed from the entries, so the header can never lie.
function discoveryTotals() {
  const credits = DISCOVERIES.reduce((sum, find) => sum + find.value, 0);
  const bodies = new Set(DISCOVERIES.map((find) => find.body)).size;
  return { credits, bodies };
}

// Shot 4: four legs out of Vesta Gate, the last of them beyond the tank.
function routeState() {
  const state = buildState();
  state.clock = ROUTE.clock;
  state.fuel = { value: ROUTE.startFuel, max: 100 };
  state.selected = null;
  return state;
}

export const SHOTS = {
  map: {
    name: 'map',
    caption: 'the whole system, eight bodies, the Kestrel on the Vesta Gate lane',
    draw(ctx, world) {
      paintFrame(ctx, world);
    },
  },

  surface: {
    name: 'surface',
    caption: 'the rover on Aurelia, a scan on the sample, O₂ draining',
    draw(ctx, world) {
      world.state = surfaceState();
      paintChrome(ctx, world.state);
      drawSurfaceScene(ctx, world);
      drawLogPanel(ctx, world.state);
      drawFooter(ctx);
    },
  },

  log: {
    name: 'log',
    caption: 'eleven dated finds, the totals, and the bodies still uncharted',
    draw(ctx, world) {
      const state = buildState();
      const totals = discoveryTotals();
      state.charted = ['aurelia', 'vesta', 'nacre', 'kryo9', 'thalos', 'ember'];
      paintChrome(ctx, state, { resources: false });
      drawSurveyStrip(ctx, world, state.charted);
      drawDiscoveryLog(ctx, state, DISCOVERIES, totals);
      drawFooter(ctx);
    },
  },

  route: {
    name: 'route',
    caption: 'a four-leg course that runs the tank dry on the last jump',
    draw(ctx, world) {
      const legs = planLegs(world, ROUTE.legs, ROUTE.startFuel);
      const totals = routeTotals(legs, ROUTE.startFuel);
      world.state = routeState();
      // The panel prices every leg, so the plotted lanes drop their own distance labels and the map
      // has room for one short cost chip per leg.
      world.routeLanes = new Set(legs.map((leg) => [leg.from.id, leg.to.id].sort().join('|')));
      world.ship = dockShip(world, 'vesta', 'nacre');
      world.trail = ['halcyon', 'kryo9', 'vesta'].map((id) => world.bodies.get(id));
      world.card = null;
      paintChrome(ctx, world.state);
      drawMapScene(ctx, world, (layer, reserved) => drawRouteOverlay(layer, world, legs, reserved), { decor: false });
      drawRoutePanel(ctx, legs, ROUTE.startFuel, totals);
      drawFooter(ctx);
    },
  },
};

export function shotByName(name) {
  return Object.prototype.hasOwnProperty.call(SHOTS, name) ? SHOTS[name] : null;
}
