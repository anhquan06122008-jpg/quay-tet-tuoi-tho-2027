const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const journeySrc = fs.readFileSync(path.join(root, 'js', 'tet-journey.js'), 'utf8');
const levelsSrc = fs.readFileSync(path.join(root, 'js', 'mario-levels.js'), 'utf8');
const audioSrc = fs.readFileSync(path.join(root, 'js', 'puzzle-audio.js'), 'utf8');
const gameSrc = fs.readFileSync(path.join(root, 'js', 'mario-game.js'), 'utf8');

const elements = new Map();
const events = new Map();
const ctx2d = new Proxy({}, {
  get: (_, k) => k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}
});

function makeEl(id) {
  if (!elements.has(id)) {
    elements.set(id, {
      id, textContent: '', innerHTML: '', value: '55', dataset: {},
      classList: {
        _s: new Set(),
        add(...c) { c.forEach(x => this._s.add(x)); },
        remove(...c) { c.forEach(x => this._s.delete(x)); },
        toggle(c, f) { if (f === undefined) { if (this._s.has(c)) { this._s.delete(c); return false; } this._s.add(c); return true; } if (f) this._s.add(c); else this._s.delete(c); return f; },
        contains(c) { return this._s.has(c); }
      },
      addEventListener() {}, getContext() { return ctx2d; },
      replaceChildren() {}, appendChild() {}, append() {},
      querySelector() { return makeEl(id + ':q'); }, querySelectorAll() { return []; },
      showModal() {}, close() {}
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
  window: windowObj, globalThis: null,
  document: {
    getElementById: makeEl, querySelector: () => null, querySelectorAll: () => [],
    createElement: tag => makeEl('created:' + tag), addEventListener() {}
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
  Image: class {}, requestAnimationFrame() {}, cancelAnimationFrame() {},
  setInterval: () => 1, clearInterval() {},
  Math, Number, Boolean, Set, Map, JSON, String, Object, Array, console
};
sandbox.globalThis = sandbox;

vm.createContext(sandbox);
vm.runInContext(journeySrc, sandbox);
vm.runInContext(levelsSrc, sandbox);
vm.runInContext(audioSrc, sandbox);
vm.runInContext(gameSrc, sandbox);

// 1. Validate 5 distinct side-scrolling levels
const L = sandbox.MarioLevels;
assert.equal(L.definitions.length, 5, 'Must have 5 Mario levels');
const widths = new Set();
for (let i = 0; i < 5; i++) {
  const lv = L.build(i);
  assert.ok(lv.width >= 2000, `Level ${i + 1} must scroll horizontally`);
  widths.add(lv.width);
  assert.equal(lv.stars.length, 3, `Level ${i + 1} must have 3 stars`);
  if (i < 2) assert.equal(lv.spikes.length, 0, `Level ${i + 1} must have NO spikes`);
  else assert.ok(lv.spikes.length >= 2, `Level ${i + 1} must have spikes`);
  if (i < 3) assert.equal(lv.enemies.length, 0, `Level ${i + 1} must have NO enemies`);
  else if (i === 3) assert.equal(lv.enemies.length, 1, 'Level 4 must have 1 enemy');
  else assert.equal(lv.enemies.length, 2, 'Level 5 must have 2 enemies');
  assert.ok(lv.blocks.some(b => b.kind === 'question'), `Level ${i + 1} must have ? Lì Xì boxes`);
  assert.ok(lv.flagpole && lv.flagpole.x > lv.width - 300, `Level ${i + 1} must have flagpole near end`);
}
assert.equal(widths.size, 5, 'All 5 levels must have distinct widths & layouts');

const g = windowObj.TetMarioGame;
assert.ok(g, 'window.TetMarioGame must exist');

// 2. Movement, jumping, camera scroll
g.loadLevel(0, true);
assert.equal(g.getState().mode, 'playing');
g.press('KeyD', true);
for (let i = 0; i < 180; i++) g.stepSimulation(1 / 60);
g.press('KeyD', false);
assert.ok(g.getState().player.x > 400, 'Player runs right');
assert.ok(g.getState().cameraX > 0, 'Camera scrolls horizontally with player');

// 3. Head-bonking ? Lì Xì box spawns Bánh Chưng shield item
g.loadLevel(0, true);
let st = g.getState();
const qBox = st.level.blocks.find(b => b.kind === 'question' && b.item === 'shield');
st.player.x = qBox.x + 4;
st.player.y = qBox.y + qBox.h + 4;
st.player.vy = -500;
st.player.grounded = false;
for (let i = 0; i < 4; i++) g.stepSimulation(1 / 60);
assert.equal(qBox.used, true, '? box must become used on head-bonk');
assert.ok(st.level.items.some(it => it.kind === 'shield'), 'Bánh Chưng shield item must spawn');

// 4. Stomping enemy defeats enemy & bounces player (enemies start on Level 4)
g.loadLevel(3, true);
st = g.getState();
const en = st.level.enemies[0]; // open sky above enemy
st.player.x = en.x + 2;
st.player.y = en.y - st.player.h - 4;
st.player.vy = 220;
st.player.grounded = false;
g.stepSimulation(1 / 60);
assert.equal(en.alive, false, 'Stomping from above defeats enemy');
assert.ok(st.player.vy < 0, 'Player bounces upward after stomp');
assert.ok(g.getState().score >= 150, 'Stomping awards +150 score');

// 5. Bánh Chưng shield absorbs side hit instead of losing
g.loadLevel(3, true);
st = g.getState();
st.player.shield = true;
const en2 = st.level.enemies[0];
st.player.x = en2.x - 10;
st.player.y = en2.y;
st.player.vy = 0;
g.stepSimulation(1 / 60);
assert.equal(g.getState().mode, 'playing', 'Shield prevents instant loss on side hit');
assert.equal(g.getState().player.shield, false, 'Shield is consumed on hit');

// 6. Teachable Machine 6-class pose input (wd = Nhay_Phai)
g.loadLevel(0, true);
const px0 = g.getState().player.x;
const py0 = g.getState().player.y;
windowObj.dispatchEvent({ type: 'tet-pose', detail: 'wd' });
for (let i = 0; i < 8; i++) g.stepSimulation(1 / 60);
windowObj.dispatchEvent({ type: 'tet-pose', detail: '' });
assert.ok(g.getState().player.y < py0 && g.getState().player.x > px0, 'Pose "wd" jumps right');

// 6b. Dấu X ('restart') restarts stage even from lost state
g.loadLevel(0, true);
st = g.getState();
st.player.y = 800; // fall into pit -> lost
g.stepSimulation(1 / 60);
assert.equal(g.getState().mode, 'lost');
windowObj.dispatchEvent({ type: 'tet-pose', detail: 'restart' });
assert.ok(['countdown', 'playing'].includes(g.getState().mode), 'Pose "restart" (dấu X) restarts stage from lost state into countdown/playing');

// 7. Collect stars + reach Flagpole -> Win + Save + No star double-counting on replay
g.loadLevel(0, true);
st = g.getState();
for (const star of st.level.stars) {
  st.player.x = star.x - st.player.w / 2;
  st.player.y = star.y - st.player.h / 2;
  g.stepSimulation(1 / 60);
}
assert.equal(g.getState().starsTaken, 3, 'All 3 stars collected');
st.player.x = st.level.flagpole.x;
st.player.y = st.level.flagpole.y - st.player.h;
g.stepSimulation(1 / 60);
assert.equal(g.getState().mode, 'won', 'Touching flagpole wins stage');
const saved1 = JSON.parse(storage.get('tet-puzzle-save-v1'));
assert.equal(saved1.rooms[0].stars, 3);
assert.equal(saved1.unlocked, 1);
assert.equal(sandbox.TetJourney.totalStars(saved1.rooms), 3);

// Replay stage 1 with 1 star -> must keep best 3/3, never downgrade or double-count
g.loadLevel(0, true);
st = g.getState();
st.player.x = st.level.stars[0].x - st.player.w / 2;
st.player.y = st.level.stars[0].y - st.player.h / 2;
g.stepSimulation(1 / 60);
st.player.x = st.level.flagpole.x;
st.player.y = st.level.flagpole.y - st.player.h;
g.stepSimulation(1 / 60);
const saved2 = JSON.parse(storage.get('tet-puzzle-save-v1'));
assert.equal(saved2.rooms[0].stars, 3, 'Replaying with fewer stars preserves 3/3');
assert.equal(sandbox.TetJourney.totalStars(saved2.rooms), 3, 'No star double-counting');

// 8. Pause freezes time & resume restores play
g.loadLevel(1, true);
g.stepSimulation(1 / 60);
g.pauseGame();
const tPaused = g.getState().time;
for (let i = 0; i < 30; i++) g.stepSimulation(1 / 60);
assert.equal(g.getState().time, tPaused, 'Pause freezes timer');
g.resumeGame();
assert.equal(g.getState().mode, 'playing');

console.log('PASS: Mario Đại Náo Năm Dê (5 levels, parallax/camera, ? boxes, shield, stomp, 6-class AI, flagpole, save/no-double-count, pause)');
