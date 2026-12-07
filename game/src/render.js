// Everything the star map draws: the dust and starfield, the lanes, the Kestrel's trail, the bodies
// with their names and distances, the selection ring and its card, the ship, and the minimap.
// render.js draws; it never decides what the state is.

import { PALETTE, FONT, LAYOUT, STAR_COUNT, NEBULAE } from './config.js';
import { bodyList } from './world.js';

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

// Text that survives a dark, busy starfield: a dark halo first, then the fill.
export function haloText(ctx, text, x, y, font, color, align = 'center', weight = 4) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(4, 13, 25, 0.92)';
  ctx.lineWidth = weight;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function panel(ctx, rect, fill = PALETTE.panel, edge = PALETTE.panelEdge) {
  ctx.save();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

// ---- sky ----

export function makeStars(rng, map) {
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i += 1) {
    const x = map.x + rng.next() * map.w;
    const y = map.y + rng.next() * map.h;
    const big = rng.chance(0.11);
    stars.push({
      x,
      y,
      r: big ? rng.float(1.2, 2.0) : rng.float(0.4, 1.1),
      alpha: big ? rng.float(0.65, 0.95) : rng.float(0.18, 0.6),
      tint: rng.pick(['#dbe7f2', '#bfe6ff', '#ffe8bb', '#cfe9e4']),
    });
  }
  return stars;
}

export function drawSky(ctx, world, stars) {
  const { map } = world;
  ctx.save();
  ctx.beginPath();
  ctx.rect(map.x, map.y, map.w, map.h);
  ctx.clip();

  const sky = ctx.createLinearGradient(map.x, map.y, map.x, map.y + map.h);
  sky.addColorStop(0, '#06111f');
  sky.addColorStop(0.55, PALETTE.bg);
  sky.addColorStop(1, '#081a2c');
  ctx.fillStyle = sky;
  ctx.fillRect(map.x, map.y, map.w, map.h);

  for (const cloud of NEBULAE) {
    const cx = map.x + cloud.x * map.w;
    const cy = map.y + cloud.y * map.h;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, cloud.r);
    glow.addColorStop(0, cloud.color);
    glow.addColorStop(1, 'rgba(7, 20, 38, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - cloud.r, cy - cloud.r, cloud.r * 2, cloud.r * 2);
  }

  for (const star of stars) {
    ctx.globalAlpha = star.alpha;
    ctx.fillStyle = star.tint;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ---- lanes and trail ----

// Where a body's name and distance sit, given the side the body asks for. The lane labels and the
// route chips measure against these boxes, so nothing on the map ever lands on a name.
export const NAME_FONT = `600 22px ${FONT.ui}`;
export const AU_FONT = `15px ${FONT.mono}`;

export function bodyLabelSpots(body) {
  if (body.label === 'right' || body.label === 'left') {
    const dir = body.label === 'right' ? 1 : -1;
    const align = dir > 0 ? 'left' : 'right';
    const x = body.x + dir * (body.radius + 13);
    return {
      name: { text: body.name, x, y: body.y - 7, align, font: NAME_FONT },
      au: { text: `${body.au.toFixed(1)} AU`, x, y: body.y + 17, align, font: AU_FONT },
    };
  }
  const above = body.label === 'above';
  const nameY = body.y + (above ? -body.radius - 18 : body.radius + 20);
  // The distance stands a clear line away from the name, or the two read as one string when shrunk.
  const auY = nameY + (above ? -21 : 21);
  return {
    name: { text: body.name, x: body.x, y: nameY, align: 'center', font: NAME_FONT },
    au: { text: `${body.au.toFixed(1)} AU`, x: body.x, y: auY, align: 'center', font: AU_FONT },
  };
}

// A conservative box around a piece of text, used to keep every label clear of every other.
export function textBox(ctx, spot, pad = 3) {
  ctx.font = spot.font;
  const w = ctx.measureText(spot.text).width;
  const size = Number.parseInt(/ (\d+)px/.exec(spot.font)?.[1] ?? '16', 10);
  const h = size * 1.2;
  const left = spot.align === 'left' ? spot.x : spot.align === 'right' ? spot.x - w : spot.x - w / 2;
  return { x: left - pad, y: spot.y - h / 2 - pad, w: w + pad * 2, h: h + pad * 2 };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

// Everything already spoken for: the eight label pairs, the dots, the selection ring, the card dock,
// the minimap and the ship.
export function mapReserved(ctx, world) {
  const boxes = [];
  for (const body of bodyList(world)) {
    const spots = bodyLabelSpots(body);
    boxes.push(textBox(ctx, spots.name), textBox(ctx, spots.au));
    const r = body.radius + 5;
    boxes.push({ x: body.x - r, y: body.y - r, w: r * 2, h: r * 2 });
  }
  const selected = world.bodies.get(world.state.selected);
  if (selected) {
    const r = selected.radius + 30;
    boxes.push({ x: selected.x - r, y: selected.y - r, w: r * 2, h: r * 2 });
  }
  if (world.card) boxes.push(world.card);
  boxes.push(LAYOUT.minimap);
  boxes.push({ x: world.ship.x - 26, y: world.ship.y - 24, w: 52, h: 48 });
  return boxes;
}

// The first candidate whose box touches nothing reserved, or null when no candidate is free.
export function placeText(ctx, spot, candidates, reserved, pad = 12) {
  // The pad is deliberately generous: two labels that merely touch read as one string on a
  // contact sheet, so a candidate only wins when it stands well clear of everything reserved.
  for (const candidate of candidates) {
    const box = textBox(ctx, { ...spot, x: candidate.x, y: candidate.y }, pad);
    if (!reserved.some((other) => boxesOverlap(box, other))) {
      reserved.push(box);
      return { ...spot, x: candidate.x, y: candidate.y };
    }
  }
  return null;
}

export function drawLanes(ctx, world, reserved) {
  ctx.save();
  for (const lane of world.lanes) {
    const flown = world.traveled.has([lane.a, lane.b].sort().join('|'));
    // A lane already flown is dotted and carries no cost: the trail below it says what it cost.
    ctx.setLineDash(flown ? [1, 7] : [5, 7]);
    ctx.strokeStyle = flown ? 'rgba(111, 227, 208, 0.34)' : PALETTE.route;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lane.from.x, lane.from.y);
    ctx.lineTo(lane.to.x, lane.to.y);
    ctx.stroke();
    ctx.setLineDash([]);

    if (flown) continue;

    // The lane into the selected body is priced by the card itself, so it carries no extra label.
    if (lane.a === world.state.selected || lane.b === world.state.selected) continue;

    // A lane of the plotted course is priced by the route panel, so its distance label steps aside
    // and leaves the room to the leg's cost chip.
    if (world.routeLanes && world.routeLanes.has([lane.a, lane.b].sort().join('|'))) continue;

    // The leg length sits beside the line, in the first spot that touches nothing else.
    const nx = -(lane.to.y - lane.from.y);
    const ny = lane.to.x - lane.from.x;
    const len = Math.hypot(nx, ny) || 1;
    const spot = placeText(
      ctx,
      { text: `${lane.au.toFixed(1)} AU`, font: `15px ${FONT.mono}`, color: '#5f86a6', align: 'center' },
      [0.58, 0.42, 0.7, 0.3, 0.85, 0.15].map((t) => ({
        x: lane.from.x + (lane.to.x - lane.from.x) * t + (nx / len) * 15,
        y: lane.from.y + (lane.to.y - lane.from.y) * t + (ny / len) * 15,
      })),
      reserved,
    );
    if (spot) haloText(ctx, spot.text, spot.x, spot.y, spot.font, spot.color, 'center', 4);
  }
  ctx.restore();
}

export function drawTrail(ctx, world) {
  const trail = world.trail;
  ctx.save();
  ctx.strokeStyle = 'rgba(111, 227, 208, 0.55)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([1, 0]);
  ctx.shadowColor = 'rgba(111, 227, 208, 0.7)';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(trail[0].x, trail[0].y);
  for (let i = 1; i < trail.length; i += 1) ctx.lineTo(trail[i].x, trail[i].y);
  ctx.stroke();
  ctx.restore();

  // Waypoint pips where the Kestrel turned.
  ctx.save();
  for (let i = 0; i < trail.length - 1; i += 1) {
    ctx.fillStyle = PALETTE.cyan;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(trail[i].x, trail[i].y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // A little engine wash behind the ship so its trail reads as motion, not a line.
  ctx.save();
  for (let i = 0; i < 14; i += 1) {
    const t = i / 14;
    const px = trail[2].x + (world.ship.x - trail[2].x) * (1 - t);
    const py = trail[2].y + (world.ship.y - trail[2].y) * (1 - t);
    ctx.globalAlpha = 0.22 * (1 - t);
    ctx.fillStyle = PALETTE.cyan;
    ctx.beginPath();
    ctx.arc(px, py, 3.2 + t * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ---- bodies ----

function drawStarBody(ctx, body) {
  ctx.save();
  const rays = 10;
  ctx.globalAlpha = 0.25;
  ctx.strokeStyle = body.color;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < rays; i += 1) {
    const angle = (i / rays) * Math.PI * 2;
    const inner = body.radius + 6;
    const outer = body.radius + (i % 2 === 0 ? 26 : 17);
    ctx.beginPath();
    ctx.moveTo(body.x + Math.cos(angle) * inner, body.y + Math.sin(angle) * inner);
    ctx.lineTo(body.x + Math.cos(angle) * outer, body.y + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const glow = ctx.createRadialGradient(body.x, body.y, 0, body.x, body.y, body.radius * 2.4);
  glow.addColorStop(0, 'rgba(255, 217, 138, 0.85)');
  glow.addColorStop(0.45, 'rgba(242, 181, 68, 0.30)');
  glow.addColorStop(1, 'rgba(242, 181, 68, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(body.x, body.y, body.radius * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBody(ctx, body) {
  if (body.id === 'halcyon') drawStarBody(ctx, body);

  ctx.save();
  const glow = ctx.createRadialGradient(body.x, body.y, 0, body.x, body.y, body.radius * 3.2);
  glow.addColorStop(0, hexAlpha(body.color, 0.42));
  glow.addColorStop(0.55, hexAlpha(body.color, 0.14));
  glow.addColorStop(1, hexAlpha(body.color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(body.x, body.y, body.radius * 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = body.color;
  ctx.beginPath();
  ctx.arc(body.x, body.y, body.radius, 0, Math.PI * 2);
  ctx.fill();

  // A shadowed limb, so a dot reads as a world rather than a bullet.
  ctx.fillStyle = 'rgba(7, 20, 38, 0.45)';
  ctx.beginPath();
  ctx.arc(body.x + body.radius * 0.35, body.y + body.radius * 0.3, body.radius * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function hexAlpha(hex, alpha) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export function drawBodyLabels(ctx, world) {
  for (const body of bodyList(world)) {
    const spots = bodyLabelSpots(body);
    haloText(ctx, spots.name.text, spots.name.x, spots.name.y, spots.name.font, PALETTE.text, spots.name.align, 5);
    haloText(ctx, spots.au.text, spots.au.x, spots.au.y, spots.au.font, PALETTE.dim, spots.au.align, 4);
  }
}

// ---- selection ----

export function drawSelection(ctx, body) {
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 22;
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, body.radius + 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, body.radius + 21, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Four bright ticks: a survey reticle, not just a circle.
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2;
    const r0 = body.radius + 17;
    const r1 = body.radius + 26;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * r0, Math.sin(angle) * r0);
    ctx.lineTo(Math.cos(angle) * r1, Math.sin(angle) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawInfoCard(ctx, body, lane, rect) {
  const { x, y, w, h } = rect;

  ctx.save();
  roundRect(ctx, x, y, w, h, 6);
  ctx.fillStyle = 'rgba(8, 22, 39, 0.96)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillRect(x, y, 3, h);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `700 22px ${FONT.ui}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(body.name.toUpperCase(), x + 14, y + 22);
  ctx.font = `12px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText(`${body.kind.toUpperCase()} · SELECTED`, x + 14, y + 44);

  const rows = [
    ['DIST', `${body.au.toFixed(1)} AU`],
    ['JUMP', lane ? `${lane.fuel} FUEL` : '—'],
    ['SURVEY', body.value > 0 ? `${body.value.toLocaleString('en-US')} CR` : 'NO PAYLOAD'],
  ];
  rows.forEach((row, i) => {
    const ry = y + 66 + i * 21;
    ctx.font = `12px ${FONT.mono}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(row[0], x + 14, ry);
    ctx.font = `700 16px ${FONT.mono}`;
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText(row[1], x + 96, ry);
  });

  ctx.font = `600 13px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('HOLD S TO SCAN', x + 14, y + h - 12);
  ctx.restore();
}

// ---- ship ----

export function drawShip(ctx, ship) {
  ctx.save();
  ctx.translate(ship.x, ship.y);

  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
  halo.addColorStop(0, 'rgba(111, 227, 208, 0.35)');
  halo.addColorStop(1, 'rgba(111, 227, 208, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(ship.heading);
  ctx.shadowColor = 'rgba(111, 227, 208, 0.9)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-11, -9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-11, 9);
  ctx.closePath();
  ctx.fillStyle = PALETTE.text;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Engine flame behind the hull.
  ctx.beginPath();
  ctx.moveTo(-7, -3.6);
  ctx.lineTo(-24, 0);
  ctx.lineTo(-7, 3.6);
  ctx.closePath();
  ctx.fillStyle = 'rgba(242, 181, 68, 0.85)';
  ctx.fill();
  ctx.restore();
}

// ---- minimap ----

export function drawMinimap(ctx, world) {
  const box = LAYOUT.minimap;
  ctx.save();
  roundRect(ctx, box.x, box.y, box.w, box.h, 5);
  ctx.fillStyle = 'rgba(6, 17, 31, 0.9)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = `11px ${FONT.mono}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('SECTOR GRID', box.x + 8, box.y + 11);

  // Minimap dots are the map's own pixel positions, squashed into the small box, so the two agree.
  const insetX = 10;
  const insetTop = 20;
  const innerW = box.w - insetX * 2;
  const innerH = box.h - insetTop - 10;
  const px = (p) => box.x + insetX + ((p.x - world.map.x) / world.map.w) * innerW;
  const py = (p) => box.y + insetTop + ((p.y - world.map.y) / world.map.h) * innerH;

  for (const lane of world.lanes) {
    ctx.strokeStyle = 'rgba(44, 84, 116, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px(lane.from), py(lane.from));
    ctx.lineTo(px(lane.to), py(lane.to));
    ctx.stroke();
  }

  for (const body of bodyList(world)) {
    const selected = body.id === world.state.selected;
    ctx.fillStyle = selected ? PALETTE.cyan : body.color;
    ctx.globalAlpha = selected ? 1 : 0.8;
    ctx.beginPath();
    ctx.arc(px(body), py(body), selected ? 3.6 : 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The Kestrel's dot and the ring of what the ship can see from here.
  ctx.strokeStyle = 'rgba(111, 227, 208, 0.5)';
  ctx.beginPath();
  ctx.arc(px(world.ship), py(world.ship), 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.beginPath();
  ctx.arc(px(world.ship), py(world.ship), 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The whole map layer in one call, for shots.js and the live loop alike.
// The whole map layer in one call. `afterBodies` draws the route plot between the ship and the
// labels, and gets the reserved boxes back so its chips can dodge every name already on the map.
export function drawMapScene(ctx, world, afterBodies) {
  const reserved = mapReserved(ctx, world);

  drawSky(ctx, world, world.stars);
  drawLanes(ctx, world, reserved);
  drawTrail(ctx, world);

  ctx.save();
  ctx.beginPath();
  ctx.rect(world.map.x, world.map.y, world.map.w, world.map.h);
  ctx.clip();
  for (const body of bodyList(world)) drawBody(ctx, body);
  drawShip(ctx, world.ship);
  ctx.restore();

  if (afterBodies) afterBodies(ctx, reserved);
  drawBodyLabels(ctx, world);

  const selected = world.bodies.get(world.state.selected);
  if (selected && world.card) {
    const lane = world.lanes.find((l) => l.a === selected.id || l.b === selected.id) ?? null;
    drawSelection(ctx, selected);
    drawInfoCard(ctx, selected, lane, world.card);
  }
  drawMinimap(ctx, world);
}
