const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const journeySrc = fs.readFileSync(path.join(root, 'js', 'tet-journey.js'), 'utf8');
const physicsSrc = fs.readFileSync(path.join(root, 'js', 'tet-physics.js'), 'utf8');
const levelsSrc = fs.readFileSync(path.join(root, 'js', 'puzzle-levels.js'), 'utf8');
const audioSrc = fs.readFileSync(path.join(root, 'js', 'puzzle-audio.js'), 'utf8');
const gameSrc = fs.readFileSync(path.join(root, 'js', 'puzzle-game.js'), 'utf8');

const elements = new Map();
const events = new Map();
const ctx2d = new Proxy({}, {
  get: (_, k) => k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}
});

function makeEl(id) {
  if (!elements.has(id)) {
    elements.set(id, {
      id,
      textContent: '',
      value: '55',
      dataset: {},
      classList: {
        _set: new Set(),
        add(...c) { c.forEach(x => this._set.add(x)); },
        remove(...c) { c.forEach(x => this._set.delete(x)); },
        toggle(c, force) {
          if (force === undefined) {
            if (this._set.has(c)) { this._set.delete(c); return false; }
            this._set.add(c); return true;
          }
          if (force) this._set.add(c); else this._set.delete(c);
          return force;
        },
        contains(c) { return this._set.has(c); }
      },
      addEventListener() {},
      getContext() { return ctx2d; },
      replaceChildren() {},
      appendChild() {},
      append() {},
      querySelector() { return makeEl(id + ':q'); },
      querySelectorAll() { return []; },
      showModal() {},
      close() {}
    });
  }
  return elements.get(id);
}

const storage = new Map();
const windowObj = {
  addEventListener: (name, fn) => events.set(name, fn),
  dispatchEvent: e => events.get(e.type)?.(e)
};

const sandbox = {
  window: windowObj,
  globalThis: null,
  document: {
    getElementById: makeEl,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: tag => makeEl('created:' + tag)
  },
  localStorage: {
    getItem: k => storage.has(k) ? storage.get(k) : null,
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: k => storage.delete(k)
  },
  sessionStorage: {
    getItem: k => storage.get('session:' + k) || null,
    setItem: (k, v) => storage.set('session:' + k, String(v)),
    removeItem: k => storage.delete('session:' + k)
  },
  Image: class {},
  requestAnimationFrame() {},
  setInterval: () => 1,
  clearInterval() {},
  Math, Number, Boolean, Set, Map, JSON, String, Object, console
};
sandbox.globalThis = sandbox;

vm.createContext(sandbox);
vm.runInContext(journeySrc, sandbox);
vm.runInContext(physicsSrc, sandbox);
vm.runInContext(levelsSrc, sandbox);
vm.runInContext(audioSrc, sandbox);
vm.runInContext(gameSrc, sandbox);

// 1. Validate 20 rooms across 5 worlds
assert.equal(sandbox.TetLevels.worlds.length, 5, 'Must have 5 worlds');
assert.equal(sandbox.TetLevels.rooms.length, 20, 'Must have 20 rooms');
for (let i = 0; i < 20; i++) {
  const r = sandbox.TetLevels.build(sandbox.TetLevels.rooms[i], i);
  assert.ok(r.name && r.name.length > 0, `Room ${i + 1} needs a name`);
  assert.equal(r.world, Math.floor(i / 4), `Room ${i + 1} world index`);
  assert.ok(r.platforms.length >= 3, `Room ${i + 1} needs platforms`);
  assert.ok(r.hazards.length >= 2, `Room ${i + 1} needs hazards`);
  assert.equal(r.switches.length, 2, `Room ${i + 1} needs fire & water switches`);
  assert.ok(r.gems.length >= 3, `Room ${i + 1} needs gems`);
  assert.ok(r.exits.fire > r.gate.x && r.exits.water > r.gate.x, `Room ${i + 1} exits behind gate`);
}

// 2. Test gameplay mechanics via TetPuzzleGame hook
const g = windowObj.TetPuzzleGame;
assert.ok(g, 'window.TetPuzzleGame must exist');

g.loadRoom(0, true);
assert.equal(g.getState().mode, 'playing');

// Horizontal movement
const x0 = g.getState().players[0].x;
g.press('KeyD', true);
for (let i = 0; i < 15; i++) g.stepSimulation(1 / 60);
g.press('KeyD', false);
assert.ok(g.getState().players[0].x > x0 + 20, 'Fire player should move right');

// Jump physics
const y0 = g.getState().players[0].y;
g.press('KeyW', true);
g.stepSimulation(1 / 60);
g.press('KeyW', false);
assert.ok(g.getState().players[0].y < y0, 'Fire player should jump upward');

// Wait until grounded
for (let i = 0; i < 90; i++) g.stepSimulation(1 / 60);
assert.equal(g.getState().players[0].grounded, true, 'Player should land back on ground');

// Hazard death check (Fire walks into water pool in Room 1 at x=320..384)
const st = g.getState();
st.players[0].x = 340;
st.players[0].y = st.room.floor - st.players[0].h;
st.players[0].grounded = true;
g.stepSimulation(1 / 60);
assert.equal(g.getState().mode, 'lost', 'Fire stepping into water must trigger loss');

// Gate unlock + win flow + save persistence
g.loadRoom(0, true);
const winSt = g.getState();
winSt.room.switches.forEach(s => { s.on = true; });
g.stepSimulation(1 / 60);
assert.equal(g.getState().gateOpen, true, 'All switches ON must open gate');
winSt.players[0].x = winSt.room.exits.fire - winSt.players[0].w / 2;
winSt.players[0].y = winSt.room.floor - winSt.players[0].h;
winSt.players[1].x = winSt.room.exits.water - winSt.players[1].w / 2;
winSt.players[1].y = winSt.room.floor - winSt.players[1].h;
g.stepSimulation(1 / 60);
assert.equal(g.getState().mode, 'won', 'Both players at exits with open gate must win');
assert.ok(storage.has('tet-puzzle-save-v1'), 'Progress must be persisted in localStorage');
const saved = JSON.parse(storage.get('tet-puzzle-save-v1'));
assert.equal(saved.unlocked, 1, 'Clearing room 1 must unlock room 2');
assert.equal(saved.rooms[0].done, true, 'Room 1 must be marked completed');

// 2P mode simultaneous movement
assert.equal(g.getState().coop, true, 'Two players are always enabled');
g.loadRoom(0, true);
const fx0 = g.getState().players[0].x;
const wx0 = g.getState().players[1].x;
g.press('KeyD', true);
g.press('ArrowRight', true);
for (let i = 0; i < 10; i++) g.stepSimulation(1 / 60);
g.press('KeyD', false);
g.press('ArrowRight', false);
assert.ok(g.getState().players[0].x > fx0, '2P: Fire moves right');
assert.ok(g.getState().players[1].x > wx0, '2P: Water moves right');

// Only the matching element activates a lever, without an interaction key.
g.loadRoom(0, true);
const leverState = g.getState();
const lever = leverState.room.switches.find(s => s.kind === 'lever');
const fire = leverState.players[0], water = leverState.players[1];
water.x = lever.x - water.w / 2;
water.y = lever.y - water.h;
g.stepSimulation(1 / 60);
assert.equal(lever.on, false, 'Wrong element cannot activate lever');
water.x = 108;
water.y = leverState.room.floor - water.h;
fire.x = lever.x - fire.w / 2;
fire.y = lever.y - fire.h;
g.stepSimulation(1 / 60);
assert.equal(lever.on, true, 'Matching element activates lever automatically');
for (let i = 0; i < 10; i++) g.stepSimulation(1 / 60);
assert.equal(lever.on, true, 'Lever stays on while standing nearby');

// Pause freezes the simulation and resume keeps its state.
g.pauseGame();
const pausedTime = g.getState().time, pausedX = fire.x;
g.press('KeyD', true);
for (let i = 0; i < 20; i++) g.stepSimulation(1 / 60);
assert.equal(g.getState().time, pausedTime);
assert.equal(fire.x, pausedX);
g.press('KeyD', false);
g.resumeGame();
assert.equal(g.getState().mode, 'playing');
assert.equal(g.getState().time, pausedTime);

// A studio visit restores the room, player positions and switch state.
sandbox.sessionStorage.setItem('tet-puzzle-session-v2', JSON.stringify({
  roomIndex: 0, room: leverState.room, players: leverState.players,
  time: pausedTime, gemCount: 0, gateOpen: false, gateOffset: 0, liftDir: -1
}));
g.loadRoom(1, true);
assert.equal(g.restoreSession(), true);
assert.equal(g.getState().mode, 'paused');
assert.equal(g.getState().roomIndex, 0);
assert.equal(g.getState().players[0].x, pausedX);
assert.equal(g.getState().room.switches.find(s => s.kind === 'lever').on, true);
g.resumeGame();
assert.equal(g.getState().mode, 'playing');

console.log('PASS: rooms, physics, hazards, automatic switches, two players, pause and session restore');
