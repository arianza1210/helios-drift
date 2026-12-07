// The HUD: the title bar with the system time, the four resource readouts with their bars, and the
// six-line survey log. Numbers are sized for a 768x480 contact sheet, not for a browser window.

import { PALETTE, FONT, LAYOUT, BODIES } from './config.js';
import { roundRect } from './render.js';

const PAD = 16;

function panel(ctx, rect) {
  ctx.save();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function bar(ctx, x, y, w, ratio, color) {
  const h = 7;
  ctx.save();
  roundRect(ctx, x, y, w, h, 3.5);
  ctx.fillStyle = '#0a2036';
  ctx.fill();
  ctx.strokeStyle = 'rgba(32, 69, 106, 0.9)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const filled = Math.max(2, Math.round(w * Math.min(1, Math.max(0, ratio))));
  roundRect(ctx, x, y, filled, h, 3.5);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawTopBar(ctx, state) {
  const rect = LAYOUT.topBar;
  ctx.save();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 34px ${FONT.serif}`;
  ctx.fillStyle = PALETTE.text;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '1.5px';
  ctx.fillText('HELIOS DRIFT', 24, 46);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  ctx.font = `600 14px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.cyan;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2.5px';
  ctx.fillText('KESTREL · STAR SURVEY · KEPLER-442', 26, 68);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  // System time and the survey date, right aligned as one block.
  const right = rect.x + rect.w - 4;
  ctx.textAlign = 'right';
  ctx.font = `600 15px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('SYSTEM TIME', right, 30);
  ctx.font = `700 36px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.amber;
  ctx.fillText(state.clock, right, 62);
  ctx.font = `700 20px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(state.date, right, 86);

  // A hairline under the bar, with the sector tag sitting on it.
  ctx.strokeStyle = 'rgba(32, 69, 106, 0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(rect.x, 82);
  ctx.lineTo(rect.x + rect.w, 82);
  ctx.stroke();
  ctx.restore();
}

function resourceBlock(ctx, x, y, w, label, value, max, color, suffix) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.font = `600 14px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
  ctx.fillText(label, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  ctx.font = `700 38px ${FONT.mono}`;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y + 36);
  const valueWidth = ctx.measureText(value).width;

  ctx.font = `600 15px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(suffix, x + valueWidth + 8, y + 36);

  bar(ctx, x, y + 48, w, Number.parseFloat(value.replace(/,/g, '')) / max, color);
  ctx.restore();
}

export function drawResourcePanel(ctx, state) {
  const rect = LAYOUT.resources;
  panel(ctx, rect);

  const x = rect.x + PAD;
  const w = rect.w - PAD * 2;

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 15px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.cyan;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
  ctx.fillText('KESTREL', x, rect.y + 26);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.font = `12px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('SURVEY VESSEL · CLASS II', x, rect.y + 46);
  ctx.strokeStyle = 'rgba(32, 69, 106, 0.9)';
  ctx.beginPath();
  ctx.moveTo(x, rect.y + 58);
  ctx.lineTo(x + w, rect.y + 58);
  ctx.stroke();
  ctx.restore();

  resourceBlock(ctx, x, rect.y + 92, w, 'FUEL', `${state.fuel.value}`, 100, PALETTE.amber, `/ ${state.fuel.max}`);
  const o2Color = state.o2.warn ? PALETTE.red : PALETTE.cyan;
  resourceBlock(ctx, x, rect.y + 186, w, 'O2', `${state.o2.value}`, 100, o2Color, `/ ${state.o2.max}`);
  if (state.o2.warn) {
    // The drain is the point of the surface screen, so it is said in words as well as in colour.
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `700 13px ${FONT.mono}`;
    ctx.fillStyle = PALETTE.red;
    ctx.fillText('▼ 2 / MIN', x + w, rect.y + 186);
    ctx.restore();
  }
  resourceBlock(ctx, x, rect.y + 280, w, 'CELLS', `${state.cells.value}`, 8, PALETTE.cyan, `/ ${state.cells.max}`);
  resourceBlock(ctx, x, rect.y + 374, w, 'CREDITS', state.credits.toLocaleString('en-US'), 2000, PALETTE.text, 'cr');

  // How much of the system is on the chart: one pip per body, lit once it is logged.
  const chartY = rect.y + 459;
  ctx.save();
  ctx.strokeStyle = 'rgba(32, 69, 106, 0.9)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, rect.y + 442);
  ctx.lineTo(x + w, rect.y + 442);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 13px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '1.5px';
  ctx.fillText('SYSTEM CHARTED', x, chartY);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText(`${state.charted.length} / ${BODIES.length}`, x + w, chartY);

  const pip = 8;
  const pipGap = 4;
  for (let i = 0; i < BODIES.length; i += 1) {
    const px = x + i * (pip + pipGap);
    roundRect(ctx, px, chartY + 7, pip, pip, 2);
    ctx.fillStyle = i < state.charted.length ? PALETTE.cyan : '#143050';
    ctx.fill();
  }
  ctx.restore();
}

export function drawLogPanel(ctx, state) {
  const rect = LAYOUT.log;
  panel(ctx, rect);

  const x = rect.x + PAD;
  const w = rect.w - PAD * 2;

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 15px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.cyan;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
  ctx.fillText('SURVEY LOG', x, rect.y + 26);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.textAlign = 'right';
  ctx.font = `12px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(`${state.log.length} ENTRIES`, x + w, rect.y + 26);
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(32, 69, 106, 0.9)';
  ctx.beginPath();
  ctx.moveTo(x, rect.y + 38);
  ctx.lineTo(x + w, rect.y + 38);
  ctx.stroke();
  ctx.restore();

  const top = rect.y + 58;
  const step = 68;

  state.log.forEach((entry, i) => {
    const y = top + i * step;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.font = `700 15px ${FONT.mono}`;
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText(entry.time, x, y + 16);

    ctx.font = `700 19px ${FONT.ui}`;
    ctx.fillStyle = PALETTE.text;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0.6px';
    ctx.fillText(entry.body.toUpperCase(), x + 72, y + 16);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

    ctx.font = `17px ${FONT.ui}`;
    ctx.fillStyle = '#a7bccf';
    ctx.fillText(entry.text, x, y + 38);

    if (i < state.log.length - 1) {
      ctx.strokeStyle = 'rgba(28, 58, 87, 0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + 52);
      ctx.lineTo(x + w, y + 52);
      ctx.stroke();
    }
    ctx.restore();
  });
}

export function drawFooter(ctx) {
  const rect = LAYOUT.footer;
  ctx.save();
  ctx.strokeStyle = 'rgba(32, 69, 106, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(rect.x, rect.y);
  ctx.lineTo(rect.x + rect.w, rect.y);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `15px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('◀ ▶  SELECT BODY', rect.x + 4, rect.y + 30);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('J', rect.x + 208, rect.y + 30);
  ctx.font = `15px ${FONT.mono}`;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('JUMP', rect.x + 222, rect.y + 30);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('S', rect.x + 288, rect.y + 30);
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('SCAN', rect.x + 302, rect.y + 30);
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText('M', rect.x + 366, rect.y + 30);
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('ROUTE', rect.x + 380, rect.y + 30);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.faint;
  ctx.fillText('HELIOS DRIFT · A MAKE.FUN ENTRY', rect.x + rect.w - 4, rect.y + 30);
  ctx.restore();
}
