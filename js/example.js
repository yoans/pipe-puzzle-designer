/** Example course — branches, spills, mixed gap sizes, one valve on the decoy branch. */
export const EXAMPLE = {
  mode: 'plumbing',
  viewBox: '0 0 520 720',
  wall: {
    title: 'Example course',
    location: 'A small wall to learn how pieces, valves, and spills work',
    surface: 'drywall',
    flow: 'down',
    kidZone: false,
    minimal: true,
    bay: { x: 40, y: 64, w: 440, h: 560 },
  },
  nodes: {
    supply: { type: 'supply', label: 'WATER IN', x: 260, y: 120 },
    j1: { type: 'junction', x: 260, y: 200 },
    j2: { type: 'junction', x: 260, y: 320 },
    j3: { type: 'junction', x: 160, y: 320 },
    j4: { type: 'junction', x: 160, y: 440 },
    v1: { type: 'junction', x: 320, y: 320 },
    spill: { type: 'open_end', label: 'Spill', x: 400, y: 320 },
    goal: { type: 'goal', label: 'GOAL', x: 160, y: 560 },
  },
  edges: [
    { id: 'e1', from: 'supply', to: 'j1', fixed: true },
    { id: 'e2', from: 'j1', to: 'j2', fixed: true },
    { id: 'e3', from: 'j2', to: 'j3', socket: 's1' },
    { id: 'e4a', from: 'j2', to: 'v1', fixed: true, valve: true },
    { id: 'e4b', from: 'v1', to: 'spill', socket: 's2' },
    { id: 'e5', from: 'j3', to: 'j4', socket: 's3' },
    { id: 'e6', from: 'j4', to: 'goal', socket: 's4' },
  ],
  sockets: {
    s1: { gapSize: 'medium' },
    s2: { gapSize: 'short' },
    s3: { gapSize: 'long' },
    s4: { gapSize: 'medium' },
  },
};

export function blankCourse() {
  return {
    mode: 'plumbing',
    viewBox: '0 0 520 720',
    wall: {
      title: 'Your course',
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

export function cloneCourse(c) {
  return JSON.parse(JSON.stringify(c));
}
