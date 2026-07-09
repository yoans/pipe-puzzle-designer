/**
 * Wall backdrop and pipe rendering — continuous strokes, no boxy gap widgets.
 */

import { GAP_LENGTH_PX, GAP_SIZE_NAMES } from './engine.js';

export function renderWallLayer(parts, scenario) {
  const wall = scenario.wall;
  if (!wall) return;

  const bay = wall.bay;
  const surface = wall.surface || 'drywall';
  const studStep = wall.studSpacing || 72;

  parts.push(`
    <rect class="wall-panel wall-${surface}"
      x="${bay.x}" y="${bay.y}" width="${bay.w}" height="${bay.h}" rx="4"/>
  `);

  for (let sx = bay.x + studStep; sx < bay.x + bay.w - 8; sx += studStep) {
    parts.push(
      `<line class="wall-stud" x1="${sx}" y1="${bay.y}" x2="${sx}" y2="${bay.y + bay.h}"/>`,
    );
  }

  if (wall.plateTop !== false) {
    parts.push(
      `<rect class="wall-plate" x="${bay.x}" y="${bay.y}" width="${bay.w}" height="6" rx="1"/>`,
    );
  }

  const floorY = bay.y + bay.h;
  parts.push(
    `<line class="wall-floor" x1="${bay.x - 6}" y1="${floorY}" x2="${bay.x + bay.w + 6}" y2="${floorY}"/>`,
  );

  parts.push(`
    <rect class="wall-header-bg" x="${bay.x}" y="${bay.y - 28}" width="${bay.w}" height="24" rx="4"/>
    <text class="wall-header-title" x="${bay.x + 8}" y="${bay.y - 11}">${wall.title}</text>
  `);

  if (wall.location) {
    parts.push(
      `<text class="wall-header-sub" x="${bay.x + bay.w - 8}" y="${bay.y - 11}" text-anchor="end">${wall.location}</text>`,
    );
  }

  parts.push(`
    <rect class="stud-bay-outline" x="${bay.x}" y="${bay.y}" width="${bay.w}" height="${bay.h}" rx="4"/>
  `);
}

/** Gap span along the pipe axis; length encodes required piece size. */
export function slotDimensions(a, b, socketDef = {}) {
  const horizontal = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
  const gapSize = socketDef.gapSize || 'medium';
  const span = GAP_LENGTH_PX[gapSize] || GAP_LENGTH_PX.medium;
  const cross = 28;
  if (horizontal) {
    return { w: span, h: cross, horizontal: true, gapSize };
  }
  return { w: cross, h: span, horizontal: false, gapSize };
}

export function pipeBreakHalfGap(a, b, socketDef = {}) {
  const { w, h } = slotDimensions(a, b, socketDef);
  const axis = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y) ? w : h;
  const full = Math.hypot(b.x - a.x, b.y - a.y);
  // Permanent stubs end at the gap mouth; leave room for the piece size
  const stub = Math.max(18, (full - axis) / 2);
  return Math.min(stub, full / 2 - 10);
}

export function gapSizeLabel(socketDef) {
  if (!socketDef) return '';
  if (socketDef.requiredColor) {
    const c = socketDef.requiredColor;
    return c.charAt(0).toUpperCase() + c.slice(1);
  }
  if (!socketDef.gapSize) return '';
  return GAP_SIZE_NAMES[socketDef.gapSize] || socketDef.gapSize;
}

function unit(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return { ux: dx / len, uy: dy / len, len, dx, dy };
}

/**
 * Movable gap as a continuous pipe stroke (follows diagonal).
 * Empty = faint dotted; filled = distinct removable piece (not fixed PVC).
 * Caps sit on the mouth of each permanent stub.
 */
export function renderGapPipe(parts, a, b, opts = {}) {
  const {
    socketDef,
    filled,
    flowing,
    fromFlow = false,
    toFlow = false,
    socketId,
    caps = { from: false, to: false },
    sizeLabel = '',
    spillFrom = false,
    spillTo = false,
    floorY = 720,
  } = opts;

  const { ux, uy, len } = unit(a, b);
  const half = Math.max(pipeBreakHalfGap(a, b, socketDef), 16);
  // Mouth of permanent pipe (where the stub ends / gap begins)
  const g0x = a.x + ux * half;
  const g0y = a.y + uy * half;
  const g1x = b.x - ux * half;
  const g1y = b.y - uy * half;

  // Removable piece sits in the open span, slightly inset so stub mouths stay visible
  const seat = filled ? 2 : 0;
  const p0x = g0x + ux * seat;
  const p0y = g0y + uy * seat;
  const p1x = g1x - ux * seat;
  const p1y = g1y - uy * seat;

  const stubA = flowing || fromFlow;
  const stubB = flowing || toFlow;
  parts.push(
    `<line class="pipe-fixed-run${stubA ? ' flow' : ''}" x1="${a.x}" y1="${a.y}" x2="${g0x}" y2="${g0y}"/>`,
  );
  parts.push(
    `<line class="pipe-fixed-run${stubB ? ' flow' : ''}" x1="${g1x}" y1="${g1y}" x2="${b.x}" y2="${b.y}"/>`,
  );

  const gapCls = [
    'pipe-gap',
    filled ? 'pipe-gap-filled' : 'pipe-gap-empty',
    flowing ? 'flow' : '',
    caps.from || caps.to ? 'capped' : '',
    opts.wireColor ? `wire-${opts.wireColor}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  // Pipe toggle = middle only; leave stub mouths free for caps
  const gapLen = Math.hypot(p1x - p0x, p1y - p0y);
  const inset = Math.min(Math.max(gapLen * 0.3, 16), Math.max(gapLen / 2 - 8, 8));
  const h0x = p0x + ux * inset;
  const h0y = p0y + uy * inset;
  const h1x = p1x - ux * inset;
  const h1y = p1y - uy * inset;

  parts.push(`<g class="gap-group${filled ? ' filled' : ''}">`);
  if (filled) {
    // Coupler rings at each end — reads as a snap-in piece, not fixed PVC
    const px = -uy;
    const py = ux;
    parts.push(
      `<line class="pipe-coupler" x1="${p0x - px * 9}" y1="${p0y - py * 9}" x2="${p0x + px * 9}" y2="${p0y + py * 9}"/>`,
    );
    parts.push(
      `<line class="pipe-coupler" x1="${p1x - px * 9}" y1="${p1y - py * 9}" x2="${p1x + px * 9}" y2="${p1y + py * 9}"/>`,
    );
  }
  parts.push(
    `<line class="${gapCls}" x1="${p0x}" y1="${p0y}" x2="${p1x}" y2="${p1y}"/>`,
  );
  if (filled && !flowing) {
    parts.push(
      `<line class="pipe-gap-dash" x1="${p0x}" y1="${p0y}" x2="${p1x}" y2="${p1y}"/>`,
    );
  }
  parts.push(
    `<line class="hit-gap" data-socket="${socketId}" x1="${h0x}" y1="${h0y}" x2="${h1x}" y2="${h1y}"/>`,
  );
  parts.push('</g>');

  // Caps exactly on the permanent-pipe mouths (drawn last for click priority)
  renderEndCap(parts, g0x, g0y, ux, uy, socketId, 'from', caps.from, stubA);
  renderEndCap(parts, g1x, g1y, -ux, -uy, socketId, 'to', caps.to, stubB);

  if (spillFrom) renderGapSpill(parts, g0x, g0y, floorY);
  if (spillTo) renderGapSpill(parts, g1x, g1y, floorY);

  if (!filled && !caps.from && !caps.to && sizeLabel && len > 40) {
    const mx = (g0x + g1x) / 2;
    const my = (g0y + g1y) / 2;
    const nx = -uy * 14;
    const ny = ux * 14;
    parts.push(
      `<text class="gap-size-hint" x="${mx + nx}" y="${my + ny}" text-anchor="middle">${sizeLabel}</text>`,
    );
  }
}

/** Cap crossbar on the stub mouth; large invisible hit disc for easy clicks. */
function renderEndCap(parts, x, y, ux, uy, socketId, which, on, flowing) {
  const px = -uy;
  const py = ux;
  const half = on ? 13 : 11;
  const cls = on ? 'end-cap on' : 'end-cap off';
  // Nudge hit target slightly off the pipe axis so gap middle stays free
  const hx = -ux * 2;
  const hy = -uy * 2;
  parts.push(`
    <g class="${cls}${flowing && on ? ' flow' : ''}" data-cap="${socketId}" data-cap-end="${which}" transform="translate(${x}, ${y})">
      <circle class="end-cap-hit" cx="${hx}" cy="${hy}" r="20"/>
      <line class="end-cap-bar" x1="${-px * half}" y1="${-py * half}" x2="${px * half}" y2="${py * half}"/>
      <text class="end-cap-label" y="22" text-anchor="middle">cap</text>
    </g>
  `);
}

function renderGapSpill(parts, x, y, floorY) {
  const dropTo = Math.min(Math.max(floorY - y - 8, 36), 80);
  parts.push(`
    <g class="spill-fx" transform="translate(${x}, ${y})" pointer-events="none">
      <circle class="spill-halo" cx="0" cy="0" r="12"/>
      <line class="spill-stream" x1="0" y1="2" x2="0" y2="${dropTo}" />
      <circle class="spill-drop spill-drop-1" cx="0" cy="6" r="4"/>
      <circle class="spill-drop spill-drop-2" cx="-3" cy="6" r="3"/>
      <circle class="spill-drop spill-drop-3" cx="3" cy="6" r="2.5"/>
      <ellipse class="spill-puddle" cx="0" cy="${dropTo + 4}" rx="12" ry="4"/>
    </g>
  `);
}

export function renderPipeSegment(parts, a, b, opts = {}) {
  const { breakGap } = opts;
  if (breakGap) return; // gaps drawn via renderGapPipe
  parts.push(pipeLine(a.x, a.y, b.x, b.y, opts));
}

function pipeLine(x1, y1, x2, y2, opts) {
  const { flowing, conduit } = opts;
  const cls = [
    conduit ? 'pipe-conduit' : 'pipe-pvc',
    'pipe-fixed-run',
    flowing ? 'flow' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
}
