// Tile coordinates, 32 px per tile. Platform tuples are [x, top, width].
// 5 curated single-player levels (1 per world), 100% completable as either Fire or Water.
(function (root) {
  'use strict';

  const worlds = [
    'Làng Tết Khởi Đầu',
    'Hang Động Ngọc Xuân',
    'Rừng Mai Bí Ẩn',
    'Núi Dê Đại Náo',
    'Cung Điện Xuân Vàng'
  ];

  // Each row: [name, platforms, hazards, switches, lift]
  // All switches adapt to the single active player's element so 1 player can clear every stage.
  const rooms = [
    ['Khai Xuân Nhập Môn', [[5, 16, 4], [12, 16, 5], [20, 15, 5]], [[10, 2, 'w'], [18, 2, 'f']], [[14, 16, 'lever'], [23, 15, 'plate']], [27, 15, 17]],
    ['Hang Đèn Lồng', [[5, 16, 5], [13, 14, 5], [22, 16, 4], [28, 14, 4]], [[10, 2, 'm'], [18, 3, 'f']], [[15, 14, 'plate'], [30, 14, 'lever']], [20, 14, 17]],
    ['Rừng Mai Đầu Xuân', [[4, 16, 4], [10, 14, 4], [17, 16, 4], [24, 14, 4], [30, 16, 3]], [[8, 2, 'f'], [14, 3, 'w'], [21, 3, 'm']], [[12, 14, 'lever'], [26, 14, 'lever']], [22, 13, 17]],
    ['Đỉnh Dê Vàng', [[4, 16, 4], [9, 14, 3], [14, 16, 3], [19, 13, 5], [26, 15, 5]], [[8, 2, 'w'], [12, 2, 'f'], [24, 2, 'm']], [[21, 13, 'lever'], [28, 15, 'plate']], [17, 12, 17]],
    ['Đại Náo Cổng Trời Năm Dê', [[4, 16, 4], [9, 14, 4], [15, 16, 3], [19, 13, 5], [26, 15, 5], [31, 13, 2]], [[8, 2, 'w'], [13, 3, 'f'], [24, 2, 'm'], [31, 2, 'f']], [[11, 14, 'lever'], [22, 13, 'plate']], [25, 12, 17]]
  ];

  function build(row, index, activeElement) {
    const [name, ledges, hazards, switches, lift] = row;
    const el = activeElement === 'water' ? 'water' : 'fire';
    return {
      name,
      world: index,
      width: 1280,
      height: 640,
      floor: 576,
      platforms: ledges.map(([x, y, w]) => ({ x: x * 32, y: y * 32, w: w * 32, h: 12 })),
      hazards: hazards.map(([x, w, kind]) => ({ x: x * 32, y: 564, w: w * 32, h: 12, kind })),
      switches: switches.map(([x, y, kind]) => ({ x: x * 32 + 16, y: y * 32, kind, element: el, on: false })),
      lift: { x: lift[0] * 32, top: lift[1] * 32, bottom: lift[2] * 32, y: lift[2] * 32, w: 64, h: 12, dx: 0, dy: 0 },
      gems: [0, Math.floor((ledges.length - 1) / 2), ledges.length - 1].map(i => {
        const [x, y, w] = ledges[i];
        return { x: (x + w / 2) * 32, y: y * 32 - 22, kind: 'star', taken: false };
      }),
      gate: { x: 1088, y: 0, w: 16, h: 576 },
      exits: { fire: 1185, water: 1185 }
    };
  }

  root.TetLevels = { worlds, rooms, build };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TetLevels;
})(globalThis);
