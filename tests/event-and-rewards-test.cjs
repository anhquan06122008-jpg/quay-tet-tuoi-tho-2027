const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const J = require('../js/tet-journey.js');

const root = path.join(__dirname, '..');

// 1. Validate 5 stages, 15 stars, 5 Ấn Khai Xuân, 5 blessing words, 5/10/15 milestones
assert.equal(J.worlds.length, 5, 'Must have 5 worlds');
assert.equal(J.MAX_LEVELS, 5, 'Must have 5 stages');
assert.equal(J.MAX_STARS, 15, 'Must cap at 15 stars (3 x 5)');
assert.equal(J.greetingChars.length, 5, 'Must have 5 stage blessing tokens');
assert.deepEqual(J.milestones.map(m => m.stars), [5, 10, 15], 'Unlock milestones must be 5, 10, 15 stars');

assert.equal(J.totalStars({}), 0);
assert.equal(J.earnedSeals({}).filter(s => s.unlocked).length, 0);
assert.equal(J.unlockedMilestones({}).filter(m => m.unlocked).length, 0);

// Partial completion: 2 stages x 3 stars = 6 stars -> 2 seals + 5-star milestone
const rooms = { 0: { done: true, stars: 3, time: 14 }, 1: { done: true, stars: 3, time: 18 } };
assert.equal(J.totalStars(rooms), 6);
assert.equal(J.earnedSeals(rooms).filter(s => s.unlocked).length, 2);
assert.deepEqual(J.unlockedMilestones(rooms).map(m => m.unlocked), [true, false, false]);

// Full completion: all 5 stages (even with excess values, clamps to 15)
for (let i = 0; i < 5; i++) rooms[i] = { done: true, stars: 9, gems: 9, time: 12 };
assert.equal(J.totalStars(rooms), 15);
assert.equal(J.earnedSeals(rooms).filter(s => s.unlocked).length, 5);
assert.deepEqual(J.unlockedMilestones(rooms).map(m => m.unlocked), [true, true, true]);
assert.equal(J.collectedCount(rooms), 5);

// 2. Website HTML, SEO, JSON-LD, Teachable Machine controls, and local asset integrity
const pages = ['index.html', 'lua-nuoc-ai.html', 'studio.html', 'duong-dua-co-dien.html'];
for (const page of pages) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  assert.ok(/<title>[^<]+<\/title>/i.test(html), `${page} needs <title>`);
  assert.ok(/rel="icon"/i.test(html), `${page} needs favicon`);

  const refs = [...html.matchAll(/(?:src|href)="([^"#?]+)"/g)].map(m => m[1]);
  for (const ref of refs) {
    if (/^(https?:|mailto:|tel:|data:)/i.test(ref)) continue;
    const full = path.join(root, ref);
    assert.ok(fs.existsSync(full), `${page} references missing local file: ${ref}`);
  }
}

const gameHtml = fs.readFileSync(path.join(root, 'lua-nuoc-ai.html'), 'utf8');
assert.ok(gameHtml.includes('tmModelType') && gameHtml.includes('tmLocalFiles') && gameHtml.includes('tmClassBars'), 'lua-nuoc-ai.html must include full Teachable Machine controls');

const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const ldMatch = indexHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
assert.ok(ldMatch, 'index.html must contain JSON-LD structured data');
const ld = JSON.parse(ldMatch[1]);
assert.ok(Array.isArray(ld['@graph']) && ld['@graph'].length >= 3, 'JSON-LD graph must include WebSite, VideoGame, FAQPage');

assert.ok(fs.existsSync(path.join(root, 'robots.txt')));
assert.ok(fs.existsSync(path.join(root, 'sitemap.xml')));

console.log('PASS: 5 stages, 15 stars, 5 seals, 5/10/15 milestones, Teachable Machine UI, SEO/JSON-LD, and local assets verified');
