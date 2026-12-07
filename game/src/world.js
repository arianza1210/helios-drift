// The star system: where each body sits on the map in pixels, which lanes join them, what a jump
// costs, and where the ship is along its trail. Pure data, built once per seed, read by the renderer.

import { BODIES, LANES, LAYOUT, SHIP, TRAVELED, START_STATE, LOG, DOCK } from './config.js';

const FILLET = 30; // keep dots and their labels off the panel edge

// The inspector card takes the bottom corner farthest from the selected body. Both corners are kept
// free by the body table, so the card can never land on a name, a distance, a lane or the ring.
export function cardRect(map, body) {
  const y = map.y + map.h - DOCK.h - DOCK.inset;
  const corners = [
    { x: map.x + DOCK.inset, y, w: DOCK.w, h: DOCK.h },
    { x: map.x + map.w - DOCK.w - DOCK.inset, y, w: DOCK.w, h: DOCK.h },
  ];
  const distance = (rect) => Math.hypot(body.x - (rect.x + rect.w / 2), body.y - (rect.y + rect.h / 2));
  return corners.sort((a, b) => distance(b) - distance(a))[0];
}

// A map rect is a rectangle in screen pixels; bodies store 0..1 positions, so this turns one into the other.
export function project(map, pos) {
  return {
    x: map.x + FILLET + pos.x * (map.w - FILLET * 2),
    y: map.y + FILLET + pos.y * (map.h - FILLET * 2),
  };
}

export function buildState() {
  return {
    fuel: { ...START_STATE.fuel },
    o2: { ...START_STATE.o2 },
    cells: { ...START_STATE.cells },
    credits: START_STATE.credits,
    clock: START_STATE.clock,
    date: START_STATE.date,
    sector: START_STATE.sector,
    selected: START_STATE.selected,
    charted: [...START_STATE.charted],
    log: LOG.map((entry) => ({ ...entry })),
  };
}

export function buildWorld(seed) {
  const map = LAYOUT.map;
  const bodies = new Map();
  for (const body of BODIES) {
    const point = project(map, body.pos);
    bodies.set(body.id, { ...body, x: point.x, y: point.y });
  }

  const lanes = LANES.map((lane) => {
    const a = bodies.get(lane.a);
    const b = bodies.get(lane.b);
    return {
      ...lane,
      from: a,
      to: b,
      fuel: Math.max(3, Math.round(lane.au * 12)),
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  });

  const from = bodies.get(SHIP.from);
  const to = bodies.get(SHIP.to);
  const ship = {
    x: from.x + (to.x - from.x) * SHIP.along,
    y: from.y + (to.y - from.y) * SHIP.along,
    heading: Math.atan2(to.y - from.y, to.x - from.x),
  };

  // The trail the Kestrel already flew: the traveled legs up to the body it left last, then the
  // point it drifts at now. Cutting at SHIP.from matters: without it the path runs on to the leg's
  // far end and doubles back to the ship, which shows as a trail that overshoots its own nose.
  const chain = [TRAVELED[0][0], ...TRAVELED.map((leg) => leg[1])];
  const cut = Math.max(0, chain.lastIndexOf(SHIP.from));
  const trail = chain.slice(0, cut + 1).map((id) => bodies.get(id));
  trail.push({ x: ship.x, y: ship.y });
  const traveled = new Set(TRAVELED.map((leg) => [...leg].sort().join('|')));
  const selected = bodies.get(START_STATE.selected);
  const card = selected ? cardRect(map, selected) : null;

  return { seed, map, bodies, lanes, ship, trail, traveled, card, state: buildState() };
}

// The ship, parked on a body with its nose pointed down the first leg of the course.
export function dockShip(world, id, towardId) {
  const at = world.bodies.get(id);
  const toward = world.bodies.get(towardId);
  return {
    x: at.x,
    y: at.y,
    heading: Math.atan2(toward.y - at.y, toward.x - at.x),
  };
}

export function bodyList(world) {
  return [...world.bodies.values()];
}

// The legs out of a body, for the info card and the route plotter that comes next.
export function lanesFrom(world, id) {
  return world.lanes.filter((lane) => lane.a === id || lane.b === id);
}

export function laneBetween(world, aId, bId) {
  return world.lanes.find(
    (lane) => (lane.a === aId && lane.b === bId) || (lane.a === bId && lane.b === aId),
  ) ?? null;
}
