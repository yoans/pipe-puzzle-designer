import {
  getBuiltin,
  allCourseTabs,
  getSaved,
  deleteSaved,
  loadSession,
  saveSession,
  loadPrefs,
  savePrefs,
  cloneCourse,
  createUserTab,
  builtinsFor,
} from './courses.js';
import {
  syncIds,
  inBay,
  snapPoint,
  drawFixedPipe,
  previewPath,
  angledSnap,
  stamp,
  setRunType,
  deleteRun,
  deleteCorner,
  hitRun,
  hitCorner,
  checkCourse,
  undoEdges,
  toggleValveOnEdge,
  designMetrics,
} from './graph.js';
import { render, svgPt } from './render.js';
import {
  emptySocketState,
  emptyCapState,
  defaultParams,
  pieceForSocket,
} from './lib/engine.js';

const prefs = loadPrefs();
const state = {
  domain: prefs.domain === 'electrical' ? 'electrical' : 'plumbing',
  mode: 'try',
  courseId: 'tutorial',
  tool: 'draw',
  course: null,
  sockets: {},
  caps: {},
  valves: {},
  zoom: 1,
  selectedEdge: null,
  undoStack: [],
  drag: null,
  skipClick: false,
  lastCheck: null,
  lastMetrics: null,
  guide: null,
  dirty: false,
};

const params = {
  ...defaultParams(state.domain === 'electrical' ? 'electrical' : 'plumbing'),
  showSpill: prefs.showSpill !== false,
};

const $ = (id) => document.getElementById(id);
const svg = $('wall');
let saveTimer = null;

function isElec() {
  return state.domain === 'electrical' || state.course?.mode === 'electrical';
}

function say(msg) {
  const el = $('live');
  el.textContent = '';
  requestAnimationFrame(() => { el.textContent = msg; });
}

function syncValves(course) {
  for (const edge of course.edges || []) {
    if (edge.valve && !state.valves[edge.id]) {
      state.valves[edge.id] = 'open';
    }
  }
  for (const id of Object.keys(state.valves)) {
    if (!course.edges?.some((e) => e.id === id && e.valve)) {
      delete state.valves[id];
    }
  }
}

function syncCaps(course) {
  for (const id of Object.keys(course.sockets || {})) {
    if (!state.caps[id]) state.caps[id] = { from: false, to: false };
  }
  for (const id of Object.keys(state.caps)) {
    if (!course.sockets?.[id]) delete state.caps[id];
  }
}

function markDirty() {
  state.dirty = true;
  scheduleAutosave();
}

function scheduleAutosave() {
  clearTimeout(saveTimer);
  const status = $('save-status');
  if (status) status.textContent = 'Saving…';
  saveTimer = setTimeout(persistNow, 280);
}

function persistNow() {
  if (!state.courseId || !state.course) return;
  saveSession(state.courseId, {
    mode: state.mode,
    tool: state.tool,
    zoom: state.zoom,
    sockets: state.sockets,
    valves: state.valves,
    caps: state.caps,
    // Persist layout edits for blank / custom walls
    course: cloneCourse(state.course),
  });
  state.dirty = false;
  const status = $('save-status');
  if (status) status.textContent = 'Saved on this computer';
}

function applyZoom() {
  const vb = (state.course?.viewBox || '0 0 520 720').split(/\s+/).map(Number);
  const vw = vb[2] || 520;
  const vh = vb[3] || 720;
  const scroll = $('wall-scroll');
  const availW = Math.max((scroll?.clientWidth || 640) - 32, 280);
  const availH = Math.max((scroll?.clientHeight || 480) - 32, 240);
  const fit = Math.min(availW / vw, availH / vh);
  const px = Math.max(fit * state.zoom, 0.25);
  svg.style.width = `${Math.round(vw * px)}px`;
  svg.style.height = `${Math.round(vh * px)}px`;
  const label = $('zoom-label');
  if (label) label.textContent = `${Math.round(state.zoom * 100)}%`;
}

function setZoom(z) {
  state.zoom = Math.min(2.5, Math.max(0.5, Math.round(z * 100) / 100));
  applyZoom();
  markDirty();
}

function applyDomainChrome() {
  document.body.classList.toggle('domain-electrical', state.domain === 'electrical');
  document.body.classList.toggle('domain-plumbing', state.domain !== 'electrical');
  const btn = $('btn-domain');
  if (btn) {
    btn.textContent = state.domain === 'electrical'
      ? 'Switch to pipe puzzle design'
      : 'Switch to electrical puzzle design';
    btn.classList.toggle('elec', state.domain === 'electrical');
  }
  const wip = $('elec-wip-banner');
  if (wip) wip.hidden = state.domain !== 'electrical';
  $('app-title').textContent = state.domain === 'electrical'
    ? 'Electrical Puzzle Designer'
    : 'Pipe Puzzle Designer';
  $('app-sub').textContent = state.domain === 'electrical'
    ? 'Brainstorm Phase 2: wires, switches, and lights. Rules are flexible — invent freely.'
    : 'Plan the museum pipe wall before you build it. Play like a kid, then edit the layout.';
  $('tab-strip-label').textContent = 'Example designs';
  const spillLabel = $('spill-toggle-label');
  if (spillLabel) {
    spillLabel.textContent = state.domain === 'electrical'
      ? 'Show open-wire / short feedback'
      : 'Show spills from open pipe ends';
  }
}

function refreshCourseTabs() {
  const el = $('courses');
  el.innerHTML = '';
  for (const c of allCourseTabs(state.domain)) {
    const wrap = document.createElement('div');
    wrap.className = 'course-tab-wrap' + (c.saved ? ' saved' : '');
    wrap.setAttribute('role', 'presentation');

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'course-tab' + (c.saved ? ' saved' : '');
    btn.dataset.course = c.id;
    btn.setAttribute('role', 'tab');
    btn.textContent = c.tab;
    if (c.saved) btn.title = 'Your design';
    btn.addEventListener('click', () => loadCourse(c.id));
    wrap.appendChild(btn);

    if (c.saved) {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'tab-del';
      del.title = 'Delete this design';
      del.setAttribute('aria-label', `Delete ${c.tab}`);
      del.textContent = '×';
      del.addEventListener('click', () => deleteUserTab(c.id));
      wrap.appendChild(del);
    }

    el.appendChild(wrap);
  }
  const neu = document.createElement('button');
  neu.type = 'button';
  neu.id = 'btn-new-tab';
  neu.className = 'tab-new';
  neu.title = 'Start a new blank design';
  neu.textContent = '+ New';
  neu.addEventListener('click', newTab);
  el.appendChild(neu);
  highlightTab();
}

function deleteUserTab(id) {
  deleteSaved(id);
  const fallback = builtinsFor(state.domain)[0]?.id || 'tutorial';
  if (state.courseId === id) loadCourse(fallback);
  else refreshCourseTabs();
  say('Design deleted');
}

function highlightTab() {
  document.querySelectorAll('.course-tab').forEach((b) => {
    b.classList.toggle('on', b.dataset.course === state.courseId);
  });
}

function switchDomain() {
  persistNow();
  state.domain = state.domain === 'electrical' ? 'plumbing' : 'electrical';
  Object.assign(params, defaultParams(state.domain === 'electrical' ? 'electrical' : 'plumbing'), {
    showSpill: params.showSpill,
  });
  savePrefs({ ...loadPrefs(), domain: state.domain, showSpill: params.showSpill });
  applyDomainChrome();
  refreshCourseTabs();
  const first = builtinsFor(state.domain)[0];
  loadCourse(first.id);
  setMode('try');
}

function newTab() {
  persistNow();
  const entry = createUserTab(state.domain);
  refreshCourseTabs();
  loadCourse(entry.id);
  setMode('design');
  say('New blank design — draw on the wall');
}

function setGuide(title, body, steps) {
  $('guide-title').textContent = title;
  $('guide-body').textContent = body;
  const ol = $('guide-steps');
  ol.innerHTML = '';
  if (steps?.length) {
    ol.hidden = false;
    for (const s of steps) {
      const li = document.createElement('li');
      li.textContent = s;
      ol.appendChild(li);
    }
  } else {
    ol.hidden = true;
  }
}

function syncSpillChecks() {
  const on = params.showSpill !== false;
  const a = $('chk-spills');
  const b = $('chk-spills-design');
  if (a) a.checked = on;
  if (b) b.checked = on;
}

function loadCourse(id) {
  persistNow();

  const saved = getSaved(id);
  const session = loadSession(id);

  if (saved) {
    state.courseId = saved.id;
    state.course = session?.course ? cloneCourse(session.course) : cloneCourse(saved.course);
    state.domain = state.course.mode === 'electrical' ? 'electrical' : 'plumbing';
    state.guide = {
      guideTitle: saved.name,
      guideBody: 'Your design — progress restores when you come back. Use Edit to change the layout.',
      steps: [
        'Click dotted segments to place or remove pieces.',
        isElec()
          ? 'Click a switch to open or close the circuit.'
          : 'Click either end of a gap to toggle a cap.',
        'Edits autosave on this computer.',
      ],
    };
  } else {
    const entry = getBuiltin(id);
    state.courseId = entry.id;
    state.course = session?.course ? cloneCourse(session.course) : entry.course();
    state.domain = entry.domain || (state.course.mode === 'electrical' ? 'electrical' : 'plumbing');
    state.guide = entry;
  }

  Object.assign(params, defaultParams(isElec() ? 'electrical' : 'plumbing'), {
    showSpill: params.showSpill,
  });
  applyDomainChrome();

  syncIds(state.course);
  state.sockets = {
    ...emptySocketState(state.course),
    ...(session?.sockets || saved?.sockets || {}),
  };
  state.valves = { ...(session?.valves || saved?.valves || {}) };
  state.caps = {
    ...emptyCapState(state.course),
    ...(session?.caps || saved?.caps || {}),
  };
  syncValves(state.course);
  syncCaps(state.course);
  state.zoom = session?.zoom
    || (id === 'hose' ? 1.25 : id === 'blank' || id?.startsWith('saved-') ? 1.15 : 1);
  state.selectedEdge = null;
  state.undoStack = [];
  state.drag = null;
  state.lastCheck = null;
  state.lastMetrics = null;
  $('run-editor').hidden = true;
  highlightTab();
  updateGuideForMode();
  updateDomainCopy();
  paint();
  requestAnimationFrame(applyZoom);
}

function updateDomainCopy() {
  const body = $('goal-card-body');
  const note = $('cap-note');
  if (isElec()) {
    if (body) {
      body.textContent = 'Get power from PANEL to LIGHT (and FAN if present). Click dotted wire gaps to place the matching color. Click switches on/off. Wrong colors will not complete the circuit.';
    }
    if (note) {
      note.innerHTML = '<strong>Switches</strong> sit on a wire run — click to open or close. Open wires that are powered show a spark warning.';
    }
  } else {
    if (body) {
      body.textContent = 'Get water from WATER IN to GOAL. Click a dotted segment to snap it in; click again to remove. Click either end to toggle a cap.';
    }
    if (note) {
      note.innerHTML = '<strong>Caps</strong> are faint pink marks at either end of a gap — hover to see them clearly, then click to plug (clears any pipe). Middle of the gap places/removes a piece.';
    }
  }
}

function updateGuideForMode() {
  const g = state.guide || getBuiltin(builtinsFor(state.domain)[0].id);
  if (state.mode === 'design') {
    if (isElec()) {
      setGuide(
        'Edit — invent an electrical layout (WIP)',
        'Work in progress. Draw conduit, turn runs into wire gaps (pick a color), stamp Panel and Light. Use Delete to remove runs or corners.',
        [
          'Draw, then Make gap and pick a wire color in the yellow bar.',
          'Stamp Panel (source) and Light (load). Optional: Open wire ends.',
          'Delete mode removes a run or corner. Switch tool adds a switch on a fixed run.',
        ],
      );
    } else {
      setGuide(
        'Edit wall — draw the layout kids will play',
        'Dark lines are fixed PVC. Dotted segments are slots kids click to fill. Changes autosave on this computer.',
        [
          'Draw pipe, then Make gap on runs kids should fill.',
          'Add Water in and Goal. Optional: Spill end or Valve.',
          'Delete mode removes a run or corner. Switch to Play to test.',
        ],
      );
    }
  } else {
    setGuide(g.guideTitle, g.guideBody, g.steps);
  }
}

function setMode(mode) {
  state.mode = mode;
  state.drag = null;
  state.selectedEdge = null;
  $('run-editor').hidden = true;
  document.querySelectorAll('.mode').forEach((b) => {
    b.classList.toggle('on', b.dataset.mode === mode);
  });
  $('design-tools').hidden = mode !== 'design';
  $('play-panel').hidden = mode !== 'try';
  $('design-panel').hidden = mode !== 'design';
  $('panel-title').textContent = mode === 'design' ? 'Design check' : 'How this wall is doing';
  $('panel-lead').textContent = mode === 'design'
    ? 'These checks answer: is this layout ready to build?'
    : 'While you play, this side tracks water and spills.';

  state.tool = 'draw';
  document.body.classList.toggle('drawing', mode === 'design' && state.tool === 'draw');
  document.querySelectorAll('.tool').forEach((b) => {
    b.classList.toggle('on', b.dataset.tool === state.tool);
  });
  updateGuideForMode();
  markDirty();
  paint();
  requestAnimationFrame(applyZoom);
}

function setCheck(id, status, label) {
  const el = $(id);
  if (!el) return;
  el.className = status;
  const mark = el.querySelector('.ck-mark');
  if (mark) {
    mark.textContent = status === 'pass' ? '✓' : status === 'fail' ? '✗' : '·';
  }
  if (label) {
    const text = el.childNodes[el.childNodes.length - 1];
    if (text) text.textContent = ` ${label}`;
  }
}

function updatePanel(check, metrics) {
  const m = metrics;
  setCheck(
    'ck-solvable',
    m.solvable ? 'pass' : 'fail',
    m.solvable ? 'Kids can solve it with the right pieces' : 'Not solvable yet — check connections',
  );
  if (m.minPieces == null) {
    setCheck('ck-min', 'fail', 'No path from water to goal');
  } else if (m.meetsMin) {
    setCheck('ck-min', 'pass', `Shortest path uses ${m.minPieces} pieces (need ≥${m.targetMin})`);
  } else {
    setCheck('ck-min', 'fail', `Shortest path only ${m.minPieces} — need ≥${m.targetMin}`);
  }
  setCheck(
    'ck-spill',
    m.spillEnds > 0 ? 'pass' : 'soft',
    m.spillEnds > 0
      ? `${m.spillEnds} spill end${m.spillEnds === 1 ? '' : 's'} for wrong turns`
      : 'No spill ends yet — optional decoy branch',
  );
  setCheck(
    'ck-goal',
    m.supplies > 0 && m.goals > 0 ? 'pass' : 'fail',
    m.supplies > 0 && m.goals > 0
      ? (isElec() ? 'Has panel + light' : 'Has water in + goal')
      : (isElec() ? 'Add Panel and a Light' : 'Add Water in and a Goal'),
  );
  const led = m.led || { total: 0, budget: 24, ok: false, tight: false, gaps: 0, spills: 0, goals: 0, supplies: 0 };
  if (led.total === 0) {
    setCheck('ck-led', 'soft', 'No LED sites yet — draw pipe, add gaps, spill ends, or a goal');
  } else if (led.ok) {
    setCheck(
      'ck-led',
      'pass',
      `${led.total} LED address${led.total === 1 ? '' : 'es'} (≤${led.budget} budget) — flow feedback is feasible`,
    );
  } else if (led.tight) {
    setCheck(
      'ck-led',
      'soft',
      `${led.total} LED addresses — over the ${led.budget} comfort budget; still doable with care`,
    );
  } else {
    setCheck(
      'ck-led',
      'fail',
      `${led.total} LED addresses — too many for one simple controller zone (budget ${led.budget})`,
    );
  }

  $('m-gaps').textContent = m.gapCount
    ? `${m.gapCount} (${m.gaps.short} short · ${m.gaps.medium} med · ${m.gaps.long} long)`
    : '0';
  $('m-path').textContent = m.minPieces == null ? '—' : `${m.minPieces} pieces`;
  $('m-target').textContent = `at least ${m.targetMin}`;
  $('m-spills').textContent = String(m.spillEnds);
  $('m-valves').textContent = String(m.valves);
  const ledDetail = led.total
    ? `${led.total} (${led.gaps} gap · ${led.fixed || 0} fixed · ${led.spills} spill · ${led.goals} goal · ${led.supplies} supply)`
    : '0';
  if ($('m-leds')) $('m-leds').textContent = ledDetail;
  $('m-io').textContent = `${m.io.totalInputs} in / ${m.io.totalOutputs} out`;

  $('st-goal').textContent = check?.goalReached
    ? (isElec() ? 'Load: lit!' : 'Goal: reached — water made it!')
    : (isElec() ? 'Load: not lit yet' : 'Goal: not yet');
  $('st-goal').className = check?.goalReached ? 'ok' : '';
  const spillN = check?.spills || 0;
  const warnN = check?.play?.warnings?.length || 0;
  $('st-spill').textContent = !params.showSpill
    ? (isElec() ? 'Open-wire: hidden' : 'Spill animation: hidden')
    : isElec()
      ? (warnN || spillN ? `Open wire: ${(warnN || spillN)} warning(s)` : 'Open wire: none')
      : spillN
        ? `Spills: ${spillN} dripping`
        : 'Spills: none';
  $('st-spill').className = ((spillN || warnN) && params.showSpill) ? 'warn' : '';
  const placed = Object.values(state.sockets).filter((p) => p && p !== 'empty').length;
  $('st-pieces').textContent = `Pieces on wall: ${placed}`;
  if ($('st-leds')) {
    $('st-leds').textContent = led.total
      ? `LED addresses: ${led.total} (gaps + fixed pipe + spills + goals + supplies)`
      : 'LED addresses: 0';
  }
  $('win').hidden = !check?.goalReached;
  $('win').textContent = isElec() ? 'Circuit complete!' : 'Goal reached — water made it!';
}

function playHint(check) {
  if (!check) return 'Click a dotted segment to place a piece.';
  if (check.goalReached) {
    return isElec()
      ? 'Nice — the load lit up. Clear and try again, or invent a new layout in Edit.'
      : 'Nice — water reached the goal. Clear and try again, or open another design.';
  }
  const spill = params.showSpill && check.play?.spills?.[0];
  const warn = params.showSpill && check.play?.warnings?.[0];
  if (spill || warn) {
    const label = (spill || warn).label;
    return isElec()
      ? `Open conductor at “${label}.” Close a switch, remove that wire, or leave the gap empty.`
      : `Water is spilling at “${label}.” Close the valve, leave that segment empty, or click an end to put a cap on.`;
  }
  const empty = Object.keys(state.course.sockets || {}).filter(
    (id) => !state.sockets[id] || state.sockets[id] === 'empty',
  );
  if (empty.length) {
    return `Still ${empty.length} empty gap${empty.length === 1 ? '' : 's'}. Click one to place; click again to remove.`;
  }
  return isElec()
    ? 'Wires are in, but the load is not lit yet. Check colors and switches.'
    : 'Pieces are in, but water has not reached the goal yet. Try another route, or close a valve / add a cap.';
}

function paint() {
  const check = state.drag
    ? state.lastCheck
    : checkCourse(state.course, state.sockets, params, state.valves, state.caps);
  const metrics = state.drag
    ? state.lastMetrics
    : designMetrics(state.course, params);
  if (!state.drag) {
    state.lastCheck = check;
    state.lastMetrics = metrics;
  }

  render(svg, state.course, {
    socketState: state.sockets,
    result: check?.play,
    selectedEdge: state.selectedEdge,
    previewPts: state.drag?.preview,
    showGrid: state.mode === 'design' && state.tool === 'draw',
    valveState: state.valves,
    capState: state.caps,
    showSpill: params.showSpill !== false,
  });

  updatePanel(check, metrics);
  applyZoom();

  const hintEl = $('tool-hint');
  const designHints = {
    draw: isElec()
      ? 'Drag to draw conduit (snaps to 45°). Hold Shift for any angle.'
      : 'Drag to draw pipe (snaps to 45°). Hold Shift for any angle.',
    gap: isElec()
      ? 'Click a fixed run to make a wire gap, then pick a color in the yellow bar.'
      : 'Click a fixed pipe to turn it into a dotted gap. Use the yellow bar for Short / Medium / Long.',
    water: 'Click where city water enters.',
    goal: 'Click where the hose, sink, or drain should be.',
    spill: 'Click an open pipe end that should drip if kids send water the wrong way.',
    valve: 'Click a fixed pipe to add a valve. In Play, click it to open or close.',
    source: 'Click where the electrical panel / power source sits.',
    load: 'Click where a light (or other load) should be.',
    switch: 'Click a fixed conduit run to add a switch (on/off).',
    open: 'Click an open wire end — sparks if power reaches it.',
    erase: 'Delete mode — click a pipe run or corner to remove it.',
  };

  if (state.mode === 'design') {
    hintEl.textContent = designHints[state.tool] || '';
    hintEl.className = 'hint';
  } else {
    hintEl.textContent = playHint(check);
    hintEl.className = check?.goalReached ? 'hint ok' : (params.showSpill && check?.spills) ? 'hint warn' : 'hint';
  }
}

function setTool(tool) {
  state.tool = tool;
  state.drag = null;
  document.body.classList.toggle('drawing', state.mode === 'design' && tool === 'draw');
  document.querySelectorAll('.tool').forEach((b) => {
    b.classList.toggle('on', b.dataset.tool === tool);
  });
  paint();
}

function selectEdge(id) {
  if (state.mode !== 'design') return;
  state.selectedEdge = id;
  $('run-editor').hidden = !id;
  paint();
}

function clearCapsOn(socketId) {
  state.caps[socketId] = { from: false, to: false };
}

function onSocketClick(socketId) {
  const current = state.sockets[socketId] ?? 'empty';
  if (current !== 'empty') {
    state.sockets[socketId] = 'empty';
    say('Pipe removed');
  } else {
    // Pipe and caps cannot share a gap — placing a pipe clears caps
    clearCapsOn(socketId);
    state.sockets[socketId] = pieceForSocket(state.course, socketId);
    say('Pipe placed');
  }
  markDirty();
  paint();
}

function toggleCap(socketId, which) {
  if (!state.caps[socketId]) state.caps[socketId] = { from: false, to: false };
  const turningOn = !state.caps[socketId][which];
  if (turningOn) {
    // Cap replaces pipe in this gap
    if (state.sockets[socketId] && state.sockets[socketId] !== 'empty') {
      state.sockets[socketId] = 'empty';
    }
    state.caps[socketId][which] = true;
    say('Cap on — pipe cleared from this gap');
  } else {
    state.caps[socketId][which] = false;
    say('Cap off');
  }
  markDirty();
  paint();
}

function toggleValve(edgeId) {
  state.valves[edgeId] = state.valves[edgeId] === 'closed' ? 'open' : 'closed';
  say(state.valves[edgeId] === 'closed' ? 'Valve closed — water stops here' : 'Valve open');
  markDirty();
  paint();
}

function showSolution() {
  for (const id of Object.keys(state.course.sockets || {})) {
    state.sockets[id] = pieceForSocket(state.course, id);
  }
  for (const edge of state.course.edges || []) {
    if (edge.valve) state.valves[edge.id] = 'open';
  }
  state.caps = emptyCapState(state.course);
  say('Filled every gap (valves open, caps off)');
  markDirty();
  paint();
}

function clearPieces() {
  state.sockets = emptySocketState(state.course);
  state.caps = emptyCapState(state.course);
  markDirty();
  paint();
}

function setShowSpill(on) {
  params.showSpill = on;
  savePrefs({ ...loadPrefs(), showSpill: on });
  syncSpillChecks();
  paint();
}

/* —— UI wiring —— */
applyDomainChrome();
refreshCourseTabs();
syncSpillChecks();

document.querySelectorAll('.mode').forEach((b) => {
  b.addEventListener('click', () => setMode(b.dataset.mode));
});

document.querySelectorAll('.tool').forEach((b) => {
  b.addEventListener('click', () => setTool(b.dataset.tool));
});

$('btn-domain')?.addEventListener('click', switchDomain);

$('btn-reset-pieces').addEventListener('click', clearPieces);
$('btn-solve').addEventListener('click', showSolution);

$('zoom-in').addEventListener('click', () => setZoom(state.zoom + 0.15));
$('zoom-out').addEventListener('click', () => setZoom(state.zoom - 0.15));
$('zoom-fit').addEventListener('click', () => setZoom(1));

$('chk-spills')?.addEventListener('change', (e) => setShowSpill(e.target.checked));
$('chk-spills-design')?.addEventListener('change', (e) => setShowSpill(e.target.checked));

// Keep wheel scroll inside the canvas (don't bubble to page)
$('wall-scroll')?.addEventListener('wheel', (e) => {
  e.stopPropagation();
}, { passive: true });

$('run-editor').addEventListener('click', (e) => {
  const kind = e.target.closest('[data-run]')?.dataset.run;
  if (!kind || !state.selectedEdge) return;
  if (kind === 'delete') deleteRun(state.course, state.selectedEdge);
  else setRunType(state.course, state.selectedEdge, kind);
  selectEdge(null);
  const labels = {
    fixed: 'fixed',
    short: 'short gap',
    medium: 'medium gap',
    long: 'long gap',
    wire_black: 'black wire',
    wire_white: 'white wire',
    wire_green: 'green wire',
    wire_red: 'red wire',
  };
  say(kind === 'delete' ? 'Deleted' : `Set to ${labels[kind] || kind}`);
  markDirty();
  paint();
});

$('run-done').addEventListener('click', () => selectEdge(null));

$('link-undo').addEventListener('click', () => {
  const ids = state.undoStack.pop();
  if (!ids?.length) return;
  undoEdges(state.course, ids);
  say('Undone');
  markDirty();
  paint();
});

svg.addEventListener('click', (e) => {
  if (state.skipClick) {
    state.skipClick = false;
    return;
  }

  // Prefer caps even when a corner/gap hit sits on top in the SVG stack
  const stack = document.elementsFromPoint(e.clientX, e.clientY);
  const capEl = stack.map((el) => el.closest?.('[data-cap]')).find(Boolean);
  if (capEl) {
    toggleCap(capEl.dataset.cap, capEl.dataset.capEnd);
    return;
  }

  const valve = e.target.closest('[data-valve]')
    || stack.map((el) => el.closest?.('[data-valve]')).find(Boolean);
  if (valve) {
    toggleValve(valve.dataset.valve);
    return;
  }

  const gap = e.target.closest('[data-socket]')
    || stack.map((el) => el.closest?.('[data-socket]')).find(Boolean);
  if (gap) {
    onSocketClick(gap.dataset.socket);
    return;
  }

  if (state.mode !== 'design') return;

  const pt = svgPt(svg, e.clientX, e.clientY);
  const bay = state.course.wall.bay;
  if (!inBay(pt.x, pt.y, bay)) {
    selectEdge(null);
    return;
  }

  if (state.tool === 'erase') {
    const run = e.target.closest('[data-edge]')?.dataset.edge || hitRun(state.course, pt.x, pt.y);
    if (run) {
      deleteRun(state.course, run);
      selectEdge(null);
      say('Removed pipe');
      markDirty();
      paint();
      return;
    }
    const corner = e.target.closest('[data-corner]')?.dataset.corner || hitCorner(state.course, pt.x, pt.y);
    if (corner) {
      deleteCorner(state.course, corner);
      say('Removed corner');
      markDirty();
      paint();
    }
    return;
  }

  if (state.tool === 'valve' || state.tool === 'switch') {
    const run = e.target.closest('[data-edge]')?.dataset.edge || hitRun(state.course, pt.x, pt.y);
    if (!run) return;
    const action = toggleValveOnEdge(state.course, run);
    if (action === 'added') {
      state.valves[run] = 'open';
      say(isElec() ? 'Switch added' : 'Valve added');
    } else if (action === 'removed') {
      delete state.valves[run];
      say(isElec() ? 'Switch removed' : 'Valve removed');
    } else {
      say(isElec() ? 'Switches go on fixed conduit, not gaps' : 'Valves go on fixed pipe, not on gaps');
    }
    markDirty();
    paint();
    return;
  }

  if (['water', 'goal', 'spill', 'source', 'load', 'open'].includes(state.tool)) {
    stamp(state.course, state.tool, pt.x, pt.y);
    const msgs = {
      water: 'Water in placed',
      goal: 'Goal placed',
      spill: 'Spill end placed',
      source: 'Panel placed',
      load: 'Light placed',
      open: 'Open wire end placed',
    };
    say(msgs[state.tool] || 'Placed');
    markDirty();
    paint();
    return;
  }

  const run = e.target.closest('[data-edge]')?.dataset.edge || hitRun(state.course, pt.x, pt.y, 16);
  if (run) {
    if (state.tool === 'gap') {
      const edge = state.course.edges.find((ed) => ed.id === run);
      if (edge && !edge.socket) {
        setRunType(state.course, run, isElec() ? 'wire_black' : 'medium');
        say(isElec()
          ? 'Made a black wire gap — use the yellow bar to change color'
          : 'Made a Medium gap — use the yellow bar to change size');
        markDirty();
      }
    }
    selectEdge(run);
  } else {
    selectEdge(null);
  }
});

svg.addEventListener('pointerdown', (e) => {
  if (state.mode !== 'design' || state.tool !== 'draw') return;
  if (e.target.closest('[data-socket]')) return;
  if (e.target.closest('[data-valve]')) return;
  if (e.target.closest('[data-cap]')) return;

  const pt = svgPt(svg, e.clientX, e.clientY);
  const bay = state.course.wall.bay;
  if (!inBay(pt.x, pt.y, bay)) return;

  const s = snapPoint(pt.x, pt.y, bay);
  state.drag = {
    x0: s.x, y0: s.y, x1: s.x, y1: s.y,
    preview: [{ x: s.x, y: s.y }],
    moved: false,
  };
  document.body.classList.add('drawing');
  svg.setPointerCapture(e.pointerId);
  e.preventDefault();
});

svg.addEventListener('pointermove', (e) => {
  if (!state.drag) return;
  const pt = svgPt(svg, e.clientX, e.clientY);
  const bay = state.course.wall.bay;
  const raw = snapPoint(pt.x, pt.y, bay);
  // Default: snap to H / V / 45°. Hold Shift for any grid angle.
  const a = angledSnap(state.drag.x0, state.drag.y0, raw.x, raw.y, e.shiftKey);
  const end = snapPoint(a.x1, a.y1, bay);
  state.drag.x1 = end.x;
  state.drag.y1 = end.y;
  state.drag.preview = previewPath(state.drag.x0, state.drag.y0, end.x, end.y);
  if (Math.hypot(end.x - state.drag.x0, end.y - state.drag.y0) > 6) state.drag.moved = true;
  paint();
});

svg.addEventListener('pointerup', () => {
  if (!state.drag) return;
  if (state.drag.moved) {
    const added = drawFixedPipe(
      state.course,
      state.drag.x0, state.drag.y0,
      state.drag.x1, state.drag.y1,
    );
    if (added.length) {
      state.undoStack.push(added);
      say('Pipe drawn — use Make gap for a clickable slot');
      markDirty();
    }
    state.skipClick = true;
  }
  state.drag = null;
  document.body.classList.toggle('drawing', state.mode === 'design' && state.tool === 'draw');
  paint();
});

svg.addEventListener('pointercancel', () => {
  state.drag = null;
  document.body.classList.toggle('drawing', state.mode === 'design' && state.tool === 'draw');
  paint();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') selectEdge(null);
  if ((e.key === '+' || e.key === '=') && !e.ctrlKey && !e.metaKey) {
    if (e.target.closest('input,textarea')) return;
    setZoom(state.zoom + 0.15);
  }
  if (e.key === '-' && !e.ctrlKey && !e.metaKey) {
    if (e.target.closest('input,textarea')) return;
    setZoom(state.zoom - 0.15);
  }
});

window.addEventListener('resize', () => applyZoom());
window.addEventListener('beforeunload', () => persistNow());

const startId = builtinsFor(state.domain)[0]?.id || 'tutorial';
loadCourse(startId);
setMode('try');
