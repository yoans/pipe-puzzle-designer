/**
 * Course presets + local saved walls.
 */

import { EXAMPLE, cloneCourse } from './example.js';

const SAVE_KEY = 'pipe-puzzle-saved-v1';
const SESSION_KEY = 'pipe-puzzle-session-v1';
const PREFS_KEY = 'pipe-puzzle-prefs-v1';

/** Hose wall — outdoor/plants side, min 4 movables target. */
export const HOSE_WALL = {
  id: 'hose',
  mode: 'plumbing',
  viewBox: '0 0 360 820',
  minMovables: 4,
  wall: {
    title: 'Hose wall',
    location: 'Outdoor side of the house — water down to the hose',
    surface: 'drywall',
    flow: 'down',
    kidZone: false,
    minimal: true,
    bay: { x: 48, y: 64, w: 264, h: 680 },
  },
  nodes: {
    supply: { type: 'supply', label: 'WATER IN', x: 180, y: 92 },
    j1: { type: 'junction', x: 180, y: 152 },
    j2: { type: 'junction', x: 108, y: 268 },
    j3: { type: 'junction', x: 252, y: 268 },
    j4: { type: 'junction', x: 108, y: 400 },
    j5: { type: 'junction', x: 252, y: 400 },
    j6: { type: 'junction', x: 180, y: 532 },
    j7: { type: 'junction', x: 108, y: 648 },
    open_side: { type: 'open_end', label: 'Spill', x: 300, y: 532 },
    goal: { type: 'goal', goalKind: 'hose', label: 'HOSE', x: 180, y: 720 },
  },
  edges: [
    { id: 'h0', from: 'supply', to: 'j1', fixed: true },
    { id: 'h1', from: 'j1', to: 'j2', socket: 'hs1' },
    { id: 'h2', from: 'j1', to: 'j3', socket: 'hs2' },
    { id: 'h3', from: 'j2', to: 'j4', fixed: true },
    { id: 'h4', from: 'j3', to: 'j5', socket: 'hs3' },
    { id: 'h5', from: 'j4', to: 'j6', socket: 'hs4' },
    { id: 'h6', from: 'j5', to: 'j6', socket: 'hs5' },
    { id: 'h7', from: 'j6', to: 'open_side', fixed: true },
    { id: 'h8', from: 'j6', to: 'j7', socket: 'hs6' },
    { id: 'h9', from: 'j7', to: 'goal', socket: 'hs7' },
  ],
  sockets: {
    hs1: { gapSize: 'medium' },
    hs2: { gapSize: 'medium' },
    hs3: { gapSize: 'short' },
    hs4: { gapSize: 'medium' },
    hs5: { gapSize: 'short' },
    hs6: { gapSize: 'long' },
    hs7: { gapSize: 'medium' },
  },
};

/** Sink supply — back wall, min 2 movables. */
export const SINK_SUPPLY = {
  id: 'sink-supply',
  mode: 'plumbing',
  viewBox: '0 0 720 360',
  minMovables: 2,
  wall: {
    title: 'Sink supply',
    location: 'Back wall — water across to the sink',
    surface: 'drywall',
    flow: 'down',
    kidZone: false,
    minimal: true,
    bay: { x: 32, y: 52, w: 656, h: 240 },
  },
  nodes: {
    supply: { type: 'supply', label: 'WATER IN', x: 88, y: 92 },
    j1: { type: 'junction', x: 88, y: 200 },
    j2: { type: 'junction', x: 280, y: 120 },
    j3: { type: 'junction', x: 280, y: 240 },
    open_top: { type: 'open_end', label: 'Spill', x: 420, y: 100 },
    goal: { type: 'goal', goalKind: 'sink_in', label: 'SINK', x: 620, y: 180 },
  },
  edges: [
    { id: 'ss0', from: 'supply', to: 'j1', fixed: true },
    { id: 'ss1', from: 'j1', to: 'j2', socket: 'ss1' },
    { id: 'ss2', from: 'j1', to: 'j3', socket: 'ss2' },
    { id: 'ss3', from: 'j2', to: 'open_top', fixed: true },
    { id: 'ss4', from: 'j2', to: 'goal', socket: 'ss3' },
    { id: 'ss5', from: 'j3', to: 'goal', socket: 'ss4' },
  ],
  sockets: {
    ss1: { gapSize: 'long' },
    ss2: { gapSize: 'medium' },
    ss3: { gapSize: 'medium' },
    ss4: { gapSize: 'short' },
  },
};

const TUTORIAL = {
  ...cloneCourse(EXAMPLE),
  id: 'tutorial',
  minMovables: 3,
};
TUTORIAL.wall = {
  ...TUTORIAL.wall,
  title: 'Practice wall',
  location: 'A small wall to learn how pieces, valves, and spills work',
};

/** Electrical brainstorm — panel, switch, light. */
export const ELECTRICAL_SIMPLE = {
  id: 'elec-simple',
  mode: 'electrical',
  viewBox: '0 0 640 360',
  minMovables: 2,
  wall: {
    title: 'Simple circuit',
    location: 'Brainstorm — panel → switch → light',
    surface: 'siding',
    kidZone: false,
    minimal: true,
    bay: { x: 40, y: 56, w: 560, h: 240 },
  },
  nodes: {
    source: { type: 'source', label: 'PANEL', x: 80, y: 160 },
    j1: { type: 'junction', x: 200, y: 160 },
    j2: { type: 'junction', x: 360, y: 100 },
    j3: { type: 'junction', x: 360, y: 220 },
    open: { type: 'open_end', label: 'Exposed', x: 480, y: 100 },
    load_light: { type: 'load', label: 'LIGHT', requiredColor: 'black', x: 560, y: 220 },
  },
  edges: [
    { id: 'xs0', from: 'source', to: 'j1', fixed: true },
    { id: 'xs1', from: 'j1', to: 'j2', socket: 'xs1' },
    { id: 'xs2', from: 'j1', to: 'j3', socket: 'xs2', valve: true },
    { id: 'xs3', from: 'j2', to: 'open', fixed: true },
    { id: 'xs4', from: 'j3', to: 'load_light', socket: 'xs3' },
  ],
  sockets: {
    xs1: { requiredColor: 'white', gapSize: 'short' },
    xs2: { requiredColor: 'black', gapSize: 'medium' },
    xs3: { requiredColor: 'black', gapSize: 'short' },
  },
};

export const ELECTRICAL_WALL = {
  id: 'elec-wall',
  mode: 'electrical',
  viewBox: '0 0 720 520',
  minMovables: 3,
  wall: {
    title: 'Electrical wall',
    location: 'Siding wall brainstorm — lights & fan',
    surface: 'siding',
    kidZone: false,
    minimal: true,
    bay: { x: 32, y: 56, w: 656, h: 400 },
  },
  nodes: {
    source: { type: 'source', label: 'PANEL', x: 88, y: 100 },
    j1: { type: 'junction', x: 200, y: 100 },
    j2: { type: 'junction', x: 200, y: 220 },
    j3: { type: 'junction', x: 200, y: 340 },
    j4: { type: 'junction', x: 380, y: 220 },
    j5: { type: 'junction', x: 380, y: 340 },
    open_n: { type: 'open_end', label: 'Open', x: 500, y: 180 },
    load_light: { type: 'load', label: 'LIGHT', requiredColor: 'black', x: 580, y: 220 },
    load_fan: { type: 'load', label: 'FAN', requiredColor: 'black', x: 580, y: 340 },
  },
  edges: [
    { id: 'el0', from: 'source', to: 'j1', fixed: true },
    { id: 'el1', from: 'j1', to: 'j2', socket: 'es1' },
    { id: 'el2', from: 'j1', to: 'j3', socket: 'es2' },
    { id: 'el3', from: 'j2', to: 'j4', socket: 'es3', valve: true },
    { id: 'el4', from: 'j2', to: 'open_n', socket: 'es4' },
    { id: 'el5', from: 'j3', to: 'j5', socket: 'es5' },
    { id: 'el6', from: 'j4', to: 'load_light', socket: 'es6' },
    { id: 'el7', from: 'j5', to: 'load_fan', socket: 'es7' },
  ],
  sockets: {
    es1: { requiredColor: 'black', gapSize: 'short' },
    es2: { requiredColor: 'green', gapSize: 'medium' },
    es3: { requiredColor: 'black', gapSize: 'medium' },
    es4: { requiredColor: 'white', gapSize: 'short' },
    es5: { requiredColor: 'black', gapSize: 'long' },
    es6: { requiredColor: 'black', gapSize: 'short' },
    es7: { requiredColor: 'black', gapSize: 'medium' },
  },
};

export const BUILTIN_PLUMBING = [
  {
    id: 'tutorial',
    tab: 'Practice',
    domain: 'plumbing',
    guideTitle: 'Practice wall',
    guideBody:
      'A small layout to learn the loop. Get water from WATER IN to GOAL. Dotted segments are empty slots — click to fill, click again to clear.',
    steps: [
      'Click each dotted segment once so it snaps solid.',
      'If Spill drips, close the valve or put a cap on that end.',
      'When GOAL lights up, you have a working path.',
    ],
    course: () => cloneCourse(TUTORIAL),
  },
  {
    id: 'hose',
    tab: 'Hose wall',
    domain: 'plumbing',
    guideTitle: 'Hose wall (outdoor side)',
    guideBody:
      'Tall outdoor wall: water at the top should reach the HOSE. Shortest path should need at least 4 pieces.',
    steps: [
      'Click dotted segments to try routes toward HOSE.',
      'Wrong branches may spill — close a valve or leave a gap empty.',
      'Switch to Edit if you want to change the layout.',
    ],
    course: () => cloneCourse(HOSE_WALL),
  },
  {
    id: 'sink-supply',
    tab: 'Sink supply',
    domain: 'plumbing',
    guideTitle: 'Sink supply (back wall)',
    guideBody: 'Water should reach the SINK. Shortest path only needs about 2 pieces.',
    steps: [
      'Connect WATER IN to SINK with dotted segments.',
      'Watch for spills on decoy branches.',
      'Use Edit to change gap sizes or add branches.',
    ],
    course: () => cloneCourse(SINK_SUPPLY),
  },
];

export const BUILTIN_ELECTRICAL = [
  {
    id: 'elec-simple',
    tab: 'Simple circuit',
    domain: 'electrical',
    guideTitle: 'Simple circuit — brainstorm',
    guideBody:
      'Phase 2 idea sketch: power leaves the PANEL, travels through wire gaps, and should light the LIGHT. The circle on the black path is a switch — click it open/closed. Wrong wire colors will not complete the circuit.',
    steps: [
      'Click dotted wire gaps to place the matching color (shown faintly beside the gap).',
      'Click the switch to open or close the hot path.',
      'When LIGHT lights up, the circuit works. Exposed open wires can “spark” if powered.',
    ],
    course: () => cloneCourse(ELECTRICAL_SIMPLE),
  },
  {
    id: 'elec-wall',
    tab: 'Electrical wall',
    domain: 'electrical',
    guideTitle: 'Electrical wall — brainstorm',
    guideBody:
      'A bigger siding-wall sketch with a light and a fan. Same idea as plumbing: place the right wire segments, use the switch, avoid open conductors. This is for brainstorming — rules can change.',
    steps: [
      'Fill wire gaps (color must match the gap).',
      'Use the switch on the path to the light.',
      'Try Edit to invent new loads or branches.',
    ],
    course: () => cloneCourse(ELECTRICAL_WALL),
  },
];

export const BUILTIN = [...BUILTIN_PLUMBING, ...BUILTIN_ELECTRICAL];

export function builtinsFor(domain) {
  return domain === 'electrical' ? BUILTIN_ELECTRICAL : BUILTIN_PLUMBING;
}

export function blankCourse(mode = 'plumbing') {
  if (mode === 'electrical') {
    return {
      mode: 'electrical',
      viewBox: '0 0 640 480',
      minMovables: 2,
      wall: {
        title: 'New electrical design',
        location: 'Draw conduit, add wire gaps, stamp panel + light',
        surface: 'siding',
        kidZone: false,
        minimal: true,
        bay: { x: 40, y: 56, w: 560, h: 360 },
      },
      nodes: {},
      edges: [],
      sockets: {},
    };
  }
  return blankCoursePlumbing();
}

function blankCoursePlumbing() {
  return blankCourseFromExample();
}

function blankCourseFromExample() {
  return {
    mode: 'plumbing',
    viewBox: '0 0 520 720',
    minMovables: 2,
    wall: {
      title: 'New pipe design',
      location: 'Draw pipe, add gaps, stamp water + goal + spill',
      surface: 'drywall',
      flow: 'down',
      kidZone: false,
      minimal: true,
      bay: { x: 40, y: 64, w: 440, h: 560 },
    },
    nodes: {},
    edges: [],
    sockets: {},
  };
}

export function listSaved() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeSaved(list) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(list));
}

export function saveCourse(name, course, sockets, valves, caps = {}) {
  const list = listSaved();
  const id = `saved-${Date.now()}`;
  const entry = {
    id,
    name: name.trim() || 'My wall',
    savedAt: new Date().toISOString(),
    course: cloneCourse(course),
    sockets: { ...sockets },
    valves: { ...valves },
    caps: JSON.parse(JSON.stringify(caps)),
  };
  list.unshift(entry);
  writeSaved(list.slice(0, 20));
  return entry;
}

export function deleteSaved(id) {
  writeSaved(listSaved().filter((e) => e.id !== id));
}

export function getSaved(id) {
  return listSaved().find((e) => e.id === id) || null;
}

export function getBuiltin(id) {
  return BUILTIN.find((c) => c.id === id) || BUILTIN[0];
}

export function allCourseTabs(domain = 'plumbing') {
  const builtins = builtinsFor(domain).map((c) => ({
    id: c.id,
    tab: c.tab,
    saved: false,
    domain,
  }));
  const saved = listSaved()
    .filter((s) => (s.course?.mode || 'plumbing') === (domain === 'electrical' ? 'electrical' : 'plumbing')
      || (!s.course?.mode && domain === 'plumbing'))
    .map((s) => ({
      id: s.id,
      tab: s.name,
      saved: true,
      domain,
    }));
  return [...builtins, ...saved];
}

export function createUserTab(domain = 'plumbing') {
  const list = listSaved();
  const id = `saved-${Date.now()}`;
  const course = blankCourse(domain);
  const n = list.filter((s) => (s.course?.mode || 'plumbing') === course.mode).length + 1;
  const entry = {
    id,
    name: domain === 'electrical' ? `My circuit ${n}` : `My wall ${n}`,
    savedAt: new Date().toISOString(),
    course,
    sockets: {},
    valves: {},
    caps: {},
  };
  list.unshift(entry);
  writeSaved(list.slice(0, 20));
  return entry;
}

/** Per-wall play/edit state (no prompts). */
export function loadSession(courseId) {
  try {
    const all = JSON.parse(localStorage.getItem(SESSION_KEY) || '{}');
    return all[courseId] || null;
  } catch {
    return null;
  }
}

export function saveSession(courseId, data) {
  try {
    const all = JSON.parse(localStorage.getItem(SESSION_KEY) || '{}');
    all[courseId] = {
      ...data,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(all));
  } catch {
    /* ignore quota */
  }
}

export function loadPrefs() {
  try {
    return {
      showSpill: true,
      ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'),
    };
  } catch {
    return { showSpill: true };
  }
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* ignore */
  }
}

export { cloneCourse, SAVE_KEY };
