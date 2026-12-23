// Shared journey progression data for Quẩy Tết Tuổi Thơ 2027 & Lửa Nước Đại Náo Năm Dê.
(function (root) {
  'use strict';

  const worlds = [
    {
      id: 0,
      name: 'Làng Tết Khởi Đầu',
      tag: 'Khởi hành',
      seal: 'Ấn Khởi Xuân',
      sealDesc: 'Hoàn thành 4 màn Làng Tết Khởi Đầu',
      landmark: 'Cổng làng & chợ xuân',
      accent: '#dc2626',
      story: 'Lời chúc Tết trên cổng làng đã tan thành những mảnh chữ. Lửa và Nước lên đường qua phiên chợ cuối năm để gom lại mùa xuân.'
    },
    {
      id: 1,
      name: 'Hang Động Ngọc Xuân',
      tag: 'Khám phá',
      seal: 'Ấn Ngọc Đăng',
      sealDesc: 'Hoàn thành 4 màn Hang Động Ngọc Xuân',
      landmark: 'Hang đèn lồng cổ',
      accent: '#ea580c',
      story: 'Trong hang đèn lồng rực sáng, những viên sao xuân nằm trên bệ cao. Hai bạn cần phối hợp nhịp nhàng để mở lối.'
    },
    {
      id: 2,
      name: 'Rừng Mai Bí Ẩn',
      tag: 'Phối hợp',
      seal: 'Ấn Mai Vàng',
      sealDesc: 'Hoàn thành 4 màn Rừng Mai Bí Ẩn',
      landmark: 'Rừng hoa mai vàng',
      accent: '#d97706',
      story: 'Rừng mai đan xen nhiều công tắc theo hệ. Mỗi bạn giữ một nhịp bước để không chạm hồ khắc hệ.'
    },
    {
      id: 3,
      name: 'Núi Dê Đại Náo',
      tag: 'Thử thách',
      seal: 'Ấn Kim Dê',
      sealDesc: 'Hoàn thành 4 màn Núi Dê Đại Náo',
      landmark: 'Đỉnh núi Dê Vàng',
      accent: '#0f766e',
      story: 'Đường lên đỉnh núi Đinh Mùi thử sức cả hai với thang nâng và hố bùn. Căn nhịp nhảy chuẩn xác để gom trọn 3 sao.'
    },
    {
      id: 4,
      name: 'Cung Điện Xuân Vàng',
      tag: 'Hội tụ',
      seal: 'Ấn Đại Cát',
      sealDesc: 'Hoàn thành 4 màn Cung Điện Xuân Vàng',
      landmark: 'Cung điện xuân vàng',
      accent: '#b91c1c',
      story: 'Chặng cuối của hành trình 2027. Mở cổng trời năm Dê, ghép trọn lời chúc và thắp sáng đêm hội đoàn viên.'
    }
  ];

  // Exact 16 non-space characters: HAPPY NEW YEAR 2027
  const greeting = 'HAPPY NEW YEAR 2027';
  const greetingChars = Array.from(greeting).filter(c => c !== ' '); // 16 chars
  const finaleBlessings = ['AN', 'KHANG', 'THỊNH', 'VƯỢNG']; // Levels 17-20 bonus blessings

  // Accessory unlock milestones at 20, 40, and 60 stars
  const milestones = [
    { stars: 20, id: 'tier1', name: 'Mốc 20 Sao · Xuân Vầy', reward: 'Mở khóa bộ phụ kiện Nón Lá & Khăn Lụa Tết trong Xưởng nhân vật' },
    { stars: 40, id: 'tier2', name: 'Mốc 40 Sao · Ngọc Đăng', reward: 'Mở khóa Vương Miện Dê Vàng & Đèn Lồng Cầm Tay trong Xưởng nhân vật' },
    { stars: 60, id: 'tier3', name: 'Mốc 60 Sao · Đại Cát 2027', reward: 'Mở khóa danh hiệu & Hào Quang Xuân Vàng Đinh Mùi 2027' }
  ];

  const MAX_STARS = 60;
  const MAX_LEVELS = 20;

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
    if (!rooms || typeof rooms !== 'object') return false;
    for (let i = worldIndex * 4; i < worldIndex * 4 + 4; i++) {
      if (!rooms[i] || !rooms[i].done) return false;
    }
    return true;
  }

  function worldStars(rooms, worldIndex) {
    if (!rooms || typeof rooms !== 'object') return 0;
    let sum = 0;
    for (let i = worldIndex * 4; i < worldIndex * 4 + 4; i++) sum += roomStars(rooms[i]);
    return sum;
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
    if (index >= 0 && index < greetingChars.length) return greetingChars[index];
    return finaleBlessings[index - greetingChars.length] || '★';
  }

  function collectedGreeting(rooms) {
    const chars = greetingChars.map((ch, i) => (rooms && rooms[i] && rooms[i].done) ? ch : '·');
    return `${chars.slice(0, 5).join('')} ${chars.slice(5, 8).join('')} ${chars.slice(8, 12).join('')} ${chars.slice(12, 16).join('')}`;
  }

  function collectedCount(rooms) {
    let n = 0;
    for (let i = 0; i < greetingChars.length; i++) {
      if (rooms && rooms[i] && rooms[i].done) n++;
    }
    return n;
  }

  // Backward-compatible alias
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
