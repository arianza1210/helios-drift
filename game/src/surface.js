// The surface screen: the Kestrel's rover down on Aurelia. A horizon with three layers of terrain,
// a scan cone sweeping onto a glowing sample, the rover itself, the ship waiting in the sky, and a
// strip along the bottom that names the world, its gravity and what the sample is worth.

import { PALETTE, FONT, LAYOUT, SURFACE } from './config.js';
import { roundRect, haloText } from './render.js';
import { makeRng } from './rng.js';

const MAP = LAYOUT.map;

// A ridge is a sine stack, so the terrain is the same on every run without storing a height map.
function ridgePoints(base, amp, phase) {
  const points = [];
  const steps = 32;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    points.push({
      x: MAP.x + t * MAP.w,
      y: base
        + Math.sin(t * 5.3 + phase) * amp
        + Math.sin(t * 11.7 + phase * 2.3) * amp * 0.42
        + Math.sin(t * 23.1 + phase * 0.7) * amp * 0.16,
    });
  }
  return points;
}

function fillRidge(ctx, points, bottom, color) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, bottom);
  for (const point of points) ctx.lineTo(point.x, point.y);
  ctx.lineTo(points[points.length - 1].x, bottom);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawSky(ctx, rng) {
  const sky = ctx.createLinearGradient(0, MAP.y, 0, SURFACE.horizon);
  sky.addColorStop(0, '#050e1c');
  sky.addColorStop(0.4, '#0a1e31');
  sky.addColorStop(0.75, '#1b3547');
  sky.addColorStop(1, '#4a4133');
  ctx.fillStyle = sky;
  ctx.fillRect(MAP.x, MAP.y, MAP.w, SURFACE.horizon - MAP.y);

  // A warm haze where the sky meets the ground.
  const haze = ctx.createRadialGradient(700, SURFACE.horizon, 10, 700, SURFACE.horizon, 430);
  haze.addColorStop(0, 'rgba(242, 181, 68, 0.22)');
  haze.addColorStop(0.5, 'rgba(242, 181, 68, 0.07)');
  haze.addColorStop(1, 'rgba(242, 181, 68, 0)');
  ctx.fillStyle = haze;
  ctx.fillRect(MAP.x, SURFACE.horizon - 260, MAP.w, 300);

  for (let i = 0; i < 80; i += 1) {
    const x = MAP.x + rng.next() * MAP.w;
    const y = MAP.y + rng.next() * (SURFACE.horizon - MAP.y - 40);
    const fade = 1 - (y - MAP.y) / (SURFACE.horizon - MAP.y);
    ctx.globalAlpha = 0.15 + fade * 0.55 * rng.next();
    ctx.fillStyle = rng.pick(['#dbe7f2', '#bfe6ff', '#ffe8bb']);
    ctx.beginPath();
    ctx.arc(x, y, rng.float(0.5, 1.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// The moon Aurelia rises against: a pale disc with a shadowed limb, so the sky reads as a place.
function drawMoon(ctx) {
  const { x, y, r } = SURFACE.moon;
  const glow = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2.4);
  glow.addColorStop(0, 'rgba(207, 217, 234, 0.22)');
  glow.addColorStop(1, 'rgba(207, 217, 234, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();

  const disc = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.2, x, y, r);
  disc.addColorStop(0, '#e7edf7');
  disc.addColorStop(0.7, '#c3cede');
  disc.addColorStop(1, '#8d9cb1');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(120, 134, 156, 0.55)';
  for (const crater of [[-11, -8, 7], [7, 5, 5], [-4, 12, 3.4], [14, -12, 4]]) {
    ctx.beginPath();
    ctx.arc(x + crater[0], y + crater[1], crater[2], 0, Math.PI * 2);
    ctx.fill();
  }

  haloText(ctx, 'NACRE · 2.3 AU', x, y + r + 16, `13px ${FONT.mono}`, PALETTE.dim, 'center', 3);
}

// The Kestrel, still in orbit, small against the sky but unmistakably the same dart.
function drawOrbitingShip(ctx) {
  const { x, y } = SURFACE.ship;
  ctx.save();
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 46);
  glow.addColorStop(0, 'rgba(111, 227, 208, 0.22)');
  glow.addColorStop(1, 'rgba(111, 227, 208, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 46, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);
  ctx.rotate(-0.22);
  ctx.beginPath();
  ctx.moveTo(19, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fillStyle = PALETTE.text;
  ctx.fill();
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-8, -3.5);
  ctx.lineTo(-26, 0);
  ctx.lineTo(-8, 3.5);
  ctx.closePath();
  ctx.fillStyle = 'rgba(242, 181, 68, 0.9)';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(111, 227, 208, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 24, y - 14);
  ctx.lineTo(x + 54, y - 26);
  ctx.stroke();
  haloText(ctx, 'KESTREL · HOLDING ORBIT', x + 58, y - 28, `11px ${FONT.mono}`, PALETTE.dim, 'left', 3);
  ctx.restore();
}

// The scan: a translucent wedge from the dish to the sample, its front arc right on the crystal.
function drawScanCone(ctx) {
  const apex = { x: SURFACE.rover.x - 6, y: SURFACE.rover.y - 46 };
  const target = SURFACE.crystal;
  const angle = Math.atan2(target.y - apex.y, target.x - apex.x);
  const half = 0.14;
  const reach = 300;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(apex.x, apex.y);
  ctx.arc(apex.x, apex.y, reach, angle - half, angle + half);
  ctx.closePath();
  ctx.fillStyle = 'rgba(111, 227, 208, 0.10)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(111, 227, 208, 0.30)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(111, 227, 208, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(apex.x, apex.y, reach, angle - half, angle + half);
  ctx.stroke();

  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = 'rgba(111, 227, 208, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(apex.x, apex.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.restore();

  // The scan readout sits above the cone, clear of the rover's wheels, the sample card and the strip.
  haloText(ctx, 'SCANNING · 78%', 474, 386, `600 15px ${FONT.mono}`, PALETTE.cyan, 'center', 4);
}

// The rover: four wheels, a chassis, a dish on a mast, and a survey lamp that is doing the scanning.
function drawRover(ctx) {
  const { x, y } = SURFACE.rover;
  ctx.save();

  ctx.fillStyle = 'rgba(3, 9, 17, 0.55)';
  ctx.beginPath();
  ctx.ellipse(x, y + 20, 44, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const dx of [-26, -9, 9, 26]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + 14, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = '#08131f';
    ctx.fill();
    ctx.strokeStyle = '#2c5474';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + dx, y + 14, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#16324b';
    ctx.fill();
  }

  roundRect(ctx, x - 34, y - 18, 68, 26, 5);
  ctx.fillStyle = '#1b3145';
  ctx.fill();
  ctx.strokeStyle = '#3a6a92';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = PALETTE.amber;
  for (const dx of [-20, -10, 0, 10, 20]) {
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x + dx - 2, y - 12, 5, 6);
  }
  ctx.globalAlpha = 1;

  // Mast and dish.
  ctx.strokeStyle = '#3a6a92';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 18);
  ctx.lineTo(x - 6, y - 46);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - 6, y - 50, 8, Math.PI * 1.15, Math.PI * 1.85);
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.fillStyle = PALETTE.cyan;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(x - 6, y - 46, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The sample: a faceted crystal with a glow that is the brightest thing on the ground.
function drawCrystal(ctx) {
  const { x, y } = SURFACE.crystal;
  ctx.save();

  const glow = ctx.createRadialGradient(x, y - 16, 0, x, y - 16, 128);
  glow.addColorStop(0, 'rgba(159, 243, 230, 0.62)');
  glow.addColorStop(0.4, 'rgba(111, 227, 208, 0.26)');
  glow.addColorStop(1, 'rgba(111, 227, 208, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 128, y - 148, 256, 240);

  ctx.fillStyle = 'rgba(3, 9, 17, 0.55)';
  ctx.beginPath();
  ctx.ellipse(x, y + 20, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const facets = [
    [0, -48, 17, -17, 12, 13],
    [0, -48, -17, -17, -12, 13],
    [17, -17, 12, 13, 0, 18],
    [-17, -17, -12, 13, 0, 18],
  ];
  const shades = ['#b8f7ec', '#6fe3d0', '#4fc0b2', '#8ceadc'];
  facets.forEach((f, i) => {
    ctx.beginPath();
    ctx.moveTo(x + f[0], y + f[1]);
    ctx.lineTo(x + f[2], y + f[3]);
    ctx.lineTo(x + f[4], y + f[5]);
    ctx.closePath();
    ctx.fillStyle = shades[i];
    ctx.fill();
    ctx.strokeStyle = 'rgba(219, 231, 242, 0.75)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.beginPath();
  ctx.moveTo(x, y - 46);
  ctx.lineTo(x, y + 15);
  ctx.stroke();

  // Rising sparks, fixed positions so the frame is deterministic.
  for (const spark of [[-24, -62, 2.2], [16, -74, 2.6], [30, -52, 1.8], [-6, -86, 2.0]]) {
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#d8fff8';
    ctx.beginPath();
    ctx.arc(x + spark[0], y + spark[1], spark[2], 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// A small card beside the crystal: what it is and what the hold will be worth.
function drawSampleCard(ctx) {
  const { x, y } = SURFACE.crystal;
  const box = { x: x - 92, y: y - 152, w: 232, h: 50 };
  ctx.save();
  // A short leader down to the crystal, so the card is not just floating above it.
  ctx.strokeStyle = 'rgba(111, 227, 208, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 8, box.y + box.h);
  ctx.lineTo(x + 4, y - 52);
  ctx.stroke();

  roundRect(ctx, box.x, box.y, box.w, box.h, 5);
  ctx.fillStyle = 'rgba(8, 22, 39, 0.94)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `600 11px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('SAMPLE SECURED', box.x + 12, box.y + 16);
  ctx.font = `700 16px ${FONT.ui}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(SURFACE.sample, box.x + 12, box.y + 34);
  ctx.textAlign = 'right';
  ctx.font = `700 16px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(`${SURFACE.sampleValue.toLocaleString('en-US')} CR`, box.x + box.w - 12, box.y + 34);
  ctx.restore();
}

// The strip along the bottom of the viewport: body, gravity, sample value, and the O₂ falling away.
// The strip along the bottom of the viewport. Every column is measured before it is drawn, so two
// strings can never land on each other: the widest value in each cell sets that column's width, and
// whatever space is left over is shared out as breathing room.
function drawSurfaceStrip(ctx, state) {
  const box = { x: MAP.x + 14, y: MAP.y + MAP.h - 74, w: MAP.w - 28, h: 62 };
  const pad = 16;
  const cells = [
    { label: 'BODY', value: SURFACE.bodyName, color: PALETTE.text },
    { label: 'GRAVITY', value: SURFACE.gravity, color: PALETTE.text },
    { label: 'SAMPLE', value: SURFACE.sample, color: PALETTE.text },
    { label: 'VALUE', value: `${SURFACE.sampleValue.toLocaleString('en-US')} CR`, color: PALETTE.amber },
    { label: 'O2 RATE', value: `${state.o2.value}% ▼ 2/MIN`, color: PALETTE.red },
  ];

  ctx.save();
  // Largest value size whose columns, plus their own padding, still fit inside the strip.
  const sizes = [19, 18, 17, 16, 15, 14, 13];
  let valueSize = sizes[sizes.length - 1];
  let widths = [];
  for (const size of sizes) {
    ctx.font = `700 ${size}px ${FONT.mono}`;
    widths = cells.map((cell) => Math.ceil(ctx.measureText(cell.value).width) + pad * 2);
    if (widths.reduce((sum, w) => sum + w, 0) <= box.w) {
      valueSize = size;
      break;
    }
  }
  const spare = Math.max(0, box.w - widths.reduce((sum, w) => sum + w, 0));
  const slack = spare / cells.length;

  roundRect(ctx, box.x, box.y, box.w, box.h, 6);
  ctx.fillStyle = 'rgba(6, 17, 31, 0.92)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();

  let cursor = box.x;
  cells.forEach((cell, i) => {
    const width = widths[i] + slack;
    if (i > 0) {
      ctx.strokeStyle = 'rgba(32, 69, 106, 0.9)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cursor, box.y + 12);
      ctx.lineTo(cursor, box.y + box.h - 12);
      ctx.stroke();
    }
    const x = cursor + pad;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `600 11px ${FONT.mono}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(cell.label, x, box.y + 18);
    ctx.font = `700 ${valueSize}px ${FONT.mono}`;
    ctx.fillStyle = cell.color;
    ctx.fillText(cell.value, x, box.y + 40);
    cursor += width;
  });
  ctx.restore();
}

// The whole surface frame, inside the map rectangle the other screens use.
export function drawSurfaceScene(ctx, world) {
  const rng = makeRng(world.seed * 7919 + 13);
  ctx.save();
  ctx.beginPath();
  ctx.rect(MAP.x, MAP.y, MAP.w, MAP.h);
  ctx.clip();

  drawSky(ctx, rng);
  drawMoon(ctx);
  drawOrbitingShip(ctx);

  fillRidge(ctx, ridgePoints(298, 16, 1.1), MAP.y + MAP.h, '#17314a');
  fillRidge(ctx, ridgePoints(340, 12, 2.7), MAP.y + MAP.h, '#102639');

  const ground = ctx.createLinearGradient(0, 384, 0, MAP.y + MAP.h);
  ground.addColorStop(0, '#0d1f2f');
  ground.addColorStop(1, '#06101c');
  ctx.fillStyle = ground;
  ctx.fillRect(MAP.x, 384, MAP.w, MAP.y + MAP.h - 384);

  fillRidge(ctx, ridgePoints(396, 9, 4.2), MAP.y + MAP.h, '#0a1a28');

  // Pebbles and boulders: the ground needs a grain, or it reads as a flat panel. The big rocks are
  // dark on top and lit at the foot, so the foreground has depth without a lighting model.
  for (let i = 0; i < 260; i += 1) {
    const x = MAP.x + rng.next() * MAP.w;
    const y = 400 + rng.next() * (MAP.y + MAP.h - 412);
    const scale = 1 + (y - 400) / 90;
    ctx.globalAlpha = 0.12 + rng.next() * 0.34;
    ctx.fillStyle = rng.pick(['#5b7f9e', '#2c5474', '#8aa2b8', '#1d3a52']);
    ctx.beginPath();
    ctx.ellipse(x, y, rng.float(1, 3.4) * scale, rng.float(0.7, 1.7) * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const rock of [[336, 470, 9], [560, 512, 12], [806, 468, 7], [452, 530, 14], [620, 544, 10]]) {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#132a3d';
    ctx.beginPath();
    ctx.ellipse(rock[0], rock[1], rock[2] * 1.6, rock[2], 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(91, 127, 158, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(rock[0], rock[1], rock[2] * 1.6, rock[2], 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  drawScanCone(ctx);
  drawCrystal(ctx);
  drawRover(ctx);
  drawSampleCard(ctx);
  drawSurfaceStrip(ctx, world.state);

  ctx.restore();
}
