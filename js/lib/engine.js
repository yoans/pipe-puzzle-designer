/**
 * Shared flow engine for Construction House plumbing + electrical prototypes.
 * Directed propagation from supply/source; sockets gate edges.
 */

export const PIECE_TYPES = {
  empty: { label: 'Empty', plumbing: true, electrical: true },
  short: { label: 'Short pipe', plumbing: true, length: 1 },
  medium: { label: 'Medium pipe', plumbing: true, length: 2 },
  long: { label: 'Long pipe', plumbing: true, length: 3 },
  cap: { label: 'End cap', plumbing: true, blocks: true },
  wire_black: { label: 'Black (hot)', electrical: true, color: 'black' },
  wire_white: { label: 'White (neutral)', electrical: true, color: 'white' },
  wire_green: { label: 'Green (ground)', electrical: true, color: 'green' },
  wire_red: { label: 'Red (switch)', electrical: true, color: 'red' },
  plug_std: { label: 'Std plug', electrical: true, shape: 'standard', color: 'black' },
  plug_round: { label: 'Round plug', electrical: true, shape: 'round', color: 'black' },
  plug_l: { label: 'L plug', electrical: true, shape: 'l-shape', color: 'black' },
};

export function defaultParams(mode) {
  return {
    minMovables: mode === 'plumbing' ? 2 : 1,
    showSpill: true,
    separateSinkGoals: true,
    requireColorMatch: true,
    requireShapeMatch: false,
    celebrateAllGoals: true,
    showDebug: false,
  };
}

export const GAP_LENGTH_PX = {
  short: 52,
  medium: 88,
  long: 132,
};

export const GAP_SIZE_NAMES = {
  short: 'Short',
  medium: 'Medium',
  long: 'Long',
};

export function pieceForSocket(scenario, socketId) {
  const def = scenario.sockets?.[socketId] || {};
  const mode = scenario.mode || 'plumbing';

  if (mode === 'plumbing') {
    const size = def.gapSize || 'medium';
    return { short: 'short', medium: 'medium', long: 'long' }[size] || 'medium';
  }

  const color = def.requiredColor || 'black';
  const wire = {
    black: 'wire_black',
    white: 'wire_white',
    green: 'wire_green',
    red: 'wire_red',
  }[color];
  return wire || 'wire_black';
}

function pieceLengthForGap(gapSize) {
  return { short: 1, medium: 2, long: 3 }[gapSize];
}

function pieceAllowsFlow(piece, edge, socketDef, params, mode, caps) {
  if (!piece || piece === 'empty') return false;
  const meta = PIECE_TYPES[piece];
  if (!meta) return false;
  if (meta.blocks) return false;
  // End caps plug the gap — no through-flow while either end is capped
  if (caps?.from || caps?.to) return false;

  if (mode === 'plumbing' && socketDef?.gapSize) {
    const need = pieceLengthForGap(socketDef.gapSize);
    if (need && meta.length && meta.length !== need) return false;
  }

  if (mode === 'electrical') {
    if (params.requireColorMatch && socketDef?.requiredColor) {
      const pieceColor = meta.color;
      if (pieceColor && pieceColor !== socketDef.requiredColor) return false;
    }
    if (params.requireShapeMatch && socketDef?.requiredShape) {
      const pieceShape = meta.shape;
      if (pieceShape && pieceShape !== socketDef.requiredShape) return false;
    }
  }
  return true;
}

function edgeBlocked(edge, valveState) {
  return edge.valve && valveState[edge.id] === 'closed';
}

function capsFor(socketId, capState) {
  return capState?.[socketId] || { from: false, to: false };
}

/** True if this open_end is plugged by a cap on the adjacent gap end. */
function openEndCapped(graph, nodeId, socketState, capState) {
  for (const edge of graph.edges) {
    if (!edge.socket) continue;
    const caps = capsFor(edge.socket, capState);
    if (edge.to === nodeId && caps.to) return true;
    if (edge.from === nodeId && caps.from) return true;
    // Legacy: whole-gap "cap" piece
    if (socketState[edge.socket] === 'cap' && (edge.to === nodeId || edge.from === nodeId)) {
      return true;
    }
  }
  return false;
}

/** Flood from sources through fixed edges and valid socket edges (directed). */
export function simulate(graph, socketState, params, valveState = {}, capState = {}) {
  const mode = graph.mode || 'plumbing';
  const flowing = new Set();
  const edgeState = {};
  const spills = [];
  const warnings = [];
  const goals = {};

  for (const [id, node] of Object.entries(graph.nodes)) {
    if (node.type === 'supply' || node.type === 'source') {
      flowing.add(id);
    }
    if (node.type === 'goal' || node.type === 'load') {
      goals[id] = { ...node, active: false, correct: false };
    }
  }

  let changed = true;
  let iterations = 0;
  while (changed && iterations < 64) {
    changed = false;
    iterations += 1;
    for (const edge of graph.edges) {
      const socketDef = edge.socket ? graph.sockets[edge.socket] : null;
      const piece = edge.socket ? (socketState[edge.socket] ?? 'empty') : null;
      const caps = edge.socket ? capsFor(edge.socket, capState) : null;
      const allows = edge.fixed
        ? true
        : pieceAllowsFlow(piece, edge, socketDef, params, mode, caps);

      if (!allows || edgeBlocked(edge, valveState)) {
        continue;
      }

      // Plumbing: water flows either direction through a connected run
      const a = flowing.has(edge.from);
      const b = flowing.has(edge.to);
      if (a && !b) {
        flowing.add(edge.to);
        changed = true;
      } else if (b && !a) {
        flowing.add(edge.from);
        changed = true;
      }
    }
  }

  for (const edge of graph.edges) {
    const piece = edge.socket ? (socketState[edge.socket] ?? 'empty') : null;
    const caps = edge.socket ? capsFor(edge.socket, capState) : null;
    const socketDef = edge.socket ? graph.sockets[edge.socket] : null;
    const allows = edge.fixed
      ? true
      : pieceAllowsFlow(piece, edge, socketDef, params, mode, caps);
    const blocked = edgeBlocked(edge, valveState);
    const fromFlow = flowing.has(edge.from);
    const toFlow = flowing.has(edge.to);
    const edgeFlows = allows && !blocked && fromFlow && toFlow;
    // Upstream pressure on either end (for lighting stubs into an empty gap)
    const pressurized = !blocked && (fromFlow || toFlow);
    const lit = edge.socket && piece && piece !== 'empty' && edgeFlows;
    edgeState[edge.id] = {
      flowing: edgeFlows,
      piece,
      lit,
      caps,
      fromFlow,
      toFlow,
      pressurized,
    };
  }

  // Empty uncapped gap ends drip when that stub has water pressure
  if (mode === 'plumbing') {
    for (const edge of graph.edges) {
      if (!edge.socket) continue;
      const piece = socketState[edge.socket] ?? 'empty';
      const empty = !piece || piece === 'empty' || piece === 'cap';
      if (!empty) continue;
      const caps = capsFor(edge.socket, capState);
      const es = edgeState[edge.id] || {};
      if (es.fromFlow && !caps.from) {
        spills.push({
          id: `${edge.socket}:from`,
          kind: 'gap_end',
          socket: edge.socket,
          which: 'from',
          edgeId: edge.id,
          label: 'open pipe end',
        });
      }
      if (es.toFlow && !caps.to) {
        spills.push({
          id: `${edge.socket}:to`,
          kind: 'gap_end',
          socket: edge.socket,
          which: 'to',
          edgeId: edge.id,
          label: 'open pipe end',
        });
      }
    }
  }

  for (const [id, node] of Object.entries(graph.nodes)) {
    if (node.type === 'open_end' && flowing.has(id)) {
      if (!openEndCapped(graph, id, socketState, capState)) {
        spills.push({ id, kind: 'open_end', label: node.label || id });
      }
    }
    if (node.type === 'open_end' && mode === 'electrical' && flowing.has(id)) {
      warnings.push({ id, label: node.label || 'Open conductor', kind: 'short' });
    }
    if ((node.type === 'goal' || node.type === 'load') && flowing.has(id)) {
      goals[id].active = true;
      if (mode === 'electrical' && node.requiredColor) {
        const incoming = graph.edges.find((e) => e.to === id);
        const piece = incoming?.socket ? socketState[incoming.socket] : null;
        const meta = piece ? PIECE_TYPES[piece] : null;
        goals[id].correct = meta?.color === node.requiredColor || !params.requireColorMatch;
      } else {
        goals[id].correct = true;
      }
    }
  }

  const placedMovables = Object.values(socketState).filter(
    (p) => p && p !== 'empty' && p !== 'cap',
  ).length;

  const goalEntries = Object.entries(goals).filter(([id]) => {
    const node = graph.nodes[id];
    return node?.type === 'goal' || node?.type === 'load';
  });
  const allGoalsMet =
    goalEntries.length > 0 &&
    goalEntries.every(([, g]) => g.active && g.correct);

  const ioBudget = computeIoBudget(graph, mode);

  return {
    mode,
    flowing: [...flowing],
    edgeState,
    spills: params.showSpill ? spills : [],
    warnings: params.showSpill ? warnings : [],
    goals,
    placedMovables,
    minMovables: params.minMovables,
    meetsMinMovables: placedMovables >= params.minMovables,
    allGoalsMet,
    celebrate: params.celebrateAllGoals && allGoalsMet,
    ioBudget,
  };
}

export function computeIoBudget(graph, mode) {
  const sockets = Object.keys(graph.sockets || {});
  const openEnds = Object.values(graph.nodes).filter((n) => n.type === 'open_end').length;
  const goals = Object.values(graph.nodes).filter(
    (n) => n.type === 'goal' || n.type === 'load',
  ).length;
  const supply = Object.values(graph.nodes).filter(
    (n) => n.type === 'supply' || n.type === 'source',
  ).length;

  return {
    hallSensors: sockets.length,
    socketLeds: sockets.length,
    spillOutputs: openEnds,
    goalOutputs: goals,
    supplyIndicators: supply,
    totalInputs: sockets.length,
    totalOutputs: sockets.length + openEnds + goals + supply,
    zoneModules: Math.ceil(sockets.length / 16) || 1,
  };
}

export function cyclePiece(current, palette) {
  const idx = palette.indexOf(current ?? 'empty');
  const next = idx < 0 ? 0 : (idx + 1) % palette.length;
  return palette[next];
}

export function emptySocketState(graph) {
  const state = {};
  for (const id of Object.keys(graph.sockets || {})) {
    state[id] = 'empty';
  }
  return state;
}

export function emptyCapState(graph) {
  const state = {};
  for (const id of Object.keys(graph.sockets || {})) {
    state[id] = { from: false, to: false };
  }
  return state;
}
