const assert = require('node:assert/strict');
const fs = require('node:fs');
const O = require('../js/studio-offsets.js');

const fire = () => ({ element: 'fire' }), water = () => ({ element: 'water' });

// defaults and independence
const f = fire(), w = water();
O.normalize(f); O.normalize(w);
for (const k of O.KEYS) assert.deepEqual(f.offsets[k], { x: 0, y: 0 });
assert.equal(O.KEYS.length, 9);
O.nudge(f, 'hair', 0, -3);
O.nudge(f, 'glasses', 5, 2);
assert.deepEqual(f.offsets.hair, { x: 0, y: -3 });
assert.deepEqual(f.offsets.glasses, { x: 5, y: 2 });
for (const k of O.KEYS.filter(k => !['hair', 'glasses'].includes(k))) assert.deepEqual(f.offsets[k], { x: 0, y: 0 }, k + ' must not move');
for (const k of O.KEYS) assert.deepEqual(w.offsets[k], { x: 0, y: 0 }, 'water unaffected by fire');

// four directions
const d = fire(); O.normalize(d);
O.nudge(d, 'propRight', 0, -8); O.nudge(d, 'propRight', 0, 8); O.nudge(d, 'propRight', -8, 0); O.nudge(d, 'propRight', 8, 0);
assert.deepEqual(d.offsets.propRight, { x: 0, y: 0 });

// limits
O.set(d, 'scarf', 999, -999);
assert.deepEqual(d.offsets.scarf, { x: O.LIMIT, y: -O.LIMIT });
O.set(d, 'scarf', 'abc', NaN);
assert.deepEqual(d.offsets.scarf, { x: 0, y: 0 });
assert.equal(O.set(d, 'nonsense', 1, 1), false);

// undo restores only the last action; reset affects one part
O.clearHistory(); // history is per live character element, not per object
const u = fire(); O.normalize(u);
O.set(u, 'hair', 4, 4); O.set(u, 'chain', 7, 7);
O.reset(u, 'hair');
assert.deepEqual(u.offsets.hair, { x: 0, y: 0 });
assert.deepEqual(u.offsets.chain, { x: 7, y: 7 });
assert.equal(O.undo(u), true);
assert.deepEqual(u.offsets.hair, { x: 4, y: 4 });
O.undo(u);
assert.deepEqual(u.offsets.chain, { x: 0, y: 0 });
assert.equal(O.undo(u), true); assert.equal(O.undo(u), false);

// old and malformed saves
const old = { element: 'fire' }; O.normalize(old);
assert.deepEqual(old.offsets, O.blank());
const bad = { element: 'fire', offsets: { hair: { x: '12', y: null }, glasses: 7, chain: { x: 500, y: -500 }, extra: { x: 1, y: 1 } } };
O.normalize(bad);
assert.deepEqual(bad.offsets.hair, { x: 12, y: 0 });
assert.deepEqual(bad.offsets.glasses, { x: 0, y: 0 });
assert.deepEqual(bad.offsets.chain, { x: O.LIMIT, y: -O.LIMIT });
assert.equal('extra' in bad.offsets, false);
const garbage = { offsets: 'nope' }; O.normalize(garbage);
assert.deepEqual(garbage.offsets, O.blank());

// JSON round trip keeps per-part data
const rt = { element: 'water' }; O.normalize(rt); O.set(rt, 'propLeft', -9, 11);
const back = { element: 'water', ...JSON.parse(JSON.stringify(rt)) }; O.normalize(back);
assert.deepEqual(back.offsets.propLeft, { x: -9, y: 11 });

// canvas translate helper
let moved = null; O.apply({ translate: (x, y) => moved = [x, y] }, rt, 'propLeft');
assert.deepEqual(moved, [-9, 11]);

// studio wiring: every part is drawn through its own offset and gameplay hitbox code is untouched
const studio = fs.readFileSync('studio.html', 'utf8');
for (const key of ['hair', 'headwear']) assert.ok(studio.includes(`withOff('${key}'`), key + ' offset wiring');
for (const key of ['earrings', 'glasses', 'chain', 'scarf']) assert.ok(studio.includes(`TetOffsets.apply(ctx, state, '${key}')`), key + ' offset wiring');
assert.ok(studio.includes("TetOffsets.get(state, 'bracelet')"));
assert.ok(studio.includes("'propLeft' : 'propRight'"));
const game = fs.readFileSync('js/puzzle-game.js', 'utf8');
assert.ok(!/offsets|TetOffsets/.test(game), 'gameplay must not read offsets (sprites are pre-rendered)');

console.log('PASS: independent per-part offsets, limits, undo, legacy/malformed data, wiring');
