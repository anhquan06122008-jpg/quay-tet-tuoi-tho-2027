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
      innerHTML: '',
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

// 1. Validate 5 stages across 5 worlds
assert.equal(sandbox.TetLevels.worlds.length, 5, 'Must have 5 worlds');
assert.equal(sandbox.TetLevels.rooms.length, 5, 'Must have 5 stages');

const g = windowObj.TetPuzzleGame;
assert.ok(g, 'window.TetPuzzleGame must exist');

// 2. Selecting Fire in Studio spawns ONLY Fire (no Water)
storage.set('tet-puzzle-active-element', 'fire');
g.loadRoom(0, true);
assert.equal(g.getState().mode, 'playing');
assert.equal(g.getState().players.length, 1, 'Single-player must spawn exactly 1 player');
assert.equal(g.getState().players[0].element, 'fire', 'Choosing fire spawns only fire');
assert.ok(g.getState().room.switches.every(s => s.element === 'fire'), 'Fire stage switches belong to fire');

// Horizontal movement & jump
const x0 = g.getState().players[0].x;
g.press('KeyD', true);
for (let i = 0; i < 15; i++) g.stepSimulation(1 / 60);
g.press('KeyD', false);
assert.ok(g.getState().players[0].x > x0 + 20, 'Fire player moves right');

const y0 = g.getState().players[0].y;
g.press('KeyW', true);
g.stepSimulation(1 / 60);
g.press('KeyW', false);
assert.ok(g.getState().players[0].y < y0, 'Fire player jumps upward');
for (let i = 0; i < 90; i++) g.stepSimulation(1 / 60);
assert.equal(g.getState().players[0].grounded, true, 'Player lands back on ground');

// Fire stepping into water pool triggers loss
const stFire = g.getState();
stFire.players[0].x = 340;
stFire.players[0].y = stFire.room.floor - stFire.players[0].h;
stFire.players[0].grounded = true;
g.stepSimulation(1 / 60);
assert.equal(g.getState().mode, 'lost', 'Fire stepping into water triggers loss');

// 3. Selecting Water in Studio spawns ONLY Water (no Fire)
storage.set('tet-puzzle-active-element', 'water');
g.loadRoom(0, true);
assert.equal(g.getState().players.length, 1, 'Single-player water spawns exactly 1 player');
assert.equal(g.getState().players[0].element, 'water', 'Choosing water spawns only water');
assert.ok(g.getState().room.switches.every(s => s.element === 'water'), 'Water stage switches belong to water');

// Water walks safely on water pool (x=320..384)
const stWater = g.getState();
stWater.players[0].x = 340;
stWater.players[0].y = stWater.room.floor - stWater.players[0].h;
g.stepSimulation(1 / 60);
assert.equal(g.getState().mode, 'playing', 'Water is safe on water pool');

// Water stepping into fire pool (x=576..640) triggers loss
stWater.players[0].x = 600;
stWater.players[0].y = stWater.room.floor - stWater.players[0].h;
g.stepSimulation(1 / 60);
assert.equal(g.getState().mode, 'lost', 'Water stepping into fire pool triggers loss');

// 4. Teachable Machine pose event moves & directional-jumps the single active player
g.loadRoom(0, true);
const pxBeforePose = g.getState().players[0].x;
windowObj.dispatchEvent({ type: 'tet-pose', detail: 'd' });
for (let i = 0; i < 12; i++) g.stepSimulation(1 / 60);
windowObj.dispatchEvent({ type: 'tet-pose', detail: '' });
assert.ok(g.getState().players[0].x > pxBeforePose + 15, 'Teachable Machine pose "d" moves player right');

const pxBeforeJumpRight = g.getState().players[0].x;
const pyBeforeJumpRight = g.getState().players[0].y;
windowObj.dispatchEvent({ type: 'tet-pose', detail: 'wd' });
for (let i = 0; i < 6; i++) g.stepSimulation(1 / 60);
windowObj.dispatchEvent({ type: 'tet-pose', detail: '' });
assert.ok(g.getState().players[0].y < pyBeforeJumpRight && g.getState().players[0].x > pxBeforeJumpRight, 'Teachable Machine pose "wd" (Nhay_Phai) jumps right');

// 5. Gate unlock + win flow + save persistence (single player)
g.loadRoom(0, true);
const winSt = g.getState();
winSt.room.switches.forEach(s => { s.on = true; });
g.stepSimulation(1 / 60);
assert.equal(g.getState().gateOpen, true, 'All switches ON opens gate');
winSt.players[0].x = winSt.room.exits.water - winSt.players[0].w / 2;
winSt.players[0].y = winSt.room.floor - winSt.players[0].h;
g.stepSimulation(1 / 60);
assert.equal(g.getState().mode, 'won', 'Single active player reaching exit wins stage');
const saved = JSON.parse(storage.get('tet-puzzle-save-v1'));
assert.equal(saved.unlocked, 1, 'Clearing stage 1 unlocks stage 2');
assert.equal(saved.rooms[0].done, true, 'Stage 1 marked done');

// 6. Pause & session restore
g.loadRoom(1, true);
g.pauseGame();
assert.equal(g.getState().mode, 'paused');
const pausedTime = g.getState().time;
g.press('KeyD', true);
for (let i = 0; i < 15; i++) g.stepSimulation(1 / 60);
g.press('KeyD', false);
assert.equal(g.getState().time, pausedTime);
g.resumeGame();
assert.equal(g.getState().mode, 'playing');

console.log('PASS: 1-player chosen-element (fire-only/water-only), 5 stages, hazards, Teachable Machine pose, win/save & pause');
