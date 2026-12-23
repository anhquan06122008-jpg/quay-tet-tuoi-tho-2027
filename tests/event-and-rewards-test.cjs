const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const J = require('../js/tet-journey.js');

const root = path.join(__dirname, '..');

// 1. Validate 5 worlds, 20 levels, 60 stars, 5 Ấn Khai Xuân, 16 chars HAPPY NEW YEAR 2027, 20/40/60 milestones
assert.equal(J.worlds.length, 5, 'Must have 5 worlds');
assert.equal(J.MAX_LEVELS, 20, 'Must have 20 levels');
assert.equal(J.MAX_STARS, 60, 'Must cap at 60 stars');
assert.equal(J.greetingChars.length, 16, 'HAPPY NEW YEAR 2027 must have 16 non-space characters');
assert.equal(J.greetingChars.join(''), 'HAPPYNEWYEAR2027');
assert.deepEqual(J.milestones.map(m => m.stars), [20, 40, 60], 'Unlock milestones must be 20, 40, 60 stars');

// Empty state
assert.equal(J.totalStars({}), 0);
assert.equal(J.earnedSeals({}).filter(s => s.unlocked).length, 0);
assert.equal(J.unlockedMilestones({}).filter(m => m.unlocked).length, 0);
assert.equal(J.collectedGreeting({}), '····· ··· ···· ····');

// Partial completion: World 1 (4 levels, 3 stars each = 12 stars) + 3 levels in World 2 (9 stars -> 21 total)
const rooms = {};
for (let i = 0; i < 7; i++) rooms[i] = { done: true, stars: 3, gems: 3, time: 18 };
assert.equal(J.totalStars(rooms), 21);
assert.equal(J.worldDone(rooms, 0), true, 'World 1 completed');
assert.equal(J.worldDone(rooms, 1), false, 'World 2 incomplete');
assert.equal(J.earnedSeals(rooms).filter(s => s.unlocked).length, 1, '1 Ấn Khai Xuân earned');
assert.deepEqual(J.unlockedMilestones(rooms).map(m => m.unlocked), [true, false, false], '20-star milestone unlocked');
assert.equal(J.collectedCount(rooms), 7);
assert.equal(J.collectedGreeting(rooms), 'HAPPY NE· ···· ····');

// Full completion: all 20 levels with 3 stars (even if gems > 3, must clamp to 3/level and 60 total)
for (let i = 0; i < 20; i++) rooms[i] = { done: true, stars: 5, gems: 9, time: 15 };
assert.equal(J.totalStars(rooms), 60, 'Must clamp to 60 stars max');
assert.equal(J.earnedSeals(rooms).filter(s => s.unlocked).length, 5, 'All 5 Ấn Khai Xuân earned');
assert.deepEqual(J.unlockedMilestones(rooms).map(m => m.unlocked), [true, true, true], 'All 20/40/60 milestones unlocked');
assert.equal(J.collectedGreeting(rooms), 'HAPPY NEW YEAR 2027');

// 2. Website HTML, SEO, JSON-LD, and local asset/link integrity
const pages = ['index.html', 'lua-nuoc-ai.html', 'studio.html', 'duong-dua-co-dien.html'];
for (const page of pages) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  assert.ok(/<title>[^<]+<\/title>/i.test(html), `${page} needs <title>`);
  assert.ok(/rel="icon"/i.test(html), `${page} needs favicon`);

  // Verify every local href/src resolves to an existing file
  const refs = [...html.matchAll(/(?:src|href)="([^"#?]+)"/g)].map(m => m[1]);
  for (const ref of refs) {
    if (/^(https?:|mailto:|tel:|data:)/i.test(ref)) continue;
    const full = path.join(root, ref);
    assert.ok(fs.existsSync(full), `${page} references missing local file: ${ref}`);
  }
}

// Validate JSON-LD in index.html
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const ldMatch = indexHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
assert.ok(ldMatch, 'index.html must contain JSON-LD structured data');
const ld = JSON.parse(ldMatch[1]);
assert.ok(Array.isArray(ld['@graph']) && ld['@graph'].length >= 3, 'JSON-LD graph must include WebSite, VideoGame, FAQPage');

// Validate robots.txt & sitemap.xml
assert.ok(fs.existsSync(path.join(root, 'robots.txt')), 'robots.txt must exist');
assert.ok(fs.existsSync(path.join(root, 'sitemap.xml')), 'sitemap.xml must exist');
const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
assert.ok(robots.includes('OAI-SearchBot') && robots.includes('Sitemap:'), 'robots.txt must allow search bots & declare sitemap');

console.log('PASS: 60 stars, 5 seals, 16 chars HAPPY NEW YEAR 2027, 20/40/60 milestones, SEO/JSON-LD, and all local assets verified');
