// Rigorous tests & physics benchmark for the overhauled Mario Engine + 7-Class AI Signal Processor.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { performance } = require('node:perf_hooks');
const AI = require('../js/tm-controller.js');

// 1. Verify exact 7 standardized Vietnamese classes & order
assert.equal(AI.CLASSES.length, 7);
const expectedLabels = ['Đứng Yên', 'Phải', 'Trái', 'Nhảy', 'Nhảy Phải', 'Nhảy Trái', 'Chuyển màn / Chơi lại'];
assert.deepEqual(AI.CLASSES.map(c => c.label), expectedLabels);
assert.equal(AI.mapLabelToClassId('Đứng Yên'), 'idle');
assert.equal(AI.mapLabelToClassId('Phải'), 'right');
assert.equal(AI.mapLabelToClassId('Trái'), 'left');
assert.equal(AI.mapLabelToClassId('Nhảy'), 'jump');
assert.equal(AI.mapLabelToClassId('Nhảy Phải'), 'jump_right');
assert.equal(AI.mapLabelToClassId('Nhảy Trái'), 'jump_left');
assert.equal(AI.mapLabelToClassId('Chuyển màn / Chơi lại'), 'transition');
assert.equal(AI.mapLabelToClassId('Dấu X'), 'transition');

// 2. Verify EMA Smoothing + Hysteresis + Hold Grace (no mid-run stutter, safe idle fallback)
const proc = AI.createSignalProcessor({ graceMs: 240, transitionHoldMs: 1000, transitionCooldownMs: 2500 });
let t = 1000;
let r = proc.update({ right: 0.95 }, t += 100, 72);
r = proc.update({ right: 0.95 }, t += 100, 72);
assert.equal(r.classId, 'right');
assert.equal(r.cmd, 'd');
// Single brief dip (100ms < 240ms grace): Mario must NOT stutter/stop!
r = proc.update({ right: 0.4, idle: 0.4 }, t += 100, 72);
assert.equal(r.classId, 'right', 'Brief confidence dip must not cause mid-run stutter');
// Prolonged loss of signal (> 240ms) -> safely returns to idle!
r = proc.update({ idle: 0.85 }, t += 200, 72);
r = proc.update({ idle: 0.90 }, t += 200, 72);
assert.equal(r.classId, 'idle', 'Prolonged idle/signal loss must stop character safely');

// 3. Verify Edge-Triggered Jump Lock (jump, jump_right, jump_left fire ONCE per pose transition)
proc.reset();
t = 5000;
r = proc.update({ jump_right: 0.98 }, t += 100, 72);
r = proc.update({ jump_right: 0.98 }, t += 100, 72);
assert.equal(r.classId, 'jump_right');
assert.equal(r.cmd, 'wd');
assert.equal(r.jumpEdge, true, 'First entry into jump_right must trigger jumpEdge once');
// Holding jump_right must NOT re-trigger jump!
for (let i = 0; i < 4; i++) {
  r = proc.update({ jump_right: 0.98 }, t += 100, 72);
  assert.equal(r.classId, 'jump_right');
  assert.equal(r.jumpEdge, false, 'Holding jump_right must never cause continuous jumping');
}
// Returning to right resets jump latch, next jump_left triggers cleanly
proc.update({ right: 0.98 }, t += 100, 72);
proc.update({ right: 0.98 }, t += 100, 72);
proc.update({ jump_left: 0.98 }, t += 100, 72);
r = proc.update({ jump_left: 0.98 }, t += 100, 72);
assert.equal(r.classId, 'jump_left');
assert.equal(r.jumpEdge, true, 'Re-entering jump_left after exiting jump must trigger cleanly');

// 4. Verify Class 7 (transition) Hold-to-Confirm Gate + Cooldown
proc.reset();
t = 10000;
proc.update({ transition: 0.98 }, t += 100, 72);
r = proc.update({ transition: 0.98 }, t += 100, 72); // ~0ms held
assert.equal(r.classId, 'transition');
assert.equal(r.transitionTriggered, false, 'Short spike must NOT trigger Class 7');
r = proc.update({ transition: 0.98 }, t += 500, 72); // 500ms held
assert.equal(r.transitionTriggered, false, 'Half-second hold must still wait for confirmation');
assert.ok(r.transitionProgress >= 0.45 && r.transitionProgress < 1);
r = proc.update({ transition: 0.98 }, t += 600, 72); // 1100ms held -> triggers!
assert.equal(r.transitionTriggered, true, 'Holding >= 1000ms must trigger Class 7 once');
// Immediate repeat within 2500ms cooldown must be suppressed
r = proc.update({ transition: 0.98 }, t += 1100, 72);
assert.equal(r.transitionTriggered, false, 'Class 7 cooldown must block immediate repeat');

// 5. Verify Mario Engine Physics (Turnaround, Crisp Stop, Swept Anti-Tunneling, Class 7 Blocked During Play) + Performance Benchmark
const listeners = {};
const gameCtx = {
  window: {
    addEventListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
    TetAudio: { init() {}, setEnabled() {}, setVolume() {}, play() {}, update() {} }
  },
  document: { getElementById: () => null, addEventListener: () => {} },
  localStorage: { getItem: () => null, setItem: () => {} },
  sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  TetJourney: require('../js/tet-journey.js'),
  MarioLevels: require('../js/mario-levels.js'),
  requestAnimationFrame: () => 1,
  cancelAnimationFrame: () => {},
  performance,
  console
};
vm.createContext(gameCtx);
vm.runInContext(fs.readFileSync('js/mario-game.js', 'utf8'), gameCtx);
const G = gameCtx.window.TetMarioGame;
const STEP = 1 / 60;

// Test snappy turnaround & crisp stop
G.loadLevel(0, true);
G.press('KeyD', true);
for (let i = 0; i < 15; i++) G.stepSimulation(STEP);
assert.ok(G.getState().player.vx > 200, 'Should accelerate quickly to right');
G.press('KeyD', false);
G.press('KeyA', true);
for (let i = 0; i < 10; i++) G.stepSimulation(STEP);
assert.ok(G.getState().player.vx < -100, 'Snappy turnaround should reverse direction smoothly');
G.press('KeyA', false);
for (let i = 0; i < 15; i++) G.stepSimulation(STEP);
assert.equal(G.getState().player.vx, 0, 'Crisp ground friction should stop cleanly with zero drift');

// Test swept anti-tunneling on max-speed fall (vy = 920)
const p = G.getState().player;
p.y = G.getState().level.floor - 160;
p.vy = 920;
p.grounded = false;
for (let i = 0; i < 20; i++) G.stepSimulation(STEP);
assert.equal(G.getState().player.grounded, true, 'Swept vertical collision must catch max-speed fall without tunneling');
assert.ok(G.getState().player.y <= G.getState().level.floor, 'Player must never fall through solid floor');

// Test Class 7 strictly blocked during active 'playing' mode
const prevX = G.getState().player.x;
const poseHandlers = listeners['tet-pose'] || [];
poseHandlers.forEach(fn => fn({ detail: { cmd: 'restart', classId: 'transition', transitionTriggered: true } }));
assert.equal(G.getState().mode, 'playing', 'Class 7 must NOT exit/reset active playing state');
assert.equal(G.getState().player.x, prevX, 'Class 7 must NOT reset player position during play');

// Physics CPU benchmark across all 5 stages (6,000 physics steps = 100s gameplay)
const b0 = performance.now();
for (let lvl = 0; lvl < 5; lvl++) {
  G.loadLevel(lvl, true);
  G.press('KeyD', true);
  for (let s = 0; s < 1200; s++) G.stepSimulation(STEP);
  G.press('KeyD', false);
}
const benchMs = performance.now() - b0;
const usPerStep = (benchMs * 1000) / 6000;
assert.ok(usPerStep < 500, `Physics step must be well under 0.5ms (measured ${usPerStep.toFixed(1)}us)`);

console.log(`PASS: 7-Class AI (EMA/Hysteresis/EdgeJump/HoldTransition) & Mario Engine Benchmark (${benchMs.toFixed(1)}ms for 6,000 steps = ${usPerStep.toFixed(1)}µs/step across 5 levels)`);
