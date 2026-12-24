// Shared 5-stage single-player journey data for Quẩy Tết Tuổi Thơ 2027 & Mario Đại Náo Năm Dê.
(function (root) {
  'use strict';

  // One-time browser reset epoch: resets all old test progress back to Stage 1 (0/15 ★, sequential 1->2->3->4->5)
  const RESET_EPOCH = '2027-r1';
  try {
    if (
      typeof window !== 'undefined' &&
      window.location &&
      /^https?:/.test(window.location.protocol) &&
      typeof localStorage !== 'undefined' &&
      localStorage.getItem('tet-mario-reset-epoch') !== RESET_EPOCH
    ) {
      for (const k of [
        'tet-puzzle-save-v1',
        'tet-mario-personal-history-v1',
        'tet-mario-intro-seen-v1',
        'tet-tournament-active-run-v1',
        'tet-tournament-queue-v1'
      ]) {
        localStorage.removeItem(k);
      }
      if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem('tet-mario-session-v1');
      localStorage.setItem('tet-mario-reset-epoch', RESET_EPOCH);
    }
  } catch {}

  const worlds = [
    {
      id: 0,
      name: 'Làng Tết Khởi Đầu',
      tag: 'Ván 1 · Khởi hành',
      seal: 'Ấn Khởi Xuân',
      sealDesc: 'Hoàn thành Ván 1 — Làng Tết Khởi Đầu',
      landmark: 'Cổng làng & chợ xuân',
      accent: '#dc2626',
      story: 'Khởi hành từ cổng làng ngày cuối năm, làm quen nhịp chạy nhảy, húc hộp Lì Xì (?) nhận Bánh Chưng Tăng Lực và kéo Cột Cờ Khai Xuân.'
    },
    {
      id: 1,
      name: 'Hang Động Ngọc Xuân',
      tag: 'Ván 2 · Khám phá',
      seal: 'Ấn Ngọc Đăng',
      sealDesc: 'Hoàn thành Ván 2 — Hang Động Ngọc Xuân',
      landmark: 'Hang đèn lồng cổ',
      accent: '#ea580c',
      story: 'Băng qua hang đèn lồng rực sáng, tận dụng thang nâng di động và bệ Trống Hội bật nhảy để gom trọn 3 sao xuân.'
    },
    {
      id: 2,
      name: 'Rừng Mai Bí Ẩn',
      tag: 'Ván 3 · Khéo léo',
      seal: 'Ấn Mai Vàng',
      sealDesc: 'Hoàn thành Ván 3 — Rừng Mai Bí Ẩn',
      landmark: 'Rừng hoa mai vàng',
      accent: '#d97706',
      story: 'Vượt qua lối đi nhiều tầng giữa rừng mai, căn nhịp nhảy chéo qua hố sâu và đạp hạ các tiểu yêu tuần tra trên đường.'
    },
    {
      id: 3,
      name: 'Núi Dê Đại Náo',
      tag: 'Ván 4 · Thử thách',
      seal: 'Ấn Kim Dê',
      sealDesc: 'Hoàn thành Ván 4 — Núi Dê Đại Náo',
      landmark: 'Đỉnh núi Dê Vàng',
      accent: '#0f766e',
      story: 'Leo lên đỉnh núi Đinh Mùi với chuỗi bệ đá di động, né gai pháo và tận dụng Pháo Hoa Tăng Tốc để bứt phá về đích.'
    },
    {
      id: 4,
      name: 'Cung Điện Xuân Vàng',
      tag: 'Ván 5 · Hội tụ',
      seal: 'Ấn Đại Cát',
      sealDesc: 'Hoàn thành Ván 5 — Cung Điện Xuân Vàng',
      landmark: 'Cung điện xuân vàng',
      accent: '#b91c1c',
      story: 'Chặng cuối hành trình 2027! Vượt toàn bộ thử thách tổng hợp để kéo lá cờ cuối cùng mở Cổng Trời Năm Dê và ghép trọn lời chúc.'
    }
  ];

  // 5 festive blessing tokens unlocked across the 5 levels
  const greeting = 'XUÂN ĐINH MÙI 2027 AN KHANG';
  const greetingChars = ['XUÂN', 'ĐINH', 'MÙI', '2027', 'AN KHANG'];

  // Accessory unlock milestones at 5, 10, and 15 stars (3 stars × 5 levels = 15 stars)
  const milestones = [
    { stars: 5, id: 'tier1', name: 'Mốc 5 Sao · Xuân Vầy', reward: 'Mở khóa bộ phụ kiện Nón Lá & Khăn Lụa Tết trong Xưởng nhân vật' },
    { stars: 10, id: 'tier2', name: 'Mốc 10 Sao · Ngọc Đăng', reward: 'Mở khóa Vương Miện Dê Vàng & Đèn Lồng Cầm Tay trong Xưởng nhân vật' },
    { stars: 15, id: 'tier3', name: 'Mốc 15 Sao · Đại Cát 2027', reward: 'Mở khóa danh hiệu & Hào Quang Xuân Vàng Đinh Mùi 2027' }
  ];

  const MAX_LEVELS = 5;
  const MAX_STARS = 15;

  const starRating = n => Math.max(0, Math.min(3, Math.floor(Number(n) || 0)));

  function roomStars(info) {
    if (!info || !info.done) return 0;
    const raw = info.stars != null ? info.stars : info.gems;
    return starRating(raw);
  }

  function totalStars(rooms) {
    let sum = 0;
    if (!rooms || typeof rooms !== 'object') return 0;
    for (let i = 0; i < MAX_LEVELS; i++) sum += roomStars(rooms[i]);
    return Math.min(MAX_STARS, sum);
  }

  function worldDone(rooms, worldIndex) {
    return Boolean(rooms && rooms[worldIndex] && rooms[worldIndex].done);
  }

  function worldStars(rooms, worldIndex) {
    return rooms ? roomStars(rooms[worldIndex]) : 0;
  }

  function earnedSeals(rooms) {
    return worlds.map((w, idx) => ({
      worldIndex: idx,
      name: w.seal,
      worldName: w.name,
      desc: w.sealDesc,
      unlocked: worldDone(rooms, idx)
    }));
  }

  function unlockedMilestones(rooms) {
    const stars = totalStars(rooms);
    return milestones.map(m => ({ ...m, unlocked: stars >= m.stars }));
  }

  function reward(index) {
    return greetingChars[index] || '★';
  }

  function collectedGreeting(rooms) {
    return greetingChars.map((word, i) => (rooms && rooms[i] && rooms[i].done) ? word : '···').join(' · ');
  }

  function collectedCount(rooms) {
    let n = 0;
    for (let i = 0; i < greetingChars.length; i++) {
      if (rooms && rooms[i] && rooms[i].done) n++;
    }
    return n;
  }

  const collected = collectedGreeting;

  root.TetJourney = {
    worlds,
    greeting,
    message: greeting,
    greetingChars,
    letters: greetingChars,
    milestones,
    MAX_STARS,
    MAX_LEVELS,
    starRating,
    roomStars,
    totalStars,
    worldDone,
    worldStars,
    earnedSeals,
    unlockedMilestones,
    reward,
    collected,
    collectedGreeting,
    collectedCount
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TetJourney;
})(globalThis);
