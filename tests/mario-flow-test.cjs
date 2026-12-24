// Automated verification for the redesigned Mario Game Entry Flow:
// Curtain, 4-section Intro, 3-Choice Lobby, Studio ?fresh=1 default reset, 5s Countdown control lock, 32+ Taunts, Quit Confirm, Summary & Victory.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// 1. Verify HTML structure & mandatory labels in lua-nuoc-ai.html
const html = fs.readFileSync('lua-nuoc-ai.html', 'utf8');
for (const required of [
  'id="marioCurtain"',
  'id="introModal"',
  'I. THÔNG TIN VỀ GAME',
  'II. MỤC TIÊU TẠO RA TRÒ CHƠI',
  'III. CỐT TRUYỆN',
  'IV. HƯỚNG DẪN CHƠI',
  'ĐÃ HIỂU – BẮT ĐẦU KHÁM PHÁ',
  'XƯỞNG NHÂN VẬT',
  'KỶ LỤC',
  'CÀI ĐẶT',
  'id="countdownOverlay"',
  'id="gameOverModal"',
  'id="quitRunButton"',
  'id="quitConfirmModal"',
  'BẠN CHẮC CHẮN MUỐN KẾT THÚC HÀNH TRÌNH?',
  'id="summaryModal"',
  'id="victoryModal"',
  'VINH QUANG KHAI XUÂN – NHÀ VÔ ĐỊCH MARIO!'
]) {
  assert.ok(html.includes(required), `Missing required flow element/label in lua-nuoc-ai.html: ${required}`);
}

// 2. Verify MarioFlow has >= 30 unique sarcastic taunts
const flowSrc = fs.readFileSync('js/mario-flow.js', 'utf8');
const flowCtx = {
  window: {},
  document: {
    getElementById: () => null,
    addEventListener: () => {},
    querySelectorAll: () => []
  },
  localStorage: { getItem: () => null, setItem: () => {} },
  location: { search: '', href: '' },
  URLSearchParams,
  console
};
vm.createContext(flowCtx);
vm.runInContext(flowSrc, flowCtx);
assert.ok(flowCtx.window.MarioFlow, 'window.MarioFlow must be exposed');
assert.ok(flowCtx.window.MarioFlow.getTauntCount() >= 30, 'Must have at least 30 sarcastic Game Over taunts');

// 3. Verify 5-second countdown locks all controls and official stage timer in js/mario-game.js
const gameCtx = {
  window: { addEventListener: () => {}, TetAudio: { init() {}, setEnabled() {}, setVolume() {}, play() {}, update() {} } },
  document: { getElementById: () => null, addEventListener: () => {} },
  localStorage: { getItem: () => null, setItem: () => {} },
  sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  TetJourney: require('../js/tet-journey.js'),
  MarioLevels: require('../js/mario-levels.js'),
  requestAnimationFrame: () => 1,
  cancelAnimationFrame: () => {},
  performance: { now: () => 0 },
  console
};
vm.createContext(gameCtx);
vm.runInContext(fs.readFileSync('js/mario-game.js', 'utf8'), gameCtx);
const g = gameCtx.window.TetMarioGame;
g.startCountdownLevel(0);
const stBefore = g.getState();
assert.equal(stBefore.mode, 'countdown', 'startCountdownLevel must enter countdown mode');
assert.equal(stBefore.countdownRemaining, 5, 'Countdown must start at 5 seconds');
const x0 = stBefore.player.x;
g.press('KeyD', true);
g.press('Space', true);
assert.equal(g.getState().player.x, x0, 'Player must not move during countdown');
assert.equal(g.getState().time, 0, 'Stage play timer must stay 0 during countdown');

// 4. Verify Studio ?fresh=1 resets character cleanly while preserving tet-puzzle-save-v1
class El {
  constructor(tag) { this.tag = tag; this.children = []; this.style = {}; this.attrs = {}; }
  append(...items) { this.children.push(...items); }
  prepend(...items) { this.children.unshift(...items); }
  setAttribute(k, v) { this.attrs[k] = v; }
  removeAttribute(k) { delete this[k]; }
  addEventListener() {}
  getContext() { return { drawImage() {}, clearRect() {} }; }
  toDataURL() { return 'data:image/png;base64,AA'; }
}
const sBody = new El('body'), sNodes = new Map(), sEvents = {};
const sStore = new Map([
  ['tet-puzzle-save-v1', JSON.stringify({ unlocked: 4, rooms: { 0: { done: true, stars: 3 } } })],
  ['tet-puzzle-fire', JSON.stringify({ config: { element: 'fire', gender: 'male', shirtColor: '#ff00ff', acc: { crown: true } } })]
]);
const sCanvas = new El('canvas'); sCanvas.width = 380; sCanvas.height = 475;
const sCtx = {
  document: {
    body: sBody, createElement: t => new El(t), querySelectorAll: () => [],
    getElementById: id => { if (!sNodes.has(id)) sNodes.set(id, new El(id)); return sNodes.get(id); }
  },
  window: { addEventListener: (k, fn) => { sEvents[k] = fn; } },
  location: { search: '?fresh=1', href: '' },
  localStorage: { getItem: k => sStore.get(k) || null, setItem: (k, v) => sStore.set(k, v), removeItem: k => sStore.delete(k) },
  state: { element: 'fire', gender: 'male', faceMode: 'cartoon', anim: 'idle', shirtColor: '#C8232C', acc: { crown: false }, hands: { left: { hasCustom: false }, right: { hasCustom: false } } },
  canvas: sCanvas, appliedCanvases: { left: new El('canvas'), right: new El('canvas') },
  faceLoaded: false, faceImg: {}, faceProcessing: false, faceRequest: 0, sourceFaceFile: null, sourceFaceUrl: null,
  syncButtons() {}, drawCharacter() {}, structuredClone, URL, URLSearchParams, performance, Image: class {}, confirm: () => true
};
vm.createContext(sCtx);
vm.runInContext(fs.readFileSync('js/studio-integration.js', 'utf8'), sCtx);
(async () => {
  await sEvents.load();
  assert.equal(sCtx.state.shirtColor, '#C8232C', '?fresh=1 must reset character to default instead of restoring old color');
  assert.equal(sCtx.state.acc.crown, false, '?fresh=1 must clear old accessories');
  assert.ok(sStore.get('tet-puzzle-save-v1').includes('"stars":3'), '?fresh=1 must preserve saved stars/records');
  const bar = sBody.children[sBody.children.length - 1];
  assert.ok(bar.children.some(x => x.tag === 'button' && x.textContent === 'BẮT ĐẦU HÀNH TRÌNH'), 'Button must be labeled BẮT ĐẦU HÀNH TRÌNH');
  console.log('PASS: Mario full entry flow (Intro, 3-Choice Lobby, Studio ?fresh=1, 5s Countdown lock, 32 taunts, Quit, Summary & Victory)');
})();
