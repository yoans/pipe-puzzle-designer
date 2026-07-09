import {
  renderWallLayer,
  renderPipeSegment,
  renderGapPipe,
  gapSizeLabel,
} from './lib/wall.js';
import { GRID } from './graph.js';

function renderValve(parts, a, b, edgeId, valveState, flowing, electrical) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const closed = valveState[edgeId] === 'closed';
  const cls = closed ? 'valve closed' : flowing ? 'valve open flowing' : 'valve open';
  const handle = closed
    ? '<line class="valve-handle" x1="0" y1="-7" x2="0" y2="7"/>'
    : '<line class="valve-handle" x1="-7" y1="0" x2="7" y2="0"/>';
  const label = electrical
    ? (closed ? 'off' : 'on')
    : (closed ? 'closed' : 'open');
  parts.push(`
    <g class="${cls}${electrical ? ' switch' : ''}" transform="translate(${mx}, ${my})" data-valve="${edgeId}">
      <circle class="valve-hit" r="16"/>
      <circle class="valve-body" r="10"/>
      ${handle}
      <text class="valve-label" y="22" text-anchor="middle">${label}</text>
    </g>
  `);
}

function renderSpill(parts, node, floorY) {
  const dropTo = Math.min(Math.max(floorY - node.y - 8, 40), 90);
  parts.push(`
    <g class="spill-fx" transform="translate(${node.x}, ${node.y})" pointer-events="none">
      <circle class="spill-halo" cx="0" cy="0" r="16"/>
      <line class="spill-stream" x1="0" y1="4" x2="0" y2="${dropTo}" />
      <circle class="spill-drop spill-drop-1" cx="0" cy="8" r="4.5"/>
      <circle class="spill-drop spill-drop-2" cx="-3" cy="8" r="3.5"/>
      <circle class="spill-drop spill-drop-3" cx="3" cy="8" r="3"/>
      <ellipse class="spill-puddle" cx="0" cy="${dropTo + 5}" rx="16" ry="5"/>
    </g>
  `);
}

export function render(svg, course, opts) {
  const {
    socketState,
    result,
    selectedEdge,
    previewPts,
    showGrid,
    valveState = {},
    capState = {},
    showSpill = true,
  } = opts;

  const parts = [];
  const vb = course.viewBox || '0 0 520 720';
  svg.setAttribute('viewBox', vb);
  renderWallLayer(parts, course);

  const bay = course.wall?.bay;
  const floorY = bay ? bay.y + bay.h : 720;
  if (showGrid && bay) {
    for (let x = bay.x; x <= bay.x + bay.w; x += GRID) {
      parts.push(`<line class="grid" x1="${x}" y1="${bay.y}" x2="${x}" y2="${bay.y + bay.h}"/>`);
    }
    for (let y = bay.y; y <= bay.y + bay.h; y += GRID) {
      parts.push(`<line class="grid" x1="${bay.x}" y1="${y}" x2="${bay.x + bay.w}" y2="${y}"/>`);
    }
  }

  const edgeState = result?.edgeState || {};
  const spills = result?.spills || [];
  const spillIds = new Set(spills.filter((s) => s.kind !== 'gap_end').map((s) => s.id));
  const gapSpillKeys = new Set(
    spills.filter((s) => s.kind === 'gap_end').map((s) => `${s.socket}:${s.which}`),
  );
  const warnIds = new Set((result?.warnings || []).map((s) => s.id));
  const electrical = course.mode === 'electrical';
  const goals = result?.goals || {};

  for (const edge of course.edges) {
    const a = course.nodes[edge.from];
    const b = course.nodes[edge.to];
    if (!a || !b) continue;

    const socketDef = edge.socket ? course.sockets[edge.socket] : null;
    const piece = edge.socket ? (socketState[edge.socket] ?? 'empty') : null;
    const es = edgeState[edge.id] || {};
    const isGap = Boolean(edge.socket);
    const filled = isGap && piece && piece !== 'empty' && piece !== 'cap';
    const caps = isGap
      ? (capState[edge.socket] || { from: false, to: false })
      : { from: false, to: false };

    if (edge.id === selectedEdge) {
      parts.push(`<line class="sel" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`);
    }

    if (isGap) {
      const spillFrom = showSpill && !electrical && gapSpillKeys.has(`${edge.socket}:from`);
      const spillTo = showSpill && !electrical && gapSpillKeys.has(`${edge.socket}:to`);
      renderGapPipe(parts, a, b, {
        socketDef,
        filled,
        flowing: es.flowing,
        fromFlow: es.fromFlow,
        toFlow: es.toFlow,
        socketId: edge.socket,
        caps,
        sizeLabel: gapSizeLabel(socketDef),
        wireColor: socketDef?.requiredColor,
        spillFrom,
        spillTo,
        floorY,
      });
    } else {
      renderPipeSegment(parts, a, b, {
        flowing: es.flowing,
        conduit: electrical,
      });
    }

    if (!isGap) {
      parts.push(
        `<line class="hit-run" data-edge="${edge.id}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`,
      );
    }

    if (edge.valve) {
      renderValve(parts, a, b, edge.id, valveState, es.flowing, electrical);
    }
  }

  if (previewPts && previewPts.length >= 2) {
    for (let i = 0; i < previewPts.length - 1; i += 1) {
      const p = previewPts[i];
      const q = previewPts[i + 1];
      parts.push(`<line class="preview" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`);
    }
  }

  for (const [id, node] of Object.entries(course.nodes)) {
    const activeSpill = node.type === 'open_end' && (spillIds.has(id) || warnIds.has(id));
    const litLoad = (node.type === 'load' || node.type === 'goal') && goals[id]?.active;
    const r = node.type === 'supply' || node.type === 'source' || node.type === 'goal' || node.type === 'load'
      ? 14
      : node.type === 'open_end' ? 10 : 5;

    if (activeSpill && !electrical && showSpill) renderSpill(parts, node, floorY);
    if (activeSpill && electrical) {
      parts.push(`<circle class="spark" cx="${node.x}" cy="${node.y}" r="18"/>`);
    }

    const visType = node.type === 'source' ? 'supply'
      : node.type === 'load' ? 'goal'
      : node.type;

    const isJunction = node.type === 'junction' || !node.type;
    const hitR = isJunction ? 0 : Math.max(r + 8, 18);
    parts.push(`
      <g class="corner">
        ${hitR ? `<circle class="hit-corner" data-corner="${id}" cx="${node.x}" cy="${node.y}" r="${hitR}"/>` : ''}
        <circle class="vis vis-${visType}${activeSpill ? ' spilling' : ''}${litLoad ? ' lit-load' : ''}" cx="${node.x}" cy="${node.y}" r="${r}"/>
        ${node.type === 'load' ? `<circle class="bulb-dot${litLoad ? ' on' : ''}" cx="${node.x}" cy="${node.y}" r="5"/>` : ''}
        ${node.label ? `<text class="lbl" x="${node.x}" y="${node.y - r - 8}" text-anchor="middle">${node.label}</text>` : ''}
      </g>
    `);
  }

  svg.innerHTML = `<desc>Puzzle wall</desc>${parts.join('')}`;
}

export function svgPt(svg, cx, cy) {
  const p = svg.createSVGPoint();
  p.x = cx;
  p.y = cy;
  const m = svg.getScreenCTM()?.inverse();
  return m ? p.matrixTransform(m) : { x: 0, y: 0 };
}
