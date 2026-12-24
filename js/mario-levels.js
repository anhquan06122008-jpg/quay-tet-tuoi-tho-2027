// 5 hand-crafted 2D side-scrolling Tết platformer levels for Mario Đại Náo Năm Dê.
// Progressive Webcam-friendly difficulty:
// - Màn 1: Straight path, few light obstacles, NO enemies.
// - Màn 2: Slightly harder (small pits + lift + platforms), NO enemies.
// - Màn 3: Enemies appear (3 patrolling enemies) + bamboo bridges.
// - Màn 4: Harder (4 enemies, 2 lifts, spikes, higher platforms).
// - Màn 5: Matches previous Màn 4 layout (6 enemies, 3 lifts, 3 springs, 3 spikes) in Golden Palace theme.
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

  const definitions = [
    // MÀN 1: Khai Xuân Nhập Môn — Đường thẳng, vài vật cản nhẹ, KHÔNG có quái
    {
      name: 'Khai Xuân Nhập Môn',
      difficulty: 'Rất dễ',
      width: 2480,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1240, y: FLOOR_Y },
      flagpole: { x: 2280, y: FLOOR_Y, h: 250 },
      pits: [],
      platforms: [
        { x: 560, y: 465, w: 190, h: 20, style: 'wood' },
        { x: 1380, y: 455, w: 200, h: 20, style: 'wood' },
        { x: 1860, y: 455, w: 190, h: 20, style: 'wood' }
      ],
      blocks: [
        { x: 340, y: 420, kind: 'question', item: 'shield' },
        { x: 384, y: 420, kind: 'brick' },
        { x: 428, y: 420, kind: 'question', item: 'coin' },
        { x: 960, y: 420, kind: 'question', item: 'speed' },
        { x: 1004, y: 420, kind: 'brick' },
        { x: 1680, y: 420, kind: 'question', item: 'coin' }
      ],
      springs: [
        { x: 1120, y: FLOOR_Y - 22, w: 48, h: 22 }
      ],
      lifts: [],
      spikes: [
        { x: 860, y: FLOOR_Y - 20, w: 48, h: 20 }
      ],
      enemies: [],
      stars: [
        { x: 655, y: 420 },
        { x: 1480, y: 410 },
        { x: 1955, y: 410 }
      ]
    },

    // MÀN 2: Hang Đèn Lồng — Hơi khó lên 1 xíu (2 hố nhỏ + thang nâng), CHƯA có quái
    {
      name: 'Hang Đèn Lồng',
      difficulty: 'Dễ – Trung bình',
      width: 2800,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1420, y: FLOOR_Y },
      flagpole: { x: 2600, y: FLOOR_Y, h: 250 },
      pits: [[820, 125], [1880, 135]],
      platforms: [
        { x: 460, y: 460, w: 180, h: 20, style: 'stone' },
        { x: 1040, y: 430, w: 190, h: 20, style: 'stone' },
        { x: 1580, y: 450, w: 180, h: 20, style: 'stone' },
        { x: 2140, y: 430, w: 200, h: 20, style: 'stone' }
      ],
      blocks: [
        { x: 300, y: 415, kind: 'question', item: 'shield' },
        { x: 680, y: 390, kind: 'brick' },
        { x: 724, y: 390, kind: 'question', item: 'coin' },
        { x: 1500, y: 400, kind: 'question', item: 'speed' },
        { x: 2220, y: 315, kind: 'question', item: 'coin' }
      ],
      springs: [
        { x: 1280, y: FLOOR_Y - 22, w: 48, h: 22 }
      ],
      lifts: [
        { x: 1760, y: 470, top: 360, bottom: 505, w: 84, h: 16, speed: 68 }
      ],
      spikes: [
        { x: 1180, y: FLOOR_Y - 20, w: 50, h: 20 }
      ],
      enemies: [],
      stars: [
        { x: 550, y: 415 },
        { x: 1135, y: 385 },
        { x: 2240, y: 385 }
      ]
    },

    // MÀN 3: Rừng Mai Đầu Xuân — Bắt đầu xuất hiện mấy con quái tuần tra!
    {
      name: 'Rừng Mai Đầu Xuân',
      difficulty: 'Trung bình',
      width: 3120,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1560, y: FLOOR_Y },
      flagpole: { x: 2920, y: FLOOR_Y, h: 250 },
      pits: [[760, 145], [1340, 155], [2240, 155]],
      platforms: [
        { x: 400, y: 455, w: 170, h: 20, style: 'bamboo' },
        { x: 960, y: 430, w: 180, h: 20, style: 'bamboo' },
        { x: 1720, y: 445, w: 170, h: 20, style: 'bamboo' },
        { x: 1980, y: 375, w: 160, h: 20, style: 'bamboo' },
        { x: 2480, y: 430, w: 190, h: 20, style: 'bamboo' }
      ],
      blocks: [
        { x: 280, y: 410, kind: 'question', item: 'shield' },
        { x: 1020, y: 315, kind: 'question', item: 'speed' },
        { x: 1640, y: 400, kind: 'brick' },
        { x: 1684, y: 400, kind: 'question', item: 'shield' },
        { x: 2540, y: 315, kind: 'question', item: 'star_power' }
      ],
      springs: [
        { x: 1220, y: FLOOR_Y - 22, w: 48, h: 22 },
        { x: 2150, y: FLOOR_Y - 22, w: 48, h: 22 }
      ],
      lifts: [
        { x: 1380, y: 470, top: 345, bottom: 500, w: 84, h: 16, speed: 78 }
      ],
      spikes: [
        { x: 1860, y: FLOOR_Y - 20, w: 54, h: 20 }
      ],
      enemies: [
        { type: 'nien_thu', x: 560, y: FLOOR_Y - 38, minX: 430, maxX: 700, speed: 68 },
        { type: 'lan_nghich', x: 1040, y: FLOOR_Y - 40, minX: 930, maxX: 1180, speed: 78 },
        { type: 'nien_thu', x: 2580, y: FLOOR_Y - 38, minX: 2440, maxX: 2790, speed: 82 }
      ],
      stars: [
        { x: 485, y: 410 },
        { x: 1422, y: 300 },
        { x: 2060, y: 330 }
      ]
    },

    // MÀN 4: Đỉnh Dê Vàng — Khó hơn Màn 3 một xíu
    {
      name: 'Đỉnh Dê Vàng',
      difficulty: 'Trung bình – Khó',
      width: 3360,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1680, y: FLOOR_Y },
      flagpole: { x: 3160, y: FLOOR_Y, h: 250 },
      pits: [[640, 165], [1180, 185], [2040, 185], [2640, 160]],
      platforms: [
        { x: 360, y: 455, w: 155, h: 20, style: 'gold' },
        { x: 660, y: 435, w: 130, h: 20, style: 'gold' },
        { x: 920, y: 405, w: 160, h: 20, style: 'gold' },
        { x: 1440, y: 380, w: 155, h: 20, style: 'gold' },
        { x: 1840, y: 445, w: 145, h: 20, style: 'gold' },
        { x: 2360, y: 380, w: 170, h: 20, style: 'gold' },
        { x: 2840, y: 435, w: 175, h: 20, style: 'gold' }
      ],
      blocks: [
        { x: 260, y: 410, kind: 'question', item: 'shield' },
        { x: 420, y: 330, kind: 'brick' },
        { x: 464, y: 330, kind: 'question', item: 'speed' },
        { x: 1740, y: 400, kind: 'question', item: 'shield' },
        { x: 2410, y: 265, kind: 'question', item: 'star_power' },
        { x: 2454, y: 265, kind: 'brick' }
      ],
      springs: [
        { x: 850, y: FLOOR_Y - 22, w: 48, h: 22 },
        { x: 2540, y: FLOOR_Y - 22, w: 48, h: 22 }
      ],
      lifts: [
        { x: 1230, y: 465, top: 325, bottom: 500, w: 82, h: 16, speed: 86 },
        { x: 2090, y: 460, top: 325, bottom: 500, w: 82, h: 16, speed: 90 }
      ],
      spikes: [
        { x: 1020, y: FLOOR_Y - 20, w: 56, h: 20 },
        { x: 2300, y: FLOOR_Y - 20, w: 56, h: 20 }
      ],
      enemies: [
        { type: 'nien_thu', x: 480, y: FLOOR_Y - 38, minX: 340, maxX: 590, speed: 78 },
        { type: 'lan_nghich', x: 940, y: FLOOR_Y - 40, minX: 830, maxX: 990, speed: 88 },
        { type: 'tieu_yeu', x: 1470, y: FLOOR_Y - 42, minX: 1400, maxX: 1640, speed: 94 },
        { type: 'tieu_yeu', x: 2920, y: FLOOR_Y - 42, minX: 2820, maxX: 3080, speed: 98 }
      ],
      stars: [
        { x: 1000, y: 360 },
        { x: 1515, y: 330 },
        { x: 2445, y: 335 }
      ]
    },

    // MÀN 5: Đại Náo Cổng Trời Năm Dê — Bằng Màn 4 cũ (độ khó đỉnh cao)
    {
      name: 'Đại Náo Cổng Trời Năm Dê',
      difficulty: 'Khó',
      width: 3520,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1760, y: FLOOR_Y },
      flagpole: { x: 3320, y: FLOOR_Y, h: 265 },
      pits: [[580, 190], [1080, 220], [1920, 220], [2500, 230]],
      platforms: [
        { x: 340, y: 450, w: 150, h: 20, style: 'palace' },
        { x: 610, y: 390, w: 140, h: 20, style: 'palace' },
        { x: 860, y: 330, w: 150, h: 20, style: 'palace' },
        { x: 1360, y: 440, w: 170, h: 20, style: 'palace' },
        { x: 1580, y: 350, w: 150, h: 20, style: 'palace' },
        { x: 2180, y: 430, w: 160, h: 20, style: 'palace' },
        { x: 2380, y: 340, w: 140, h: 20, style: 'palace' },
        { x: 2780, y: 430, w: 180, h: 20, style: 'palace' },
        { x: 3000, y: 350, w: 150, h: 20, style: 'palace' }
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
    }
  ];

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
