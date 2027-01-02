const STORAGE_KEY = 'ai-pitch-coach-data-v1';

const DEFAULT_HITTERS = [
  { id: 'h1', name: 'Riley Carter', role: 'The first-pitch hunter', handedness: 'Right', aggression: 84, chase: 62, discipline: 39, highPitch: 73, lowPitch: 48, insidePref: 69, outsidePref: 42, contact: 66, miss: 37, twoStrike: 75 },
  { id: 'h2', name: 'Morgan Lee', role: 'The patient table-setter', handedness: 'Left', aggression: 31, chase: 19, discipline: 88, highPitch: 42, lowPitch: 58, insidePref: 36, outsidePref: 63, contact: 82, miss: 19, twoStrike: 79 },
  { id: 'h3', name: 'Avery Brooks', role: 'The high-ball hitter', handedness: 'Right', aggression: 67, chase: 51, discipline: 54, highPitch: 91, lowPitch: 27, insidePref: 57, outsidePref: 45, contact: 73, miss: 28, twoStrike: 58 },
  { id: 'h4', name: 'Jordan Kim', role: 'The opposite-field reader', handedness: 'Switch', aggression: 44, chase: 28, discipline: 77, highPitch: 39, lowPitch: 69, insidePref: 31, outsidePref: 88, contact: 78, miss: 22, twoStrike: 86 },
  { id: 'h5', name: 'Taylor Price', role: 'The low-ball slugger', handedness: 'Right', aggression: 78, chase: 73, discipline: 36, highPitch: 32, lowPitch: 92, insidePref: 81, outsidePref: 34, contact: 59, miss: 49, twoStrike: 43 },
  { id: 'h6', name: 'Casey Nguyen', role: 'The zone-control hitter', handedness: 'Left', aggression: 39, chase: 14, discipline: 94, highPitch: 64, lowPitch: 56, insidePref: 52, outsidePref: 57, contact: 85, miss: 16, twoStrike: 91 },
  { id: 'h7', name: 'Parker Diaz', role: 'The inside-pitch puller', handedness: 'Right', aggression: 72, chase: 58, discipline: 47, highPitch: 58, lowPitch: 41, insidePref: 94, outsidePref: 23, contact: 68, miss: 41, twoStrike: 52 },
  { id: 'h8', name: 'Quinn Foster', role: 'The away-pitch specialist', handedness: 'Switch', aggression: 53, chase: 35, discipline: 68, highPitch: 47, lowPitch: 76, insidePref: 25, outsidePref: 93, contact: 88, miss: 15, twoStrike: 82 },
  { id: 'h9', name: 'Drew Bennett', role: 'The all-or-nothing swinger', handedness: 'Left', aggression: 96, chase: 89, discipline: 21, highPitch: 81, lowPitch: 84, insidePref: 77, outsidePref: 72, contact: 46, miss: 67, twoStrike: 34 }
];

const TRAITS = [
  ['aggression', 'Aggressiveness'], ['chase', 'Chase tendency'], ['discipline', 'Strike-zone discipline'],
  ['highPitch', 'High-pitch preference'], ['lowPitch', 'Low-pitch preference'], ['insidePref', 'Inside-pitch preference'],
  ['outsidePref', 'Outside-pitch preference'], ['contact', 'Contact ability'], ['miss', 'Swing-and-miss tendency'], ['twoStrike', 'Two-strike approach']
];

const HEIGHT_NAMES = ['High', 'Upper', 'Middle', 'Lower', 'Low'];
const PITCH_TYPES = ['Fastball', 'Change Up', 'Curve Ball', 'Screwball', 'Rise', 'Drop'];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const state = loadState();
if (new URLSearchParams(window.location.search).has('devicePreview')) {
  document.documentElement.classList.add('device-preview');
}
let activeView = 'home';
let selectedLocation = { row: 2, col: 3 };
let selectedProfileId = state.selectedHitterId;

const byId = (id) => document.getElementById(id);
const activeHitter = () => state.hitters.find((hitter) => hitter.id === state.selectedHitterId) || state.hitters[0];
const activeBattingSide = (hitter) => hitter.handedness === 'Switch' ? state.switchSides[hitter.id] === 'Left' ? 'Left' : 'Right' : hitter.handedness;
const isInsideColumn = (hitter, col) => activeBattingSide(hitter) === 'Left' ? col <= 2 : col >= 4;

function horizontalLabels(hitter) {
  const labels = ['BALL', 'RIVER', 'OUT', 'MIDDLE', 'OUT', 'RIVER', 'BALL'];
  return activeBattingSide(hitter) === 'Left' ? labels : labels.reverse();
}

function horizontalLocation(hitter, col) {
  const labels = ['Ball', 'River', 'Out', 'Middle', 'Out', 'River', 'Ball'];
  return activeBattingSide(hitter) === 'Left' ? labels[6 - col] : labels[col];
}

function updateZoneOrientation(hitter) {
  const labels = horizontalLabels(hitter);
  byId('zone-all-labels').querySelectorAll('span').forEach((label, index) => { label.textContent = labels[index]; });
  byId('zone-inner-labels').querySelectorAll('span').forEach((label, index) => { label.textContent = labels[index + 2]; });
  byId('zone-wrap').classList.toggle('is-left', activeBattingSide(hitter) === 'Left');
}

function loadState() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { saved = {}; }
  const savedHitters = Array.isArray(saved.hitters) ? saved.hitters : [];
  const hitters = DEFAULT_HITTERS.map((defaults) => {
    const stored = savedHitters.find((hitter) => hitter.id === defaults.id) || {};
    const profile = { ...defaults, ...stored, id: defaults.id };
    for (const [key] of TRAITS) profile[key] = clamp(Number(profile[key]) || 0, 0, 100);
    profile.name = String(profile.name || defaults.name).slice(0, 28);
    profile.role = String(profile.role || defaults.role).slice(0, 48);
    if (!['Left', 'Right', 'Switch'].includes(profile.handedness)) profile.handedness = defaults.handedness;
    return profile;
  });
  const savedSession = saved.session && typeof saved.session === 'object' ? saved.session : {};
  const savedHitterIndex = hitters.findIndex((hitter) => hitter.id === saved.selectedHitterId);
  const batterIndex = Number.isInteger(savedSession.batterIndex)
    ? clamp(savedSession.batterIndex, 0, hitters.length - 1)
    : Math.max(0, savedHitterIndex);
  return {
    hitters,
    selectedHitterId: hitters[batterIndex].id,
    switchSides: saved.switchSides && typeof saved.switchSides === 'object' && !Array.isArray(saved.switchSides) ? saved.switchSides : {},
    session: {
      balls: clamp(Number(savedSession.balls) || 0, 0, 3),
      strikes: clamp(Number(savedSession.strikes) || 0, 0, 2),
      outs: clamp(Number(savedSession.outs) || 0, 0, 2),
      inning: clamp(Math.floor(Number(savedSession.inning) || 1), 1, 7),
      batterIndex,
      pitchType: PITCH_TYPES.includes(savedSession.pitchType) ? savedSession.pitchType : PITCH_TYPES[0],
      totalRuns: Math.max(0, Math.floor(Number(savedSession.totalRuns) || 0)),
      pitchesInInning: Math.max(0, Math.floor(Number(savedSession.pitchesInInning) || 0)),
      pitchesTotal: Math.max(0, Math.floor(Number(savedSession.pitchesTotal) || 0)),
      gameComplete: Boolean(savedSession.gameComplete),
      bases: Array.from({ length: 3 }, (_, index) => {
        const runnerId = Array.isArray(savedSession.bases) ? savedSession.bases[index] : null;
        return hitters.some((hitter) => hitter.id === runnerId) ? runnerId : null;
      })
    },
    history: Array.isArray(saved.history) ? saved.history.slice(0, 30) : []
  };
}

function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* The simulator remains usable if storage is unavailable. */ }
}

function showView(view) {
  activeView = view;
  document.querySelectorAll('.view').forEach((section) => {
    const visible = section.id === `${view}-view`;
    section.hidden = !visible;
    section.classList.toggle('is-visible', visible);
  });
  document.querySelectorAll('.nav-link').forEach((button) => {
    const active = button.dataset.view === view;
    button.classList.toggle('is-active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  byId('topbar-section').textContent = view === 'home' ? 'DASHBOARD' : view === 'pitch' ? 'PITCHING SESSION' : 'LINEUP';
  if (view === 'pitch') renderPitchView();
  if (view === 'lineup') renderLineup();
}

function monogram(name) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase();
}

function renderHomeRoster() {
  byId('home-roster').innerHTML = state.hitters.map((hitter, index) => `
    <button class="roster-card" data-hitter="${hitter.id}" aria-label="Select ${escapeHtml(hitter.name)} and start pitching">
      <span class="roster-card-number">${String(index + 1).padStart(2, '0')}</span>
      <span class="roster-card-name">${escapeHtml(hitter.name.split(' ')[0])}</span>
      <span class="roster-card-style">${escapeHtml(hitter.role.replace(/^The /, ''))}</span>
    </button>`).join('');
  byId('home-roster').querySelectorAll('[data-hitter]').forEach((button) => button.addEventListener('click', () => {
    selectHitter(button.dataset.hitter);
    showView('pitch');
  }));
}

function renderPitchView() {
  renderCurrentBatter();
  renderPitchTypeButtons();
  renderLocationGrid();
  renderScoreboard();
  renderHistory();
}

function renderPitchTypeButtons() {
  byId('pitch-type').querySelectorAll('[data-pitch-type]').forEach((button) => {
    const active = button.dataset.pitchType === state.session.pitchType;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function renderScoreboard() {
  byId('count-balls').textContent = String(state.session.balls);
  byId('count-strikes').textContent = String(state.session.strikes);
  byId('count-outs').textContent = String(state.session.outs);
  byId('count-inning').textContent = String(state.session.inning);
  byId('count-runs').textContent = String(state.session.totalRuns);
  byId('count-pitches-inning').textContent = `${state.session.pitchesInInning}`;
  byId('count-pitches-total').textContent = `${state.session.pitchesTotal}`;
  byId('count-pitches-inning').classList.toggle('is-over-target', state.session.pitchesInInning > 15);
  byId('count-pitches-total').classList.toggle('is-over-target', state.session.pitchesTotal > 110);
  byId('throw-pitch').disabled = state.session.gameComplete;
  byId('throw-pitch').querySelector('span').textContent = state.session.gameComplete ? 'GAME COMPLETE' : 'READ THE HITTER';
}

function renderBases() {
  const bases = [
    { key: 'first', id: state.session.bases[0] },
    { key: 'second', id: state.session.bases[1] },
    { key: 'third', id: state.session.bases[2] }
  ];
  const occupied = [];
  for (const base of bases) {
    const runner = state.hitters.find((hitter) => hitter.id === base.id);
    const marker = byId(`base-${base.key}`);
    marker.classList.toggle('is-occupied', Boolean(runner));
    marker.setAttribute('aria-label', `${base.key} base ${runner ? `occupied by ${runner.name}` : 'empty'}`);
    byId(`runner-${base.key}`).textContent = runner ? monogram(runner.name) : '';
    if (runner) occupied.push(`${base.key.toUpperCase()} ${runner.name}`);
  }
  byId('plate-batter').textContent = monogram(activeHitter().name);
  byId('bases-summary').textContent = occupied.length ? occupied.join(' · ') : 'BATTER AT HOME · BASES EMPTY';
}

function renderCurrentBatter() {
  const hitter = activeHitter();
  const index = state.hitters.findIndex((entry) => entry.id === hitter.id);
  const battingSide = activeBattingSide(hitter);
  const batterOutline = byId('batter-outline');
  batterOutline.classList.toggle('is-left', battingSide === 'Left');
  batterOutline.classList.toggle('is-switch', hitter.handedness === 'Switch');
  batterOutline.setAttribute('aria-label', hitter.handedness === 'Switch' ? `${battingSide}-side switch hitter outline` : `${battingSide}-handed batter outline`);
  byId('batter-side-label').textContent = hitter.handedness === 'Switch' ? `SWITCH · ${battingSide.toUpperCase()} SIDE` : `BATS ${battingSide.toUpperCase()}`;
  updateZoneOrientation(hitter);
  byId('batter-number').textContent = String(index + 1).padStart(2, '0');
  const stanceControl = byId('switch-stance');
  stanceControl.hidden = hitter.handedness !== 'Switch';
  stanceControl.querySelectorAll('[data-bat-side]').forEach((button) => {
    const active = button.dataset.batSide === battingSide;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
    button.onclick = () => {
      state.switchSides[hitter.id] = button.dataset.batSide;
      persist();
      renderCurrentBatter();
      renderLocationGrid();
    };
  });
  const tags = [
    `BATS ${hitter.handedness.toUpperCase()}`,
    hitter.aggression >= 65 ? 'AGGRESSIVE' : hitter.discipline >= 70 ? 'PATIENT' : 'BALANCED',
    hitter.chase >= 65 ? 'CHASES' : hitter.chase <= 30 ? 'SELECTIVE' : 'MIXED'
  ];
  byId('current-batter').innerHTML = `<span class="hitter-monogram">${escapeHtml(monogram(hitter.name))}</span>
    <div><h3>${escapeHtml(hitter.name)}</h3><p>${escapeHtml(hitter.role)}</p></div>
    <div class="hitter-tags">${tags.map((tag) => `<span class="trait-tag">${tag}</span>`).join('')}</div>`;
  renderBases();
  byId('batter-switcher').innerHTML = state.hitters.map((entry, entryIndex) => `<button class="switcher-button ${entry.id === hitter.id ? 'is-active' : ''}" data-hitter="${entry.id}" aria-label="Select hitter ${entryIndex + 1}: ${escapeHtml(entry.name)}" aria-pressed="${entry.id === hitter.id}">${entryIndex + 1}</button>`).join('');
  byId('batter-switcher').querySelectorAll('[data-hitter]').forEach((button) => button.addEventListener('click', () => selectHitter(button.dataset.hitter)));
}

function renderLocationGrid() {
  const grid = byId('location-grid');
  grid.innerHTML = '';
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      const inZone = row > 0 && row < 4 && col > 1 && col < 5;
      const hasGreen = row > 0 && row < 4;
      const locationBand = inZone
        ? col === 3 ? ' is-zone-red' : col === 2 || col === 4 ? ' is-zone-yellow' : ' is-zone-green'
        : col === 0 || col === 6 ? ' is-wide'
          : col === 1 || col === 5 ? (hasGreen ? ' is-river' : ' is-off-yellow')
            : col === 3 ? ' is-off-center' : ' is-off-yellow';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `location-cell${inZone ? ' in-zone' : ''}${locationBand}${selectedLocation.row === row && selectedLocation.col === col ? ' is-selected' : ''}`;
      button.setAttribute('aria-label', `${HEIGHT_NAMES[row]} ${horizontalLocation(activeHitter(), col)}${inZone ? ', in the strike zone' : col === 1 || col === 5 ? ', River between the plate and batter box' : ', at least one softball outside home plate'}`);
      button.setAttribute('aria-pressed', String(selectedLocation.row === row && selectedLocation.col === col));
      button.addEventListener('click', () => {
        selectedLocation = { row, col };
        grid.querySelectorAll('.location-cell').forEach((cell) => {
          const chosen = cell === button;
          cell.classList.toggle('is-selected', chosen);
          cell.setAttribute('aria-pressed', String(chosen));
        });
        byId('selected-location').textContent = `${HEIGHT_NAMES[row]} / ${horizontalLocation(activeHitter(), col)}`;
      });
      grid.append(button);
    }
  }
  byId('selected-location').textContent = `${HEIGHT_NAMES[selectedLocation.row]} / ${horizontalLocation(activeHitter(), selectedLocation.col)}`;
}

function pitchProbability(hitter, row, col) {
  const inZone = row > 0 && row < 4 && col > 1 && col < 5;
  const twoStrikeCount = state.session.strikes === 2;
  const aheadCount = state.session.strikes > state.session.balls;
  const earlyCount = state.session.balls === 0 && state.session.strikes === 0;
  const runnersOn = state.session.bases.some(Boolean);
  const aggressiveHitter = hitter.aggression >= 65;
  const awayLocation = col !== 3 && !isInsideColumn(hitter, col);
  const insideLocation = col !== 3 && isInsideColumn(hitter, col);
  let probability = 0.43 + (hitter.aggression - 50) * 0.0032 - (hitter.discipline - 50) * 0.0025;
  if (inZone) {
    probability += 0.12;
  } else {
    const isWide = col === 0 || col === 6;
    probability += hitter.chase * (isWide ? 0.0013 : 0.0025) - hitter.discipline * 0.0018 + (hitter.aggression - 50) * 0.0022;
    if (isWide) probability -= 0.12;
    if (state.session.strikes === 2) probability += 0.09;
    else if (state.session.strikes > state.session.balls) probability += 0.045;
    if (state.session.balls >= 2 && state.session.strikes < 2) probability -= 0.08;
    const previous = state.history[0];
    const previousWasStrike = previous?.pitchCall === 'CALLED STRIKE';
    if (previousWasStrike) probability += 0.035;
  }
  if (state.session.pitchType === 'Change Up' && aggressiveHitter) probability += 0.035;
  if (state.session.pitchType === 'Drop' && (runnersOn || twoStrikeCount)) probability += 0.035;
  if (state.session.pitchType === 'Rise' && aheadCount && twoStrikeCount) probability += 0.04;
  if (state.session.pitchType === 'Curve Ball' && awayLocation && twoStrikeCount) probability += 0.035;
  if (state.session.pitchType === 'Screwball' && insideLocation && (earlyCount || twoStrikeCount)) probability += 0.03;
  if (row === 0 || row === 1) probability += (hitter.highPitch - 50) * 0.0022;
  if (row === 3 || row === 4) probability += (hitter.lowPitch - 50) * 0.0022;
  if (col !== 3) probability += ((isInsideColumn(hitter, col) ? hitter.insidePref : hitter.outsidePref) - 50) * 0.0018;
  return clamp(probability, 0.04, 0.96);
}

function simulateSwingOutcome(hitter, row, col) {
  const inZone = row > 0 && row < 4 && col > 1 && col < 5;
  const isWide = col === 0 || col === 6;
  const centerDistance = Math.abs(row - 2) + Math.abs(col - 3);
  const centerQuality = inZone ? clamp(1 - centerDistance / 4, 0, 1) : 0;
  const pitchType = state.session.pitchType;
  const twoStrikeAhead = state.session.strikes === 2 && state.session.strikes > state.session.balls;
  const runnersOn = state.session.bases.some(Boolean);
  const aggressiveHitter = hitter.aggression >= 65;
  const awayLocation = col !== 3 && !isInsideColumn(hitter, col);
  const insideLocation = col !== 3 && isInsideColumn(hitter, col);
  let contactModifier = 0;
  let hardHitModifier = 0;
  let groundBallModifier = 0;
  if (pitchType === 'Change Up' && aggressiveHitter) {
    contactModifier -= 0.1;
    hardHitModifier -= 0.08;
  }
  if (pitchType === 'Drop' && (runnersOn || twoStrikeAhead)) groundBallModifier += 0.22;
  if (pitchType === 'Rise' && twoStrikeAhead) {
    contactModifier -= 0.08;
    groundBallModifier -= 0.24;
  }
  if (pitchType === 'Curve Ball' && awayLocation) {
    contactModifier -= 0.08;
    hardHitModifier -= 0.08;
  }
  if (pitchType === 'Screwball' && insideLocation) {
    contactModifier -= 0.08;
    hardHitModifier -= 0.1;
  }
  const contactChance = clamp(0.42 + (hitter.contact - 50) * 0.005 - (hitter.miss - 50) * 0.003 + (inZone ? centerQuality * 0.05 : isWide ? -0.5 : -0.32) + contactModifier, 0.03, 0.92);
  if (Math.random() >= contactChance) {
    return { contact: false, foul: false, caught: false, hardHit: null, battedBall: null, defensiveOut: false };
  }

  if (Math.random() < 0.18) {
    const caught = Math.random() < 0.08;
    return { contact: true, foul: true, caught, hardHit: null, battedBall: null, defensiveOut: caught };
  }

  const hardHitChance = clamp(0.4 + (hitter.aggression - 50) * 0.002 + (hitter.contact - 50) * 0.002 + centerQuality * 0.3 - (inZone ? 0 : isWide ? 0.42 : 0.25) + hardHitModifier, 0.03, 0.9);
  const hardHit = Math.random() < hardHitChance;
  const groundBallChance = clamp(0.5 + (hitter.lowPitch - hitter.highPitch) * 0.002 + (row >= 3 ? 0.12 : row <= 1 ? -0.12 : 0) + groundBallModifier, 0.2, 0.8);
  const battedBall = Math.random() < groundBallChance ? 'Ground ball' : 'Fly ball';
  const defensiveOutChance = clamp((battedBall === 'Ground ball'
    ? hardHit ? 0.4 : 0.58
    : hardHit ? 0.34 : 0.45) - centerQuality * 0.18 + (inZone ? 0 : isWide ? 0.3 : 0.2), 0.08, 0.95);

  return { contact: true, foul: false, caught: false, hardHit, battedBall, defensiveOut: Math.random() < defensiveOutChance };
}

function outcomeSummary(result) {
  if (result.pitchCall) return result.pitchCall;
  if (!result.swung) return '';
  if (result.contact === false) return 'SWING AND MISS';
  if (result.foul) return result.caught ? 'FOUL CAUGHT · OUT' : 'FOUL BALL';
  if (result.contact !== true) return 'SWING';
  return `${result.hardHit ? 'HARD HIT' : 'NOT HARD HIT'} · ${result.battedBall.toUpperCase()} · ${result.defensiveOut ? 'DEFENSE OUT' : 'SAFE'}`;
}

function advanceBatter(result) {
  state.session.balls = 0;
  state.session.strikes = 0;
  if (state.session.gameComplete) return;
  state.session.batterIndex = (state.session.batterIndex + 1) % state.hitters.length;
  state.selectedHitterId = state.hitters[state.session.batterIndex].id;
  selectedProfileId = state.selectedHitterId;
  result.nextBatterName = state.hitters[state.session.batterIndex].name;
}

function moveRunnersForHit(hitter, result) {
  const [first, second, third] = state.session.bases;
  result.runsScored = third ? 1 : 0;
  state.session.bases = [hitter.id, first, second];
}

function awardWalk(hitter, result) {
  const [first, second, third] = state.session.bases;
  const nextBases = [first, second, third];
  result.runsScored = first && second && third ? 1 : 0;
  if (first) {
    if (second) nextBases[2] = second;
    nextBases[1] = first;
  }
  nextBases[0] = hitter.id;
  state.session.bases = nextBases;
}

function recordOut(result) {
  state.session.outs += 1;
  result.outRecorded = true;
  if (state.session.outs === 3) {
    state.session.outs = 0;
    state.session.bases = [null, null, null];
    result.inningCompleted = true;
    if (state.session.inning === 7) {
      state.session.gameComplete = true;
      result.gameCompleted = true;
    } else {
      state.session.inning += 1;
      state.session.pitchesInInning = 0;
    }
  }
}

function applyPitchToSession(result, hitter) {
  const session = state.session;
  const inZone = result.row > 0 && result.row < 4 && result.col > 1 && result.col < 7;

  if (!result.swung) {
    if (inZone) {
      session.strikes += 1;
      result.pitchCall = 'CALLED STRIKE';
      if (session.strikes === 3) {
        result.pitchCall = 'STRIKEOUT · LOOKING';
        recordOut(result);
        advanceBatter(result);
      }
    } else {
      session.balls += 1;
      result.pitchCall = 'CALLED BALL';
      if (session.balls === 4) {
        result.pitchCall = 'WALK · FOUR BALLS';
        awardWalk(hitter, result);
        advanceBatter(result);
      }
    }
  } else if (result.contact === false) {
    session.strikes += 1;
    result.pitchCall = 'SWING AND MISS · STRIKE';
    if (session.strikes === 3) {
      result.pitchCall = 'STRIKEOUT · SWINGING';
      recordOut(result);
      advanceBatter(result);
    }
  } else if (result.foul) {
    if (result.caught) {
      result.pitchCall = 'FOUL CAUGHT · OUT';
      recordOut(result);
      advanceBatter(result);
    } else if (session.strikes < 2) {
      session.strikes += 1;
      result.pitchCall = 'FOUL BALL · STRIKE';
    } else {
      result.pitchCall = 'FOUL BALL · COUNT HOLDS';
    }
  } else {
    result.pitchCall = `${result.hardHit ? 'HARD HIT' : 'NOT HARD HIT'} · ${result.battedBall.toUpperCase()} · ${result.defensiveOut ? 'OUT' : 'SAFE'}`;
    if (result.defensiveOut) recordOut(result);
    else moveRunnersForHit(hitter, result);
    advanceBatter(result);
  }

  if (result.runsScored) result.pitchCall += ` · ${result.runsScored} RUN${result.runsScored === 1 ? '' : 'S'}`;
  if (result.gameCompleted) result.pitchCall += ' · GAME OVER, SEVEN INNINGS';
  else if (result.inningCompleted) result.pitchCall += ` · THREE OUTS, INNING ${session.inning}`;
  if (result.nextBatterName) result.nextBatterMessage = `NEXT BATTER: ${result.nextBatterName}`;
  if (result.gameCompleted) result.nextBatterMessage = 'GAME COMPLETE · SEVEN INNINGS';
  else if (result.inningCompleted) result.nextBatterMessage = `INNING ${session.inning} · NEXT: ${result.nextBatterName}`;
}

function makeExplanation(hitter, row, col, probability, swung) {
  const inZone = row > 0 && row < 4 && col > 1 && col < 5;
  const factors = [
    { score: hitter.aggression, text: hitter.aggression >= 60 ? 'aggressive approach' : 'measured approach' },
    { score: inZone ? 70 : hitter.chase, text: inZone ? 'the pitch crossing the strike zone' : hitter.chase >= 60 ? 'willingness to chase' : 'low chase tendency' },
    { score: row <= 1 ? hitter.highPitch : row >= 3 ? hitter.lowPitch : 50, text: row <= 1 ? 'preference for high pitches' : row >= 3 ? 'preference for low pitches' : 'the pitch being around the heart of the zone' },
    { score: col === 3 ? 50 : isInsideColumn(hitter, col) ? hitter.insidePref : hitter.outsidePref, text: col === 3 ? 'the central location' : col === 1 || col === 5 ? 'the river just off the plate' : col === 0 || col === 6 ? 'the wide pitch at least one softball off the plate' : isInsideColumn(hitter, col) ? 'preference for inside pitches' : 'preference for outside pitches' },
    { score: hitter.discipline, text: hitter.discipline >= 70 ? 'strong zone discipline' : 'looser zone discipline' }
  ];
  const strongest = factors.filter((factor) => factor.score !== 50).sort((a, b) => b.score - a.score).slice(0, 2);
  const reasons = strongest.map((factor) => factor.text).join(' and ');
  const locationText = `${HEIGHT_NAMES[row].toLowerCase()} ${horizontalLocation(hitter, col).toLowerCase()}`;
  return `${hitter.name}'s ${reasons} shaped a ${Math.round(probability * 100)}% swing chance at the ${locationText} pitch. ${swung ? 'The probability roll landed on swing.' : 'The probability roll landed on take.'} Each pitch includes a random roll, so the same hitter can vary from one look to the next.`;
}

function readHitter() {
  if (state.session.gameComplete) return;
  const hitter = activeHitter();
  state.session.pitchesInInning += 1;
  state.session.pitchesTotal += 1;
  const { row, col } = selectedLocation;
  const probability = pitchProbability(hitter, row, col);
  const swung = Math.random() < probability;
  const outcome = swung ? simulateSwingOutcome(hitter, row, col) : { contact: null, foul: false, caught: false, hardHit: null, battedBall: null, defensiveOut: false };
  const result = {
    hitterId: hitter.id,
    hitterName: hitter.name,
    row,
    col,
    location: `${HEIGHT_NAMES[row]} / ${horizontalLocation(hitter, col)}`,
    locationVersion: 4,
    pitchType: state.session.pitchType,
    swung,
    ...outcome,
    probability: Math.round(probability * 100),
    explanation: makeExplanation(hitter, row, col, probability, swung),
    time: Date.now()
  };
  applyPitchToSession(result, hitter);
  state.session.totalRuns += result.runsScored || 0;
  state.history.unshift(result);
  state.history = state.history.slice(0, 30);
  persist();
  renderDecision(result);
  renderCurrentBatter();
  renderLocationGrid();
  renderScoreboard();
  renderHistory();
}

function renderDecision(result) {
  byId('decision-title').textContent = result.swung ? 'Hitter swings' : 'Hitter takes';
  const outcome = outcomeSummary(result);
  const outcomeClass = result.foul && !result.caught ? 'is-foul' : result.contact === false ? 'is-miss' : result.outRecorded ? 'is-out' : result.swung && result.contact ? 'is-safe' : '';
  byId('decision-result').innerHTML = `<div class="result-live"><div class="result-word ${result.swung ? 'swing' : 'take'}">${result.swung ? 'SWING' : 'TAKE'}</div><div class="result-meta"><strong>${result.probability}%</strong><span>SWING CHANCE</span></div></div><div class="result-pitch-type">${escapeHtml(result.pitchType || 'Fastball')} · ${escapeHtml(result.location || '')}</div>${outcome ? `<div class="result-outcome ${outcomeClass}">${escapeHtml(outcome)}</div>` : ''}${result.nextBatterMessage ? `<p class="result-next">${escapeHtml(result.nextBatterMessage)}</p>` : ''}<p class="decision-explanation">${escapeHtml(result.explanation)}</p>`;
  playSoundForResult(result);
}

function renderHistory() {
  byId('history-count').textContent = String(state.history.length);
  byId('pitch-history').innerHTML = state.history.slice(0, 8).map((result, index) => {
    const hitter = state.hitters.find((entry) => entry.id === result.hitterId) || activeHitter();
    const location = result.locationVersion === 4 && Number.isInteger(result.row) && Number.isInteger(result.col)
      ? `${HEIGHT_NAMES[result.row]} / ${horizontalLocation(hitter, result.col)}`
      : result.location;
    const historyCall = result.foul ? result.caught ? 'FOUL OUT' : 'FOUL' : result.pitchCall || (!result.swung ? 'TAKE' : result.contact === false ? 'MISS' : result.contact === true ? result.defensiveOut ? 'OUT' : 'SAFE' : 'SWING');
    const historyClass = result.outRecorded || result.defensiveOut || result.caught ? 'out' : result.foul ? 'foul' : !result.swung ? result.pitchCall?.includes('STRIKE') ? 'strike' : 'take' : result.contact === false ? 'miss' : result.contact === true ? 'safe' : 'swing';
    return `<li class="history-item"><span class="history-number">${String(state.history.length - index).padStart(2, '0')}</span><span class="history-hitter">${escapeHtml(result.hitterName)} · ${escapeHtml(result.pitchType || 'Fastball')} · ${escapeHtml(location)}</span><span class="history-call ${historyClass}">${historyCall}</span></li>`;
  }).join('');
}

function selectHitter(id) {
  if (!state.hitters.some((hitter) => hitter.id === id)) return;
  state.selectedHitterId = id;
  state.session.batterIndex = state.hitters.findIndex((hitter) => hitter.id === id);
  selectedProfileId = id;
  persist();
  if (activeView === 'pitch') {
    renderCurrentBatter();
    renderLocationGrid();
  }
  if (activeView === 'lineup') renderLineup();
}

function resetScenario() {
  if (!window.confirm('Reset the inning, count, batting order, and pitch history? Hitter profiles will be kept.')) return;
  state.session = { balls: 0, strikes: 0, outs: 0, inning: 1, batterIndex: 0, pitchType: PITCH_TYPES[0], totalRuns: 0, pitchesInInning: 0, pitchesTotal: 0, gameComplete: false, bases: [null, null, null] };
  state.history = [];
  state.switchSides = {};
  state.selectedHitterId = state.hitters[0].id;
  selectedProfileId = state.selectedHitterId;
  selectedLocation = { row: 2, col: 4 };
  persist();
  renderPitchView();
  byId('decision-title').textContent = 'Awaiting pitch';
  byId('decision-result').innerHTML = '<div class="result-placeholder"><span class="placeholder-target">+</span><span>SELECT A LOCATION<br>THEN READ THE HITTER</span></div>';
}

function renderLineup() {
  byId('lineup-list').innerHTML = state.hitters.map((hitter, index) => `<button class="lineup-row ${hitter.id === selectedProfileId ? 'is-active' : ''}" data-hitter="${hitter.id}" aria-pressed="${hitter.id === selectedProfileId}"><span class="lineup-row-index">${String(index + 1).padStart(2, '0')}</span><span><span class="lineup-row-name">${escapeHtml(hitter.name)}</span><span class="lineup-row-style">${escapeHtml(hitter.role)}</span></span><span class="lineup-row-arrow">&#8594;</span></button>`).join('');
  byId('lineup-list').querySelectorAll('[data-hitter]').forEach((button) => button.addEventListener('click', () => {
    selectedProfileId = button.dataset.hitter;
    selectHitter(selectedProfileId);
  }));
  renderProfileDetail();
}

function profileDescription(hitter) {
  const approach = hitter.aggression > 68 ? 'A quick trigger puts pressure on the pitcher.' : hitter.aggression < 38 ? 'A patient approach waits for a pitch worth offering at.' : 'A flexible approach looks for a pitch in their preferred lane.';
  const zone = hitter.discipline > 70 ? 'They are likely to lay off pitches outside the zone.' : hitter.chase > 65 ? 'They can be drawn into offering at pitches beyond the zone.' : 'Their zone decisions can shift with location and the random pitch read.';
  return `${approach} ${zone}`;
}

function renderProfileDetail() {
  const hitter = state.hitters.find((entry) => entry.id === selectedProfileId) || state.hitters[0];
  const index = state.hitters.findIndex((entry) => entry.id === hitter.id);
  const bars = TRAITS.map(([key, label]) => `<div class="trait-bar-row"><div class="trait-bar-label"><span>${label}</span><strong>${hitter[key]}</strong></div><div class="trait-track"><div class="trait-fill" style="width:${hitter[key]}%"></div></div></div>`).join('');
  byId('profile-detail').innerHTML = `<div class="profile-top"><div class="profile-identity"><span class="hitter-monogram">${escapeHtml(monogram(hitter.name))}</span><div><h2>${escapeHtml(hitter.name)}</h2><p>HITTER ${String(index + 1).padStart(2, '0')} · BATS ${escapeHtml(hitter.handedness.toUpperCase())} · ${escapeHtml(hitter.role)}</p></div></div><span class="panel-index">BASELINE</span></div><p class="profile-note">${escapeHtml(profileDescription(hitter))}</p><div class="trait-bars">${bars}</div><div class="profile-actions"><button class="button button-quiet" id="edit-profile">EDIT TENDENCIES</button><button class="button button-primary" id="profile-pitch"><span>PITCH TO ${escapeHtml(hitter.name.split(' ')[0].toUpperCase())}</span><span class="button-arrow">&#8594;</span></button></div>`;
  byId('edit-profile').addEventListener('click', () => openEditor(hitter));
  byId('profile-pitch').addEventListener('click', () => {
    selectHitter(hitter.id);
    showView('pitch');
  });
}

function openEditor(hitter) {
  byId('edit-title').textContent = hitter.name;
  const handednessField = `<label class="edit-field"><span class="edit-field-head"><span>Bats</span></span><select name="handedness"><option value="Right" ${hitter.handedness === 'Right' ? 'selected' : ''}>Right-handed</option><option value="Left" ${hitter.handedness === 'Left' ? 'selected' : ''}>Left-handed</option><option value="Switch" ${hitter.handedness === 'Switch' ? 'selected' : ''}>Switch hitter</option></select></label>`;
  byId('edit-fields').innerHTML = handednessField + TRAITS.map(([key, label]) => `<label class="edit-field"><span class="edit-field-head"><span>${label}</span><output for="trait-${key}">${hitter[key]}</output></span><input id="trait-${key}" name="${key}" type="range" min="0" max="100" value="${hitter[key]}"></label>`).join('');
  byId('edit-form').dataset.hitterId = hitter.id;
  byId('edit-fields').querySelectorAll('input').forEach((input) => input.addEventListener('input', () => {
    input.previousElementSibling.querySelector('output').value = input.value;
  }));
  byId('edit-dialog').showModal();
}

function saveProfile(event) {
  if (event.submitter?.id !== 'save-profile') return;
  event.preventDefault();
  const hitter = state.hitters.find((entry) => entry.id === byId('edit-form').dataset.hitterId);
  if (!hitter) return;
  const formData = new FormData(byId('edit-form'));
  hitter.handedness = formData.get('handedness');
  for (const [key] of TRAITS) hitter[key] = Number(formData.get(key));
  persist();
  byId('edit-dialog').close();
  renderLineup();
  renderHomeRoster();
  if (activeView === 'pitch') renderCurrentBatter();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

document.querySelectorAll('[data-view]').forEach((button) => button.addEventListener('click', () => showView(button.dataset.view)));
byId('start-session').addEventListener('click', () => showView('pitch'));
byId('lineup-start').addEventListener('click', () => showView('pitch'));
byId('throw-pitch').addEventListener('click', readHitter);
byId('sound-toggle').addEventListener('click', toggleSound);
byId('pitch-type').addEventListener('click', (event) => {
  const button = event.target.closest('[data-pitch-type]');
  if (!button) return;
  state.session.pitchType = button.dataset.pitchType;
  persist();
  renderPitchTypeButtons();
});
byId('reset-session').addEventListener('click', resetScenario);
byId('edit-form').addEventListener('submit', saveProfile);
renderHomeRoster();
renderHistory();
showView('home');