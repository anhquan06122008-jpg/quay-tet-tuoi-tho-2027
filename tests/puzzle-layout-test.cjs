const assert = require('node:assert/strict');
const P = require('../js/tet-physics.js');
const L = require('../js/puzzle-levels.js');

assert.equal(L.rooms.length, 5, 'Must have 5 single-player stages');
assert.equal(L.worlds.length, 5, 'Must have 5 worlds');
const layouts = new Set();
for (let i = 0; i < L.rooms.length; i++) {
  for (const el of ['fire', 'water']) {
    const r = L.build(L.rooms[i], i, el);
    if (el === 'fire') {
      const signature = JSON.stringify(r.platforms);
      assert.ok(!layouts.has(signature), 'Duplicate layout ' + i);
      layouts.add(signature);
    }
    for (const s of r.switches) {
      const supported = s.y === r.floor || r.platforms.some(p =>
        p.y === s.y && s.x >= p.x && s.x <= p.x + p.w);
      assert.ok(supported, 'Unsupported switch in stage ' + (i + 1));
      assert.equal(s.element, el, 'All switches must match active element ' + el);
    }
    for (const p of r.platforms) {
      assert.ok(p.x >= 0 && p.x + p.w <= r.width && p.y > 0 && p.y < r.floor);
    }
  }
}
const floor = { x: 0, y: 100, w: 300, h: 20 };
const wall = { x: 80, y: 0, w: 10, h: 100 };
const body = { x: 20, y: 70, w: 20, h: 30, vy: 0, grounded: true };
for (let i = 0; i < 60; i++) P.stepBody(body, { right: true }, [floor, wall], 1 / 60);
assert.equal(body.x, 60, 'Wall stops horizontal movement');
assert.equal(body.y, 70, 'Floor stops falling');
P.stepBody(body, { jump: true }, [floor, wall], 1 / 60);
assert.ok(body.y < 70 && body.vy < 0, 'Jump leaves ground');
for (let i = 0; i < 80; i++) P.stepBody(body, {}, [floor, wall], 1 / 60);
assert.equal(body.grounded, true);
console.log('PASS: 5 distinct single-player layouts, element-adapted switches, collision and jump');
