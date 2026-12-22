// Independent X/Y placement offsets for each decorative part, stored per character in state.offsets.
(function (root) {
  'use strict';
  const LIMIT = 40;            // max |offset| in studio units; keeps parts inside the preview and sprite crop
  const STEPS = { small: 1, medium: 3, large: 8 };
  const PARTS = [
    ['hair', 'Tóc'], ['headwear', 'Mũ / vương miện / khăn đội đầu'], ['glasses', 'Kính'],
    ['earrings', 'Khuyên tai'], ['chain', 'Dây chuyền'], ['scarf', 'Khăn choàng'],
    ['bracelet', 'Vòng tay'], ['propLeft', 'Đồ cầm tay trái'], ['propRight', 'Đồ cầm tay phải']
  ];
  const KEYS = PARTS.map(p => p[0]);
  const LABELS = Object.fromEntries(PARTS);
  const history = { fire: [], water: [] };
  const clamp = v => Math.max(-LIMIT, Math.min(LIMIT, Math.round(Number(v) || 0)));
  const blank = () => Object.fromEntries(KEYS.map(k => [k, { x: 0, y: 0 }]));

  // Accepts missing / malformed data (old saves) and fills safe defaults without touching other parts.
  function normalize(state) {
    const src = state && typeof state.offsets === 'object' && state.offsets ? state.offsets : {};
    const out = blank();
    for (const k of KEYS) {
      const o = src[k];
      if (o && typeof o === 'object') out[k] = { x: clamp(o.x), y: clamp(o.y) };
    }
    state.offsets = out;
    return out;
  }
  function get(state, key) { return normalize(state)[key] || { x: 0, y: 0 }; }
  function snapshot(state) { return JSON.parse(JSON.stringify(normalize(state))); }
  function remember(state) {
    const h = history[state.element] || (history[state.element] = []);
    h.push(snapshot(state)); if (h.length > 50) h.shift();
  }
  function set(state, key, x, y) {
    if (!KEYS.includes(key)) return false;
    const cur = get(state, key), nx = clamp(x), ny = clamp(y);
    if (cur.x === nx && cur.y === ny) return false;
    remember(state); state.offsets[key] = { x: nx, y: ny }; return true;
  }
  function nudge(state, key, dx, dy) {
    const c = get(state, key); return set(state, key, c.x + dx, c.y + dy);
  }
  function reset(state, key) { return set(state, key, 0, 0); }
  function canUndo(state) { return (history[state.element] || []).length > 0; }
  function undo(state) {
    const h = history[state.element]; if (!h || !h.length) return false;
    state.offsets = h.pop(); normalize(state); return true;
  }
  function clearHistory(element) { if (element) history[element] = []; else { history.fire = []; history.water = []; } }
  function apply(ctx, state, key) { const o = get(state, key); ctx.translate(o.x, o.y); }

  const api = { LIMIT, STEPS, KEYS, LABELS, blank, normalize, get, set, nudge, reset, undo, canUndo, clearHistory, apply };
  root.TetOffsets = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
