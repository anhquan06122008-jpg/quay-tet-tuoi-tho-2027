// 5 hand-crafted 2D side-scrolling Tết platformer levels for Mario Đại Náo Năm Dê.
// World coordinates in pixels; canvas viewport is 1280 x 640 with ground floor at y = 560.
(function (root) {
  'use strict';

  const FLOOR_Y = 560;
  const TILE = 44;

  const themes = [
    {
      id: 'village',
      skyTop: '#2b193d',
      skyMid: '#7c2d3f',
      skyBot: '#f59e56',
      hillFar: '#4c1d3d',
      hillNear: '#7f1d1d',
      groundTop: '#d97706',
      groundBody: '#5c2d1e',
      accent: '#facc15',
      label: 'Làng Tết Khởi Đầu'
    },
    {
      id: 'cave',
      skyTop: '#0f172a',
      skyMid: '#1e1b4b',
      skyBot: '#312e81',
      hillFar: '#1e293b',
      hillNear: '#272348',
      groundTop: '#0d9488',
      groundBody: '#1e293b',
      accent: '#2dd4bf',
      label: 'Hang Động Ngọc Xuân'
    },
    {
      id: 'forest',
      skyTop: '#164e63',
      skyMid: '#0f766e',
      skyBot: '#fde68a',
      hillFar: '#115e59',
      hillNear: '#15803d',
      groundTop: '#65a30d',
      groundBody: '#422006',
      accent: '#facc15',
      label: 'Rừng Mai Bí Ẩn'
    },
    {
      id: 'mountain',
      skyTop: '#1e1b4b',
      skyMid: '#9a3412',
      skyBot: '#fcd34d',
      hillFar: '#78350f',
      hillNear: '#92400e',
      groundTop: '#f59e0b',
      groundBody: '#451a03',
      accent: '#fef08a',
      label: 'Núi Dê Đại Náo'
    },
    {
      id: 'palace',
      skyTop: '#450a0a',
      skyMid: '#991b1b',
      skyBot: '#f59e0b',
      hillFar: '#7f1d1d',
      hillNear: '#b45309',
      groundTop: '#f5c542',
      groundBody: '#5c1919',
      accent: '#fff0b3',
      label: 'Cung Điện Xuân Vàng'
    }
  ];

  const worlds = themes.map(t => t.label);

  // Level definitions: each has unique width, pits, platforms, blocks (brick / question),
  // springs (Trống Hội), lifts, spikes (Gai pháo), enemies, stars (3/level), checkpoint, flagpole.
  const definitions = [
    // MÀN 1: Khai Xuân Nhập Môn (Dễ — Làng Tết Khởi Đầu)
    {
      name: 'Khai Xuân Nhập Môn',
      difficulty: 'Dễ',
      width: 2880,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1460, y: FLOOR_Y },
      flagpole: { x: 2680, y: FLOOR_Y, h: 250 },
      pits: [[920, 130], [1860, 140]],
      platforms: [
        { x: 520, y: 455, w: 180, h: 20, style: 'wood' },
        { x: 1120, y: 430, w: 170, h: 20, style: 'wood' },
        { x: 1580, y: 450, w: 180, h: 20, style: 'wood' },
        { x: 2120, y: 440, w: 200, h: 20, style: 'wood' }
      ],
      blocks: [
        { x: 340, y: 410, kind: 'question', item: 'shield' },
        { x: 384, y: 410, kind: 'brick' },
        { x: 428, y: 410, kind: 'question', item: 'coin' },
        { x: 760, y: 400, kind: 'brick' },
        { x: 804, y: 400, kind: 'question', item: 'speed' },
        { x: 1290, y: 360, kind: 'question', item: 'coin' },
        { x: 1334, y: 360, kind: 'brick' },
        { x: 2050, y: 360, kind: 'question', item: 'shield' },
        { x: 2380, y: 410, kind: 'brick' },
        { x: 2424, y: 410, kind: 'question', item: 'coin' }
      ],
      springs: [
        { x: 1060, y: FLOOR_Y - 22, w: 48, h: 22 }
      ],
      lifts: [],
      spikes: [],
      enemies: [
        { type: 'nien_thu', x: 650, y: FLOOR_Y - 38, minX: 540, maxX: 860, speed: 68 },
        { type: 'nien_thu', x: 1620, y: FLOOR_Y - 38, minX: 1500, maxX: 1810, speed: 74 },
        { type: 'lan_nghich', x: 2260, y: FLOOR_Y - 40, minX: 2060, maxX: 2540, speed: 82 }
      ],
      stars: [
        { x: 610, y: 410 },
        { x: 1205, y: 380 },
        { x: 2220, y: 390 }
      ]
    },

    // MÀN 2: Hang Đèn Lồng (Trung bình — Hang Động Ngọc Xuân)
    {
      name: 'Hang Đèn Lồng',
      difficulty: 'Trung bình',
      width: 3120,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1560, y: FLOOR_Y },
      flagpole: { x: 2920, y: FLOOR_Y, h: 250 },
      pits: [[720, 150], [1280, 170], [2180, 170]],
      platforms: [
        { x: 380, y: 450, w: 170, h: 20, style: 'stone' },
        { x: 620, y: 370, w: 160, h: 20, style: 'stone' },
        { x: 960, y: 430, w: 190, h: 20, style: 'stone' },
        { x: 1720, y: 440, w: 180, h: 20, style: 'stone' },
        { x: 1960, y: 360, w: 170, h: 20, style: 'stone' },
        { x: 2460, y: 430, w: 200, h: 20, style: 'stone' }
      ],
      blocks: [
        { x: 280, y: 410, kind: 'question', item: 'shield' },
        { x: 520, y: 310, kind: 'brick' },
        { x: 564, y: 310, kind: 'question', item: 'coin' },
        { x: 1040, y: 310, kind: 'question', item: 'speed' },
        { x: 1640, y: 400, kind: 'brick' },
        { x: 1684, y: 400, kind: 'question', item: 'shield' },
        { x: 2540, y: 310, kind: 'question', item: 'star_power' }
      ],
      springs: [
        { x: 1190, y: FLOOR_Y - 22, w: 48, h: 22 },
        { x: 2100, y: FLOOR_Y - 22, w: 48, h: 22 }
      ],
      lifts: [
        { x: 1320, y: 470, top: 340, bottom: 500, w: 84, h: 16, speed: 80 }
      ],
      spikes: [
        { x: 1860, y: FLOOR_Y - 20, w: 56, h: 20 }
      ],
      enemies: [
        { type: 'nien_thu', x: 520, y: FLOOR_Y - 38, minX: 400, maxX: 670, speed: 78 },
        { type: 'lan_nghich', x: 1020, y: FLOOR_Y - 40, minX: 900, maxX: 1170, speed: 92 },
        { type: 'nien_thu', x: 1760, y: 440 - 38, minX: 1720, maxX: 1860, speed: 70 },
        { type: 'tieu_yeu', x: 2580, y: FLOOR_Y - 42, minX: 2390, maxX: 2790, speed: 98 }
      ],
      stars: [
        { x: 700, y: 325 },
        { x: 1362, y: 295 },
        { x: 2045, y: 315 }
      ]
    },

    // MÀN 3: Rừng Mai Đầu Xuân (Trung bình – Khó — Rừng Mai Bí Ẩn)
    {
      name: 'Rừng Mai Đầu Xuân',
      difficulty: 'Trung bình – Khó',
      width: 3360,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1680, y: FLOOR_Y },
      flagpole: { x: 3160, y: FLOOR_Y, h: 250 },
      pits: [[620, 180], [1160, 210], [2020, 220], [2620, 170]],
      platforms: [
        { x: 360, y: 455, w: 150, h: 20, style: 'bamboo' },
        { x: 640, y: 440, w: 130, h: 20, style: 'bamboo' },
        { x: 920, y: 410, w: 160, h: 20, style: 'bamboo' },
        { x: 1200, y: 440, w: 130, h: 20, style: 'bamboo' },
        { x: 1440, y: 380, w: 150, h: 20, style: 'bamboo' },
        { x: 1840, y: 450, w: 140, h: 20, style: 'bamboo' },
        { x: 2070, y: 410, w: 130, h: 20, style: 'bamboo' },
        { x: 2360, y: 380, w: 170, h: 20, style: 'bamboo' },
        { x: 2840, y: 440, w: 170, h: 20, style: 'bamboo' }
      ],
      blocks: [
        { x: 260, y: 410, kind: 'question', item: 'shield' },
        { x: 420, y: 330, kind: 'brick' },
        { x: 464, y: 330, kind: 'question', item: 'speed' },
        { x: 980, y: 290, kind: 'question', item: 'coin' },
        { x: 1740, y: 400, kind: 'question', item: 'shield' },
        { x: 2410, y: 260, kind: 'question', item: 'star_power' },
        { x: 2454, y: 260, kind: 'brick' }
      ],
      springs: [
        { x: 850, y: FLOOR_Y - 22, w: 48, h: 22 },
        { x: 2540, y: FLOOR_Y - 22, w: 48, h: 22 }
      ],
      lifts: [
        { x: 1560, y: 460, top: 320, bottom: 500, w: 80, h: 16, speed: 92 }
      ],
      spikes: [
        { x: 1020, y: FLOOR_Y - 20, w: 56, h: 20 },
        { x: 2300, y: FLOOR_Y - 20, w: 56, h: 20 }
      ],
      enemies: [
        { type: 'nien_thu', x: 480, y: FLOOR_Y - 38, minX: 340, maxX: 580, speed: 84 },
        { type: 'lan_nghich', x: 940, y: FLOOR_Y - 40, minX: 830, maxX: 990, speed: 96 },
        { type: 'tieu_yeu', x: 1470, y: FLOOR_Y - 42, minX: 1400, maxX: 1650, speed: 102 },
        { type: 'lan_nghich', x: 2390, y: 380 - 40, minX: 2360, maxX: 2490, speed: 80 },
        { type: 'tieu_yeu', x: 2920, y: FLOOR_Y - 42, minX: 2810, maxX: 3070, speed: 108 }
      ],
      stars: [
        { x: 1000, y: 365 },
        { x: 1515, y: 330 },
        { x: 2445, y: 335 }
      ]
    },

    // MÀN 4: Đỉnh Dê Vàng (Khó — Núi Dê Đại Náo)
    {
      name: 'Đỉnh Dê Vàng',
      difficulty: 'Khó',
      width: 3520,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1760, y: FLOOR_Y },
      flagpole: { x: 3320, y: FLOOR_Y, h: 250 },
      pits: [[580, 190], [1080, 220], [1920, 220], [2500, 230]],
      platforms: [
        { x: 340, y: 450, w: 150, h: 20, style: 'gold' },
        { x: 610, y: 390, w: 140, h: 20, style: 'gold' },
        { x: 860, y: 330, w: 150, h: 20, style: 'gold' },
        { x: 1360, y: 440, w: 170, h: 20, style: 'gold' },
        { x: 1580, y: 350, w: 150, h: 20, style: 'gold' },
        { x: 2180, y: 430, w: 160, h: 20, style: 'gold' },
        { x: 2380, y: 340, w: 140, h: 20, style: 'gold' },
        { x: 2780, y: 430, w: 180, h: 20, style: 'gold' },
        { x: 3000, y: 350, w: 150, h: 20, style: 'gold' }
      ],
      blocks: [
        { x: 250, y: 410, kind: 'question', item: 'shield' },
        { x: 910, y: 210, kind: 'question', item: 'speed' },
        { x: 1420, y: 320, kind: 'brick' },
        { x: 1464, y: 320, kind: 'question', item: 'coin' },
        { x: 1820, y: 400, kind: 'question', item: 'shield' },
        { x: 2230, y: 310, kind: 'question', item: 'star_power' },
        { x: 2840, y: 310, kind: 'brick' },
        { x: 2884, y: 310, kind: 'question', item: 'speed' }
      ],
      springs: [
        { x: 500, y: FLOOR_Y - 22, w: 48, h: 22 },
        { x: 1850, y: FLOOR_Y - 22, w: 48, h: 22 },
        { x: 2430, y: FLOOR_Y - 22, w: 48, h: 22 }
      ],
      lifts: [
        { x: 1150, y: 460, top: 310, bottom: 500, w: 80, h: 16, speed: 100 },
        { x: 1990, y: 450, top: 300, bottom: 495, w: 80, h: 16, speed: 105 },
        { x: 2580, y: 450, top: 300, bottom: 495, w: 80, h: 16, speed: 108 }
      ],
      spikes: [
        { x: 920, y: FLOOR_Y - 20, w: 64, h: 20 },
        { x: 1560, y: FLOOR_Y - 20, w: 64, h: 20 },
        { x: 2920, y: FLOOR_Y - 20, w: 64, h: 20 }
      ],
      enemies: [
        { type: 'lan_nghich', x: 400, y: FLOOR_Y - 40, minX: 300, maxX: 480, speed: 95 },
        { type: 'tieu_yeu', x: 880, y: 330 - 42, minX: 860, maxX: 970, speed: 75 },
        { type: 'lan_nghich', x: 1410, y: FLOOR_Y - 40, minX: 1320, maxX: 1520, speed: 105 },
        { type: 'tieu_yeu', x: 2240, y: FLOOR_Y - 42, minX: 2160, maxX: 2390, speed: 112 },
        { type: 'lan_nghich', x: 2810, y: 430 - 40, minX: 2780, maxX: 2920, speed: 88 },
        { type: 'tieu_yeu', x: 3080, y: FLOOR_Y - 42, minX: 3000, maxX: 3240, speed: 116 }
      ],
      stars: [
        { x: 935, y: 285 },
        { x: 1655, y: 305 },
        { x: 3075, y: 305 }
      ]
    },

    // MÀN 5: Đại Náo Cổng Trời Năm Dê (Rất khó — Cung Điện Xuân Vàng)
    {
      name: 'Đại Náo Cổng Trời Năm Dê',
      difficulty: 'Rất khó',
      width: 3840,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1920, y: FLOOR_Y },
      flagpole: { x: 3620, y: FLOOR_Y, h: 265 },
      pits: [[560, 200], [1080, 230], [1600, 200], [2200, 230], [2820, 230]],
      platforms: [
        { x: 340, y: 450, w: 145, h: 20, style: 'palace' },
        { x: 600, y: 380, w: 135, h: 20, style: 'palace' },
        { x: 860, y: 420, w: 160, h: 20, style: 'palace' },
        { x: 1360, y: 380, w: 160, h: 20, style: 'palace' },
        { x: 1640, y: 330, w: 140, h: 20, style: 'palace' },
        { x: 2020, y: 430, w: 140, h: 20, style: 'palace' },
        { x: 2480, y: 410, w: 170, h: 20, style: 'palace' },
        { x: 2680, y: 320, w: 140, h: 20, style: 'palace' },
        { x: 3120, y: 420, w: 180, h: 20, style: 'palace' },
        { x: 3340, y: 330, w: 150, h: 20, style: 'palace' }
      ],
      blocks: [
        { x: 240, y: 410, kind: 'question', item: 'shield' },
        { x: 400, y: 330, kind: 'question', item: 'speed' },
        { x: 910, y: 300, kind: 'brick' },
        { x: 954, y: 300, kind: 'question', item: 'coin' },
        { x: 1420, y: 260, kind: 'question', item: 'star_power' },
        { x: 1960, y: 400, kind: 'question', item: 'shield' },
        { x: 2530, y: 290, kind: 'question', item: 'speed' },
        { x: 3170, y: 300, kind: 'brick' },
        { x: 3214, y: 300, kind: 'question', item: 'star_power' }
      ],
      springs: [
        { x: 490, y: FLOOR_Y - 22, w: 48, h: 22 },
        { x: 1520, y: FLOOR_Y - 22, w: 48, h: 22 },
        { x: 2120, y: FLOOR_Y - 22, w: 48, h: 22 },
        { x: 2740, y: FLOOR_Y - 22, w: 48, h: 22 }
      ],
      lifts: [
        { x: 1150, y: 460, top: 300, bottom: 500, w: 80, h: 16, speed: 110 },
        { x: 2270, y: 450, top: 295, bottom: 495, w: 80, h: 16, speed: 112 },
        { x: 2890, y: 450, top: 295, bottom: 495, w: 80, h: 16, speed: 116 }
      ],
      spikes: [
        { x: 900, y: FLOOR_Y - 20, w: 64, h: 20 },
        { x: 1430, y: FLOOR_Y - 20, w: 64, h: 20 },
        { x: 2560, y: FLOOR_Y - 20, w: 64, h: 20 },
        { x: 3220, y: FLOOR_Y - 20, w: 64, h: 20 }
      ],
      enemies: [
        { type: 'lan_nghich', x: 380, y: FLOOR_Y - 40, minX: 290, maxX: 470, speed: 102 },
        { type: 'tieu_yeu', x: 880, y: 420 - 42, minX: 860, maxX: 980, speed: 82 },
        { type: 'tieu_yeu', x: 1380, y: FLOOR_Y - 42, minX: 1320, maxX: 1510, speed: 115 },
        { type: 'lan_nghich', x: 2040, y: FLOOR_Y - 40, minX: 1960, maxX: 2110, speed: 112 },
        { type: 'tieu_yeu', x: 2500, y: 410 - 42, minX: 2480, maxX: 2610, speed: 92 },
        { type: 'lan_nghich', x: 3140, y: FLOOR_Y - 40, minX: 3060, maxX: 3210, speed: 118 },
        { type: 'tieu_yeu', x: 3360, y: FLOOR_Y - 42, minX: 3300, maxX: 3540, speed: 124 }
      ],
      stars: [
        { x: 668, y: 335 },
        { x: 1710, y: 285 },
        { x: 3415, y: 285 }
      ]
    }
  ];

  // Build solid ground segments from level width & pit intervals
  function buildGroundSegments(width, pits) {
    const sorted = [...pits].sort((a, b) => a[0] - b[0]);
    const segs = [];
    let cursor = 0;
    for (const [px, pw] of sorted) {
      if (px > cursor) segs.push({ x: cursor, y: FLOOR_Y, w: px - cursor, h: 120 });
      cursor = Math.max(cursor, px + pw);
    }
    if (cursor < width) segs.push({ x: cursor, y: FLOOR_Y, w: width - cursor, h: 120 });
    return segs;
  }

  function build(index) {
    const safeIdx = Math.max(0, Math.min(definitions.length - 1, index));
    const def = definitions[safeIdx];
    const theme = themes[safeIdx];
    return {
      index: safeIdx,
      name: def.name,
      world: safeIdx,
      worldName: theme.label,
      difficulty: def.difficulty,
      theme,
      width: def.width,
      height: 640,
      floor: FLOOR_Y,
      spawn: { ...def.spawn },
      checkpoint: { ...def.checkpoint, reached: false },
      flagpole: { ...def.flagpole, pulled: false, flagY: def.flagpole.y - def.flagpole.h + 24 },
      pits: def.pits.map(p => [...p]),
      ground: buildGroundSegments(def.width, def.pits),
      platforms: def.platforms.map(p => ({ ...p })),
      blocks: def.blocks.map(b => ({
        x: b.x, y: b.y, w: TILE, h: TILE,
        kind: b.kind, item: b.item || 'coin',
        used: false, broken: false, bump: 0
      })),
      springs: def.springs.map(s => ({ ...s, bounceAnim: 0 })),
      lifts: def.lifts.map(l => ({ ...l, dir: -1, dx: 0, dy: 0 })),
      spikes: def.spikes.map(s => ({ ...s })),
      enemies: def.enemies.map(e => ({
        ...e, w: 38, h: e.type === 'tieu_yeu' ? 42 : 38,
        vx: e.speed, alive: true, squashTimer: 0
      })),
      stars: def.stars.map((s, i) => ({ id: i, x: s.x, y: s.y, taken: false })),
      items: []
    };
  }

  root.MarioLevels = { FLOOR_Y, TILE, themes, worlds, definitions, build };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MarioLevels;
})(globalThis);
