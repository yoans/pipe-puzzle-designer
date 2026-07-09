/**
 * Course graph — draw pipe, gaps, stamps. Grid-snapped.
 */

import { pieceForSocket, simulate, emptySocketState } from './lib/engine.js';

export const GRID = 40;

let nid = 0;
let eid = 0;
let sid = 0;

export function syncIds(course) {
  nid = eid = sid = 0;
  for (const id of Object.keys(course.nodes || {})) {
    const m = id.match(/^n(\d+)$/);
    if (m) nid = Math.max(nid, +m[1]);
  }
  for (const e of course.edges || []) {
    const m = e.id?.match(/^e(\d+)$/);
    if (m) eid = Math.max(eid, +m[1]);
  }
  for (const id of Object.keys(course.sockets || {})) {
    const m = id.match(/^s(\d+)$/);
    if (m) sid = Math.max(sid, +m[1]);
  }
}

function nextNode() {
  nid += 1;
  return `n${nid}`;
}
function nextEdge() {
  eid += 1;
  return `e${eid}`;
}
function nextSocket(course) {
  sid += 1;
  let id = `s${sid}`;
  while (course.sockets[id]) {
    sid += 1;
    id = `s${sid}`;
  }
  return id;
}

export function snap(v) {
  return Math.round(v / GRID) * GRID;
}

export function inBay(x, y, bay) {
  return x >= bay.x && x <= bay.x + bay.w && y >= bay.y && y <= bay.y + bay.h;
}

export function snapPoint(x, y, bay) {
  return {
    x: Math.max(bay.x, Math.min(bay.x + bay.w, snap(x))),
    y: Math.max(bay.y, Math.min(bay.y + bay.h, snap(y))),
  };
}

function junctionAt(course, x, y, tol = 18) {
  const sx = snap(x);
  const sy = snap(y);
  for (const [id, n] of Object.entries(course.nodes)) {
    if (Math.abs(n.x - sx) <= tol && Math.abs(n.y - sy) <= tol) return id;
  }
  return null;
}

function ensureJunction(course, x, y) {
  const hit = junctionAt(course, x, y);
  if (hit) return hit;
  const id = nextNode();
  course.nodes[id] = { type: 'junction', x: snap(x), y: snap(y) };
  return id;
}

function sameEdge(course, a, b) {
  return course.edges.some(
    (e) => (e.from === a && e.to === b) || (e.from === b && e.to === a),
  );
}

function addFixed(course, from, to) {
  if (from === to || sameEdge(course, from, to)) return null;
  const id = nextEdge();
  course.edges.push({ id, from, to, fixed: true });
  return id;
}

/** Straight run between two grid points — H, V, or any diagonal. */
function straightPath(x1, y1, x2, y2) {
  if (x1 === x2 && y1 === y2) return [];
  return [{ x: x1, y: y1 }, { x: x2, y: y2 }];
}

/**
 * Snap drag end toward common pipe angles (0° / 45° / 90°…) while staying on-grid.
 * Shift (freeAngle) keeps the raw grid point for arbitrary slopes.
 */
export function angledSnap(x0, y0, x1, y1, freeAngle = false) {
  const sx0 = snap(x0);
  const sy0 = snap(y0);
  let sx1 = snap(x1);
  let sy1 = snap(y1);
  if (freeAngle || (sx1 === sx0 && sy1 === sy0)) {
    return { x0: sx0, y0: sy0, x1: sx1, y1: sy1 };
  }

  const dx = sx1 - sx0;
  const dy = sy1 - sy0;
  const stepsX = Math.round(dx / GRID);
  const stepsY = Math.round(dy / GRID);
  if (stepsX === 0 && stepsY === 0) {
    return { x0: sx0, y0: sy0, x1: sx0, y1: sy0 };
  }

  // Nearest of 8 compass directions via unit steps on the grid
  const dirs = [
    [1, 0], [1, 1], [0, 1], [-1, 1],
    [-1, 0], [-1, -1], [0, -1], [1, -1],
  ];
  let best = dirs[0];
  let bestDot = -Infinity;
  const len = Math.hypot(stepsX, stepsY) || 1;
  const nx = stepsX / len;
  const ny = stepsY / len;
  for (const [ux, uy] of dirs) {
    const dlen = Math.hypot(ux, uy);
    const dot = (nx * ux + ny * uy) / dlen;
    if (dot > bestDot) {
      bestDot = dot;
      best = [ux, uy];
    }
  }

  const [ux, uy] = best;
  // How many grid steps along that direction (Chebyshev for diagonals)
  const n = Math.max(1, Math.round(Math.max(Math.abs(stepsX), Math.abs(stepsY))));
  return {
    x0: sx0,
    y0: sy0,
    x1: sx0 + ux * n * GRID,
    y1: sy0 + uy * n * GRID,
  };
}

/** Draw fixed pipe from (x1,y1) to (x2,y2). Returns new edge ids. */
export function drawFixedPipe(course, x1, y1, x2, y2) {
  const pts = straightPath(snap(x1), snap(y1), snap(x2), snap(y2));
  if (pts.length < 2) return [];

  const nodes = pts.map((p) => ensureJunction(course, p.x, p.y));
  const added = [];
  for (let i = 0; i < nodes.length - 1; i += 1) {
    const id = addFixed(course, nodes[i], nodes[i + 1]);
    if (id) added.push(id);
  }
  return added;
}

export function previewPath(x1, y1, x2, y2) {
  return straightPath(snap(x1), snap(y1), snap(x2), snap(y2));
}

export function stamp(course, kind, x, y) {
  const types = {
    water: 'supply',
    goal: 'goal',
    spill: 'open_end',
    source: 'source',
    load: 'load',
    open: 'open_end',
    switch: 'junction',
  };
  const labels = {
    supply: 'WATER IN',
    goal: 'GOAL',
    open_end: course.mode === 'electrical' ? 'Open' : 'Spill',
    source: 'PANEL',
    load: 'LIGHT',
    junction: '',
  };
  const type = types[kind];
  if (!type) return null;

  const hit = junctionAt(course, x, y);
  if (hit) {
    if (kind === 'switch') {
      // Find an edge into/out of this node and put a valve on a fixed run
      return hit;
    }
    course.nodes[hit].type = type;
    course.nodes[hit].label = labels[type] || course.nodes[hit].label;
    if (type === 'goal' || type === 'load') {
      course.nodes[hit].goalKind = 'custom';
      if (type === 'load') course.nodes[hit].requiredColor = 'black';
    }
    return hit;
  }
  const id = nextNode();
  course.nodes[id] = {
    type,
    label: labels[type],
    x: snap(x),
    y: snap(y),
  };
  if (type === 'goal' || type === 'load') {
    course.nodes[id].goalKind = 'custom';
    if (type === 'load') course.nodes[id].requiredColor = 'black';
  }
  return id;
}

export function setRunType(course, edgeId, type) {
  const edge = course.edges.find((e) => e.id === edgeId);
  if (!edge) return;

  if (type === 'fixed') {
    if (edge.socket) {
      delete course.sockets[edge.socket];
      delete edge.socket;
      edge.fixed = true;
    }
    return;
  }

  const wireColors = {
    wire_black: 'black',
    wire_white: 'white',
    wire_green: 'green',
    wire_red: 'red',
  };

  if (!edge.socket) {
    edge.fixed = undefined;
    edge.socket = nextSocket(course);
    course.sockets[edge.socket] = {};
  }

  if (wireColors[type]) {
    course.sockets[edge.socket].requiredColor = wireColors[type];
    course.sockets[edge.socket].gapSize = course.sockets[edge.socket].gapSize || 'medium';
  } else {
    course.sockets[edge.socket].gapSize = type;
  }
}

export function deleteRun(course, edgeId) {
  const edge = course.edges.find((e) => e.id === edgeId);
  if (!edge) return;
  if (edge.socket) delete course.sockets[edge.socket];
  course.edges = course.edges.filter((e) => e.id !== edgeId);
}

export function deleteCorner(course, nodeId) {
  const socketDrop = new Set();
  course.edges = course.edges.filter((e) => {
    if (e.from === nodeId || e.to === nodeId) {
      if (e.socket) socketDrop.add(e.socket);
      return false;
    }
    return true;
  });
  for (const s of socketDrop) delete course.sockets[s];
  delete course.nodes[nodeId];
}

export function hitRun(course, x, y, tol = 14) {
  let best = null;
  let bestD = tol;
  for (const edge of course.edges) {
    const a = course.nodes[edge.from];
    const b = course.nodes[edge.to];
    if (!a || !b) continue;
    const d = distSeg(x, y, a.x, a.y, b.x, b.y);
    if (d < bestD) {
      bestD = d;
      best = edge.id;
    }
  }
  return best;
}

export function hitCorner(course, x, y, tol = 22) {
  let best = null;
  let bestD = tol;
  for (const [id, n] of Object.entries(course.nodes)) {
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) {
      bestD = d;
      best = id;
    }
  }
  return best;
}

function distSeg(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function runInfo(course, edgeId) {
  const edge = course.edges.find((e) => e.id === edgeId);
  if (!edge) return { kind: 'none' };
  if (edge.socket) return { kind: 'gap', size: course.sockets[edge.socket]?.gapSize };
  return { kind: 'fixed' };
}

export function checkCourse(course, socketState, params, valveState = {}, capState = {}) {
  const solution = emptySocketState(course);
  for (const id of Object.keys(course.sockets || {})) {
    solution[id] = pieceForSocket(course, id);
  }
  const openValves = {};
  for (const edge of course.edges || []) {
    if (edge.valve) openValves[edge.id] = 'open';
  }
  const sol = simulate(course, solution, params, openValves, {});
  const play = simulate(course, socketState, params, valveState, capState);
  return {
    works: sol.allGoalsMet,
    goalReached: play.allGoalsMet,
    spills: play.spills?.length || 0,
    play,
    sol,
  };
}

/** Place or remove a valve on a fixed pipe run. Returns 'added' | 'removed' | null. */
export function toggleValveOnEdge(course, edgeId) {
  const edge = course.edges.find((e) => e.id === edgeId);
  if (!edge || edge.socket) return null;
  if (edge.valve) {
    delete edge.valve;
    return 'removed';
  }
  edge.valve = true;
  return 'added';
}

export function courseHints(course, check, mode = 'try') {
  const hasSupply = Object.values(course.nodes).some((n) => n.type === 'supply');
  const hasGoal = Object.values(course.nodes).some((n) => n.type === 'goal');
  if (!hasSupply) return 'Add Water In where city water enters the wall.';
  if (!hasGoal) return 'Add a Goal where the hose or drain should be.';
  if (check.goalReached) return 'Goal reached — water made it through.';
  const spill = check.play?.spills?.[0];
  if (spill) {
    return `Spilling at ${spill.label} — close a valve, clear that branch, or use a Cap.`;
  }
  if (!check.works) return 'This layout cannot reach the goal — check gap sizes and connections.';
  if (mode === 'design') return 'Click a pipe to turn it into a gap. Stamp water, goal, spill, or valve.';
  return 'Place pieces in the pink gaps to route water to the goal.';
}

/**
 * Design metrics for layout decisions (min pieces, I/O, difficulty).
 * Shortest path counts only socket edges (movable pieces).
 */
export function designMetrics(course, params = {}) {
  const sockets = Object.keys(course.sockets || {});
  const gaps = { short: 0, medium: 0, long: 0 };
  for (const id of sockets) {
    const size = course.sockets[id]?.gapSize || 'medium';
    if (gaps[size] != null) gaps[size] += 1;
  }

  const spillEnds = Object.values(course.nodes).filter((n) => n.type === 'open_end').length;
  const valves = (course.edges || []).filter((e) => e.valve).length;
  const goals = Object.values(course.nodes).filter(
    (n) => n.type === 'goal' || n.type === 'load',
  ).length;
  const supplies = Object.values(course.nodes).filter(
    (n) => n.type === 'supply' || n.type === 'source',
  ).length;

  const minPath = shortestMovablePath(course);
  const target = course.minMovables ?? params.minMovables ?? 2;
  const meetsMin = minPath != null && minPath >= target;

  const solution = emptySocketState(course);
  for (const id of sockets) {
    solution[id] = pieceForSocket(course, id);
  }
  const openValves = {};
  for (const edge of course.edges || []) {
    if (edge.valve) openValves[edge.id] = 'open';
  }
  const sol = simulate(course, solution, { ...params, showSpill: true }, openValves);

  // Individually addressable LED sites to show where water/power reaches:
  // movable gaps, fixed pipe runs (incl. stretches between gaps), spills, goals, supplies.
  const fixedRuns = (course.edges || []).filter((e) => e.fixed || !e.socket).length;
  const led = {
    gaps: sockets.length,
    fixed: fixedRuns,
    spills: spillEnds,
    goals,
    supplies,
  };
  led.total = led.gaps + led.fixed + led.spills + led.goals + led.supplies;
  // Soft budget for one wall / one controller zone (includes fixed-run lighting)
  const ledBudget = course.ledBudget ?? params.ledBudget ?? 48;
  led.budget = ledBudget;
  led.ok = led.total > 0 && led.total <= ledBudget;
  led.tight = led.total > ledBudget && led.total <= ledBudget * 1.5;

  return {
    solvable: sol.allGoalsMet,
    gapCount: sockets.length,
    gaps,
    spillEnds,
    valves,
    goals,
    supplies,
    minPieces: minPath,
    targetMin: target,
    meetsMin,
    led,
    io: {
      hallSensors: sockets.length,
      spillOutputs: spillEnds,
      goalOutputs: goals,
      valveInputs: valves,
      ledAddresses: led.total,
      totalInputs: sockets.length + valves,
      totalOutputs: sockets.length + spillEnds + goals + supplies,
    },
  };
}

/** BFS: fewest socket edges from any supply to any goal (correct-size pieces assumed). */
function shortestMovablePath(course) {
  const supplies = Object.entries(course.nodes)
    .filter(([, n]) => n.type === 'supply' || n.type === 'source')
    .map(([id]) => id);
  const goalSet = new Set(
    Object.entries(course.nodes)
      .filter(([, n]) => n.type === 'goal' || n.type === 'load')
      .map(([id]) => id),
  );
  if (!supplies.length || !goalSet.size) return null;

  const adj = new Map();
  for (const id of Object.keys(course.nodes)) adj.set(id, []);
  for (const edge of course.edges || []) {
    const cost = edge.socket ? 1 : 0;
    adj.get(edge.from)?.push({ to: edge.to, cost });
  }

  let best = Infinity;
  for (const start of supplies) {
    const dist = new Map([[start, 0]]);
    const q = [start];
    while (q.length) {
      const cur = q.shift();
      const d = dist.get(cur);
      if (goalSet.has(cur) && d < best) best = d;
      for (const { to, cost } of adj.get(cur) || []) {
        const nd = d + cost;
        if (!dist.has(to) || nd < dist.get(to)) {
          dist.set(to, nd);
          q.push(to);
        }
      }
    }
  }
  return best === Infinity ? null : best;
}

export function undoEdges(course, edgeIds) {
  for (const id of edgeIds) deleteRun(course, id);
}
