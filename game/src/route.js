// The route screen: a four-leg course plotted across the chart. Each leg is priced on the map and in
// the panel, the tank is projected at every arrival, and a leg that cannot be paid is drawn red and
// called out in words.

import { PALETTE, FONT, LAYOUT } from './config.js';
import { roundRect, haloText, boxesOverlap } from './render.js';

// Turn a list of body ids into priced legs, carrying the tank forward so every arrival is known.
export function planLegs(world, ids, startFuel) {
  const legs = [];
  let fuel = startFuel;
  for (let i = 1; i < ids.length; i += 1) {
    const from = world.bodies.get(ids[i - 1]);
    const to = world.bodies.get(ids[i]);
    const lane = world.lanes.find(
      (l) => (l.a === from.id && l.b === to.id) || (l.a === to.id && l.b === from.id),
    );
    const cost = lane ? lane.fuel : 0;
    fuel -= cost;
    legs.push({
      index: i,
      from,
      to,
      au: lane ? lane.au : 0,
      cost,
      after: fuel,
      affordable: fuel >= 0,
    });
  }
  return legs;
}

export function routeTotals(legs, startFuel) {
  const spent = legs.reduce((sum, leg) => sum + leg.cost, 0);
  return { spent, arrival: startFuel - spent };
}

function arrowHead(ctx, from, to, t, color) {
  const x = from.x + (to.x - from.x) * t;
  const y = from.y + (to.y - from.y) * t;
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, 5);
  ctx.lineTo(-5, -5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// A leg on the map carries its cost alone; the panel on the right lists every leg in full.
const CHIP_H = 38;

// Two lines: what the leg costs, and what the tank reads when the ship gets there.
function chipLabel(leg) {
  return `${leg.cost} FUEL`;
}

function chipArrival(leg) {
  return leg.affordable ? `ARR ${leg.after}` : `SHORT ${-leg.after}`;
}

// A chip is placed as a whole box, and a box that touches anything reserved is not used.
function placeChip(candidates, reserved, w, h) {
  for (const candidate of candidates) {
    const box = { x: candidate.x - w / 2 - 10, y: candidate.y - h / 2 - 10, w: w + 20, h: h + 20 };
    if (!reserved.some((other) => boxesOverlap(box, other))) {
      reserved.push(box);
      return candidate;
    }
  }
  return null;
}

function drawChip(ctx, at, leg, w) {
  const color = leg.affordable ? PALETTE.amber : PALETTE.red;
  ctx.save();
  roundRect(ctx, at.x - w / 2, at.y - CHIP_H / 2, w, CHIP_H, 4);
  ctx.fillStyle = 'rgba(8, 22, 39, 0.95)';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 15px ${FONT.mono}`;
  ctx.fillStyle = color;
  ctx.fillText(chipLabel(leg), at.x, at.y - 7);
  ctx.font = `600 11px ${FONT.mono}`;
  ctx.fillStyle = leg.affordable ? PALETTE.dim : color;
  ctx.fillText(chipArrival(leg), at.x, at.y + 9);
  ctx.restore();
}

// The plotted course, drawn between the ship and the labels so the chips can dodge every name.
export function drawRouteOverlay(ctx, world, legs, reserved) {
  ctx.save();
  for (const leg of legs) {
    const color = leg.affordable ? PALETTE.amber : PALETTE.red;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.setLineDash(leg.affordable ? [9, 6] : [5, 5]);
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(leg.from.x, leg.from.y);
    ctx.lineTo(leg.to.x, leg.to.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;

    arrowHead(ctx, leg.from, leg.to, 0.62, color);

    // The cost sits a short way off the middle of its own leg, perpendicular to it, in the first
    // spot that touches no body name, no distance label and no other chip. When no spot is free the
    // chip is left out: the panel beside the map already prices every leg.
    const nx = -(leg.to.y - leg.from.y);
    const ny = leg.to.x - leg.from.x;
    const len = Math.hypot(nx, ny) || 1;
    ctx.font = `700 15px ${FONT.mono}`;
    const width = Math.max(96, Math.ceil(Math.max(
      ctx.measureText(chipLabel(leg)).width,
      ctx.measureText(chipArrival(leg)).width,
    )) + 20);
    const candidates = [
      { t: 0.5, d: 16 }, { t: 0.5, d: -16 },
      { t: 0.5, d: 24 }, { t: 0.5, d: -24 },
      { t: 0.44, d: 20 }, { t: 0.56, d: -20 },
      { t: 0.44, d: -20 }, { t: 0.56, d: 20 },
    ].map(({ t, d }) => ({
      x: leg.from.x + (leg.to.x - leg.from.x) * t + (nx / len) * d,
      y: leg.from.y + (leg.to.y - leg.from.y) * t + (ny / len) * d,
    }));
    const spot = placeChip(candidates, reserved, width, CHIP_H);
    if (spot) drawChip(ctx, spot, leg, width);
  }
  ctx.restore();
}

export const ROUTE_PANEL = { x: LAYOUT.log.x, y: LAYOUT.log.y, w: LAYOUT.log.w, h: LAYOUT.log.h };

// The right-hand panel: every leg with its cost and projected arrival, the total, and the warning.
export function drawRoutePanel(ctx, legs, startFuel, totals) {
  const rect = ROUTE_PANEL;
  const x = rect.x + 16;
  const w = rect.w - 32;
  ctx.save();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 15px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.amber;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
  ctx.fillText('ROUTE PLAN', x, rect.y + 26);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.textAlign = 'right';
  ctx.font = `12px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`${legs.length} LEGS`, x + w, rect.y + 26);

  ctx.strokeStyle = 'rgba(32, 69, 106, 0.9)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, rect.y + 38);
  ctx.lineTo(x + w, rect.y + 38);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `700 13px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${legs[0].from.name.toUpperCase()} · ROUND TRIP`, x, rect.y + 56);
  ctx.font = `11px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(legs.slice(0, -1).map((leg) => leg.to.name.toUpperCase()).join(' → '), x, rect.y + 72);

  const top = rect.y + 88;
  const step = 60;
  legs.forEach((leg, i) => {
    const y = top + i * step;
    const color = leg.affordable ? PALETTE.text : PALETTE.red;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = leg.affordable ? PALETTE.amber : PALETTE.red;
    ctx.font = `700 12px ${FONT.mono}`;
    ctx.fillText(`${leg.index}`, x, y + 12);

    ctx.font = `700 15px ${FONT.ui}`;
    ctx.fillStyle = color;
    ctx.fillText(`${leg.from.name} → ${leg.to.name}`, x + 16, y + 12);

    ctx.font = `12px ${FONT.mono}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(`${leg.au.toFixed(1)} AU`, x + 16, y + 32);

    ctx.textAlign = 'right';
    ctx.fillStyle = leg.affordable ? PALETTE.text : PALETTE.red;
    ctx.font = `700 13px ${FONT.mono}`;
    ctx.fillText(`${leg.cost} FUEL`, x + w, y + 12);
    ctx.font = `12px ${FONT.mono}`;
    ctx.fillStyle = leg.affordable ? PALETTE.dim : PALETTE.red;
    ctx.fillText(leg.affordable ? `ARR ${leg.after}` : `SHORT ${-leg.after}`, x + w, y + 32);
    ctx.textAlign = 'left';

    ctx.strokeStyle = 'rgba(28, 58, 87, 0.8)';
    ctx.beginPath();
    ctx.moveTo(x, y + 46);
    ctx.lineTo(x + w, y + 46);
    ctx.stroke();
  });

  const totalY = top + legs.length * step + 6;
  ctx.textAlign = 'left';
  ctx.font = `600 12px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('TOTAL BURN', x, totalY + 10);
  ctx.textAlign = 'right';
  ctx.font = `700 17px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${totals.spent} FUEL`, x + w, totalY + 10);
  ctx.textAlign = 'left';
  ctx.font = `12px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`TANK ${startFuel} · ARRIVAL ${totals.arrival}`, x, totalY + 32);

  // The warning, in words, in red: the whole point of the screen.
  const warn = legs.find((leg) => !leg.affordable);
  if (warn) {
    const box = { x, y: totalY + 46, w, h: 58 };
    roundRect(ctx, box.x, box.y, box.w, box.h, 4);
    ctx.fillStyle = 'rgba(226, 87, 76, 0.12)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 14px ${FONT.mono}`;
    ctx.fillStyle = PALETTE.red;
    ctx.fillText(`LEG ${warn.index} UNAFFORDABLE`, box.x + 12, box.y + 20);
    ctx.font = `11px ${FONT.mono}`;
    ctx.fillStyle = '#f0a49d';
    ctx.fillText(`SHORT ${-warn.after} FUEL · BUY AT ${warn.from.name.toUpperCase()}`, box.x + 12, box.y + 40);
  }
  ctx.restore();
}
