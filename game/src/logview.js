// The discovery log screen: a narrow strip on the left that shows which bodies are charted, and the
// ship's record filling the rest of the frame — eleven dated finds, each with its body and value,
// under a header of running totals.

import { PALETTE, FONT, LAYOUT, BODIES } from './config.js';
import { roundRect } from './render.js';
import { bodyList } from './world.js';

const STRIP = { x: 20, y: 88, w: 184, h: 486 };
const PANEL = { x: 216, y: 88, w: 1048, h: 486 };

function panelBox(ctx, rect) {
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
}

// The narrow strip: the whole system at a glance, a survey mark on every body already logged.
export function drawSurveyStrip(ctx, world, charted) {
  const done = new Set(charted);
  ctx.save();
  panelBox(ctx, STRIP);
  // Everything the strip draws stays inside the strip: the two panels must never touch.
  ctx.save();
  roundRect(ctx, STRIP.x, STRIP.y, STRIP.w, STRIP.h, 8);
  ctx.clip();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 15px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.cyan;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
  ctx.fillText('SURVEYED', STRIP.x + 14, STRIP.y + 28);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.textAlign = 'right';
  ctx.font = `700 15px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${done.size} / ${BODIES.length}`, STRIP.x + STRIP.w - 14, STRIP.y + 28);

  ctx.strokeStyle = 'rgba(32, 69, 106, 0.9)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(STRIP.x + 14, STRIP.y + 42);
  ctx.lineTo(STRIP.x + STRIP.w - 14, STRIP.y + 42);
  ctx.stroke();

  // A miniature of the chart, drawn from the same 0..1 positions the big map uses.
  const box = { x: STRIP.x + 14, y: STRIP.y + 56, w: STRIP.w - 28, h: 176 };
  ctx.strokeStyle = 'rgba(29, 68, 99, 0.9)';
  for (const lane of world.lanes) {
    ctx.beginPath();
    ctx.moveTo(box.x + lane.from.pos.x * box.w, box.y + lane.from.pos.y * box.h);
    ctx.lineTo(box.x + lane.to.pos.x * box.w, box.y + lane.to.pos.y * box.h);
    ctx.stroke();
  }
  for (const body of bodyList(world)) {
    const x = box.x + body.pos.x * box.w;
    const y = box.y + body.pos.y * box.h;
    if (done.has(body.id)) {
      ctx.fillStyle = body.color;
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x, y, 7.4, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#3a6a92';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // The list: one line per body, a tick when it is logged, the distance when it is not. The tag is
  // measured first, the name gets the room that is left and shrinks to fit it, and a tag that still
  // will not fit is dropped rather than printed over the name.
  const listTop = box.y + box.h + 22;
  const right = STRIP.x + STRIP.w - 14;
  bodyList(world).forEach((body, i) => {
    const y = listTop + i * 28;
    const logged = done.has(body.id);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 14px ${FONT.mono}`;
    ctx.fillStyle = logged ? PALETTE.cyan : '#3f6a8c';
    ctx.fillText(logged ? '✓' : '·', STRIP.x + 16, y);

    const nameX = STRIP.x + 36;
    const tag = logged ? `${body.au.toFixed(1)} AU` : 'OPEN';
    ctx.font = `12px ${FONT.mono}`;
    const tagWidth = Math.ceil(ctx.measureText(tag).width);
    const room = right - tagWidth - 12 - nameX;
    let nameSize = 12;
    for (const size of [15, 14, 13, 12]) {
      ctx.font = `600 ${size}px ${FONT.ui}`;
      if (ctx.measureText(body.name).width <= room) {
        nameSize = size;
        break;
      }
    }
    ctx.font = `600 ${nameSize}px ${FONT.ui}`;
    const nameWidth = ctx.measureText(body.name).width;
    ctx.fillStyle = logged ? PALETTE.text : PALETTE.dim;
    ctx.fillText(body.name, nameX, y);

    if (nameWidth + 12 <= room) {
      ctx.textAlign = 'right';
      ctx.font = `12px ${FONT.mono}`;
      ctx.fillStyle = logged ? PALETTE.dim : '#3f6a8c';
      ctx.fillText(tag, right, y);
    }
  });
  ctx.restore();
  ctx.restore();
}

// The log itself: totals, a column head, and one row per find.
export function drawDiscoveryLog(ctx, state, entries, totals) {
  const x = PANEL.x;
  const w = PANEL.w;
  ctx.save();
  panelBox(ctx, PANEL);
  ctx.save();
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 8);
  ctx.clip();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 15px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.cyan;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2.4px';
  ctx.fillText('DISCOVERY LOG', x + 26, PANEL.y + 32);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.font = `13px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('KEPLER-442 · DAY 1 · 04 DEC 2026 · KESTREL', x + 26, PANEL.y + 54);

  // Running totals, the reason to keep flying.
  const stats = [
    ['BODIES SURVEYED', `${totals.bodies} / ${BODIES.length}`, PALETTE.text],
    ['CELLS IN HOLD', `${state.cells.value} / ${state.cells.max}`, PALETTE.cyan],
    ['CREDITS EARNED', totals.credits.toLocaleString('en-US'), PALETTE.amber],
  ];
  stats.forEach((stat, i) => {
    const sx = x + w - 26 - (stats.length - i) * 210;
    ctx.textAlign = 'left';
    ctx.font = `600 11px ${FONT.mono}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(stat[0], sx, PANEL.y + 32);
    ctx.font = `700 28px ${FONT.mono}`;
    ctx.fillStyle = stat[2];
    ctx.fillText(stat[1], sx, PANEL.y + 62);
  });

  ctx.strokeStyle = 'rgba(32, 69, 106, 0.9)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 26, PANEL.y + 78);
  ctx.lineTo(x + w - 26, PANEL.y + 78);
  ctx.stroke();

  const head = PANEL.y + 100;
  ctx.font = `600 11px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.faint;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '1.6px';
  ctx.fillText('TIME', x + 26, head);
  ctx.fillText('BODY', x + 118, head);
  ctx.fillText('FINDING', x + 344, head);
  ctx.textAlign = 'right';
  ctx.fillText('VALUE', x + w - 26, head);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  const top = PANEL.y + 116;
  const step = 31;

  entries.forEach((entry, i) => {
    const y = top + i * step;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.022)';
      ctx.fillRect(x + 18, y, w - 36, step);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 15px ${FONT.mono}`;
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText(entry.time, x + 26, y + step / 2);

    ctx.font = `700 17px ${FONT.ui}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(entry.body, x + 118, y + step / 2);

    ctx.font = `16px ${FONT.ui}`;
    ctx.fillStyle = '#a7bccf';
    ctx.fillText(entry.find, x + 344, y + step / 2);

    ctx.textAlign = 'right';
    ctx.font = `700 16px ${FONT.mono}`;
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText(entry.value.toLocaleString('en-US'), x + w - 58, y + step / 2);
    ctx.textAlign = 'left';
    ctx.font = `600 11px ${FONT.mono}`;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText('CR', x + w - 46, y + step / 2);

    ctx.strokeStyle = 'rgba(28, 58, 87, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 26, y + step);
    ctx.lineTo(x + w - 26, y + step);
    ctx.stroke();
  });

  ctx.textAlign = 'left';
  ctx.font = `12px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`${entries.length} ENTRIES · THE SHIP'S OWN RECORD`, x + 26, PANEL.y + PANEL.h - 16);
  ctx.restore();
  ctx.restore();
}

export const LOG_PANELS = { strip: STRIP, panel: PANEL, layout: LAYOUT };
