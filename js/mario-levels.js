// 5 Webcam-friendly 2D side-scrolling Tết platformer levels for Mario Đại Náo Năm Dê.
// Tuned specifically so Google Teachable Machine Pose control can beat Màn 1 -> Màn 5 comfortably!
(function (root) {
  'use strict';

  const FLOOR_Y = 560;
  const TILE = 44;

  const themes = [
    {
      id: 'village', skyTop: '#2b193d', skyMid: '#7c2d3f', skyBot: '#f59e56',
      hillFar: '#4c1d3d', hillNear: '#7f1d1d', groundTop: '#d97706', groundBody: '#5c2d1e',
      accent: '#facc15', label: 'Làng Tết Khởi Đầu'
    },
    {
      id: 'cave', skyTop: '#0f172a', skyMid: '#1e1b4b', skyBot: '#312e81',
      hillFar: '#1e293b', hillNear: '#272348', groundTop: '#0d9488', groundBody: '#1e293b',
      accent: '#2dd4bf', label: 'Hang Động Ngọc Xuân'
    },
    {
      id: 'forest', skyTop: '#164e63', skyMid: '#0f766e', skyBot: '#fde68a',
      hillFar: '#115e59', hillNear: '#15803d', groundTop: '#65a30d', groundBody: '#422006',
      accent: '#facc15', label: 'Rừng Mai Bí Ẩn'
    },
    {
      id: 'mountain', skyTop: '#1e1b4b', skyMid: '#9a3412', skyBot: '#fcd34d',
      hillFar: '#78350f', hillNear: '#92400e', groundTop: '#f59e0b', groundBody: '#451a03',
      accent: '#fef08a', label: 'Núi Dê Đại Náo'
    },
    {
      id: 'palace', skyTop: '#450a0a', skyMid: '#991b1b', skyBot: '#f59e0b',
      hillFar: '#7f1d1d', hillNear: '#b45309', groundTop: '#f5c542', groundBody: '#5c1919',
      accent: '#fff0b3', label: 'Cung Điện Xuân Vàng'
    }
  ];

  const worlds = themes.map(t => t.label);

  const definitions = [
    // MÀN 1: Khai Xuân Nhập Môn — Đường thẳng, 0 hố, 0 gai, 0 quái
    {
      name: 'Khai Xuân Nhập Môn',
      difficulty: 'Rất dễ',
      width: 2200,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1100, y: FLOOR_Y },
      flagpole: { x: 2020, y: FLOOR_Y, h: 250 },
      pits: [],
      platforms: [
        { x: 520, y: 470, w: 220, h: 20, style: 'wood' },
        { x: 1240, y: 465, w: 220, h: 20, style: 'wood' },
        { x: 1640, y: 465, w: 210, h: 20, style: 'wood' }
      ],
      blocks: [
        { x: 300, y: 425, kind: 'question', item: 'shield' },
        { x: 344, y: 425, kind: 'brick' },
        { x: 388, y: 425, kind: 'question', item: 'coin' },
        { x: 900, y: 425, kind: 'question', item: 'speed' },
        { x: 1500, y: 425, kind: 'question', item: 'coin' }
      ],
      springs: [
        { x: 1020, y: FLOOR_Y - 22, w: 54, h: 22 }
      ],
      lifts: [],
      spikes: [],
      enemies: [],
      stars: [
        { x: 630, y: 425 },
        { x: 1350, y: 420 },
        { x: 1745, y: 420 }
      ]
    },

    // MÀN 2: Hang Đèn Lồng — 1 hố nhỏ, 1 gai nhỏ, 1 thang nâng chậm, 0 quái
    {
      name: 'Hang Đèn Lồng',
      difficulty: 'Dễ',
      width: 2480,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1260, y: FLOOR_Y },
      flagpole: { x: 2300, y: FLOOR_Y, h: 250 },
      pits: [[960, 96]],
      platforms: [
        { x: 460, y: 465, w: 210, h: 20, style: 'stone' },
        { x: 1140, y: 455, w: 210, h: 20, style: 'stone' },
        { x: 1740, y: 450, w: 220, h: 20, style: 'stone' }
      ],
      blocks: [
        { x: 280, y: 420, kind: 'question', item: 'shield' },
        { x: 740, y: 410, kind: 'question', item: 'coin' },
        { x: 1460, y: 415, kind: 'question', item: 'speed' },
        { x: 1980, y: 410, kind: 'question', item: 'shield' }
      ],
      springs: [
        { x: 880, y: FLOOR_Y - 22, w: 54, h: 22 }
      ],
      lifts: [
        { x: 1580, y: 475, top: 385, bottom: 510, w: 96, h: 16, speed: 54 }
      ],
      spikes: [
        { x: 1360, y: FLOOR_Y - 18, w: 42, h: 18 }
      ],
      enemies: [],
      stars: [
        { x: 565, y: 420 },
        { x: 1245, y: 410 },
        { x: 1850, y: 405 }
      ]
    },

    // MÀN 3: Rừng Mai Đầu Xuân — Bắt đầu có 2 con quái đi chậm + 2 hố nhỏ
    {
      name: 'Rừng Mai Đầu Xuân',
      difficulty: 'Dễ – Trung bình',
      width: 2720,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1380, y: FLOOR_Y },
      flagpole: { x: 2540, y: FLOOR_Y, h: 250 },
      pits: [[880, 108], [1860, 112]],
      platforms: [
        { x: 420, y: 460, w: 200, h: 20, style: 'bamboo' },
        { x: 1080, y: 445, w: 200, h: 20, style: 'bamboo' },
        { x: 1620, y: 455, w: 190, h: 20, style: 'bamboo' },
        { x: 2060, y: 445, w: 210, h: 20, style: 'bamboo' }
      ],
      blocks: [
        { x: 260, y: 420, kind: 'question', item: 'shield' },
        { x: 1140, y: 335, kind: 'question', item: 'speed' },
        { x: 1460, y: 415, kind: 'question', item: 'shield' },
        { x: 2140, y: 335, kind: 'question', item: 'star_power' }
      ],
      springs: [
        { x: 800, y: FLOOR_Y - 22, w: 54, h: 22 },
        { x: 1780, y: FLOOR_Y - 22, w: 54, h: 22 }
      ],
      lifts: [
        { x: 1280, y: 475, top: 375, bottom: 510, w: 96, h: 16, speed: 58 }
      ],
      spikes: [
        { x: 1540, y: FLOOR_Y - 18, w: 42, h: 18 }
      ],
      enemies: [
        { type: 'nien_thu', x: 600, y: FLOOR_Y - 38, minX: 460, maxX: 740, speed: 48 },
        { type: 'lan_nghich', x: 2180, y: FLOOR_Y - 40, minX: 2040, maxX: 2380, speed: 54 }
      ],
      stars: [
        { x: 520, y: 415 },
        { x: 1180, y: 400 },
        { x: 2165, y: 400 }
      ]
    },

    // MÀN 4: Đỉnh Dê Vàng — 3 con quái vừa phải + 2 hố có bệ hỗ trợ + 2 thang nâng
    {
      name: 'Đỉnh Dê Vàng',
      difficulty: 'Trung bình',
      width: 2960,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1500, y: FLOOR_Y },
      flagpole: { x: 2780, y: FLOOR_Y, h: 250 },
      pits: [[820, 118], [1760, 122]],
      platforms: [
        { x: 380, y: 460, w: 190, h: 20, style: 'gold' },
        { x: 1020, y: 440, w: 200, h: 20, style: 'gold' },
        { x: 1320, y: 390, w: 180, h: 20, style: 'gold' },
        { x: 1960, y: 445, w: 200, h: 20, style: 'gold' },
        { x: 2340, y: 410, w: 210, h: 20, style: 'gold' }
      ],
      blocks: [
        { x: 240, y: 420, kind: 'question', item: 'shield' },
        { x: 1080, y: 330, kind: 'question', item: 'speed' },
        { x: 1560, y: 415, kind: 'question', item: 'shield' },
        { x: 2020, y: 335, kind: 'question', item: 'star_power' }
      ],
      springs: [
        { x: 740, y: FLOOR_Y - 22, w: 54, h: 22 },
        { x: 1680, y: FLOOR_Y - 22, w: 54, h: 22 }
      ],
      lifts: [
        { x: 1200, y: 470, top: 360, bottom: 505, w: 96, h: 16, speed: 62 },
        { x: 2210, y: 470, top: 365, bottom: 505, w: 96, h: 16, speed: 65 }
      ],
      spikes: [
        { x: 1120, y: FLOOR_Y - 18, w: 44, h: 18 },
        { x: 2280, y: FLOOR_Y - 18, w: 44, h: 18 }
      ],
      enemies: [
        { type: 'nien_thu', x: 540, y: FLOOR_Y - 38, minX: 400, maxX: 690, speed: 54 },
        { type: 'lan_nghich', x: 1360, y: FLOOR_Y - 40, minX: 1260, maxX: 1470, speed: 60 },
        { type: 'tieu_yeu', x: 2440, y: FLOOR_Y - 42, minX: 2360, maxX: 2660, speed: 64 }
      ],
      stars: [
        { x: 475, y: 415 },
        { x: 1410, y: 345 },
        { x: 2445, y: 365 }
      ]
    },

    // MÀN 5: Đại Náo Cổng Trời Năm Dê — Thử thách cuối vừa tay với Webcam AI (4 quái, 3 hố vừa, nhiều vật phẩm)
    {
      name: 'Đại Náo Cổng Trời Năm Dê',
      difficulty: 'Trung bình – Khó',
      width: 3160,
      spawn: { x: 80, y: FLOOR_Y - 48 },
      checkpoint: { x: 1600, y: FLOOR_Y },
      flagpole: { x: 2980, y: FLOOR_Y, h: 265 },
      pits: [[760, 125], [1420, 125], [2220, 128]],
      platforms: [
        { x: 360, y: 460, w: 190, h: 20, style: 'palace' },
        { x: 960, y: 435, w: 200, h: 20, style: 'palace' },
        { x: 1200, y: 380, w: 180, h: 20, style: 'palace' },
        { x: 1780, y: 445, w: 200, h: 20, style: 'palace' },
        { x: 2020, y: 385, w: 180, h: 20, style: 'palace' },
        { x: 2460, y: 430, w: 220, h: 20, style: 'palace' }
      ],
      blocks: [
        { x: 240, y: 420, kind: 'question', item: 'shield' },
        { x: 1020, y: 325, kind: 'question', item: 'speed' },
        { x: 1660, y: 415, kind: 'question', item: 'shield' },
        { x: 1840, y: 335, kind: 'question', item: 'star_power' },
        { x: 2540, y: 320, kind: 'question', item: 'shield' }
      ],
      springs: [
        { x: 680, y: FLOOR_Y - 22, w: 54, h: 22 },
        { x: 1340, y: FLOOR_Y - 22, w: 54, h: 22 },
        { x: 2140, y: FLOOR_Y - 22, w: 54, h: 22 }
      ],
      lifts: [
        { x: 1120, y: 470, top: 355, bottom: 505, w: 96, h: 16, speed: 66 },
        { x: 2360, y: 470, top: 355, bottom: 505, w: 96, h: 16, speed: 68 }
      ],
      spikes: [
        { x: 1040, y: FLOOR_Y - 18, w: 46, h: 18 },
        { x: 2420, y: FLOOR_Y - 18, w: 46, h: 18 }
      ],
      enemies: [
        { type: 'nien_thu', x: 500, y: FLOOR_Y - 38, minX: 380, maxX: 640, speed: 58 },
        { type: 'lan_nghich', x: 1160, y: FLOOR_Y - 40, minX: 1100, maxX: 1310, speed: 64 },
        { type: 'tieu_yeu', x: 1860, y: FLOOR_Y - 42, minX: 1740, maxX: 2080, speed: 68 },
        { type: 'tieu_yeu', x: 2620, y: FLOOR_Y - 42, minX: 2520, maxX: 2860, speed: 72 }
      ],
      stars: [
        { x: 1290, y: 335 },
        { x: 2110, y: 340 },
        { x: 2570, y: 385 }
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
