// Mario Đại Náo Năm Dê — 2D Side-Scrolling Tết Platformer Engine
// Integrates Character Studio sprites, Google Teachable Machine 6-class AI, 5 worlds, 15 stars, 5 Seals, 8 Achievements.
(() => {
  'use strict';

  const SAVE_KEY = 'tet-puzzle-save-v1';
  const ACTIVE_ELEMENT_KEY = 'tet-puzzle-active-element';
  const SESSION_KEY = 'tet-mario-session-v1';
  const STEP = 1 / 60;
  const VIEW_W = 1280;
  const VIEW_H = 640;
  const PW = 30;
  const PH = 48;

  const GRAVITY = 1380;
  const BASE_SPEED = 265;
  const BOOST_SPEED = 380;
  const JUMP_VEL = -660;
  const SPRING_VEL = -840;
  const STOMP_VEL = -440;

  const DEFAULT_KEYS = {
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    down: 'KeyS'
  };

  const ACHIEVEMENTS = [
    { id: 'first_clear', icon: '🏮', title: 'Khai Xuân Mở Cổng', desc: 'Hoàn thành Màn 1 — Khai Xuân Nhập Môn.', check: s => s.completedCount >= 1 },
    { id: 'world2', icon: '💎', title: 'Thám Hiểm Hang Đèn', desc: 'Hoàn thành Màn 2 — Hang Đèn Lồng.', check: s => s.worldDone(1) },
    { id: 'world3', icon: '🌼', title: 'Vượt Rừng Mai', desc: 'Hoàn thành Màn 3 — Rừng Mai Đầu Xuân.', check: s => s.worldDone(2) },
    { id: 'world4', icon: '🐐', title: 'Chinh Phục Núi Dê', desc: 'Hoàn thành Màn 4 — Đỉnh Dê Vàng.', check: s => s.worldDone(3) },
    { id: 'world5', icon: '👑', title: 'Vua Xuân Vàng 2027', desc: 'Hoàn thành trọn bộ 5 màn chơi.', check: s => s.completedCount >= 5 },
    { id: 'gem_hunter', icon: '⭐', title: 'Người Gom Sao', desc: 'Thu thập tổng cộng ít nhất 10 sao.', check: s => s.totalStars >= 10 },
    { id: 'perfect_stars', icon: '🏆', title: 'Đại Cát 15 Sao', desc: 'Đạt trọn vẹn 15/15 sao qua 5 màn.', check: s => s.totalStars >= 15 },
    { id: 'speedrun', icon: '🧨', title: 'Nhanh Như Pháo Nổ', desc: 'Hoàn thành một màn dưới 25 giây.', check: s => s.bestAnyTime > 0 && s.bestAnyTime < 25 }
  ];

  const $ = id => document.getElementById(id);
  const canvas = $('puzzleCanvas');
  const ctx = canvas ? (canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d')) : null;

  const Audio = () => (typeof window !== 'undefined' && window.TetAudio) || {
    init() { return false; },
    setEnabled() {},
    setVolume() {},
    play() { return false; },
    update() {}
  };

  function loadSave() {
    const base = {
      version: 2,
      unlocked: 0,
      rooms: {},
      bestScore: 0,
      soundEnabled: true,
      volume: 0.55,
      inputPriority: 'auto', // 'auto' | 'keyboard' | 'webcam'
      inertiaJump: true,
      keys: { ...DEFAULT_KEYS }
    };
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      const maxUnlocked = typeof MarioLevels !== 'undefined' ? MarioLevels.definitions.length - 1 : 4;
      const rawUnlocked = Number(parsed.unlocked);
      const safeUnlocked = Number.isFinite(rawUnlocked) ? Math.max(0, Math.min(maxUnlocked, Math.floor(rawUnlocked))) : 0;
      const rawVol = Number(parsed.volume);
      const safeVol = Number.isFinite(rawVol) ? Math.max(0, Math.min(1, rawVol)) : base.volume;
      const safeScore = Number.isFinite(Number(parsed.bestScore)) ? Math.max(0, Math.floor(Number(parsed.bestScore))) : 0;
      const safePriority = ['auto', 'keyboard', 'webcam'].includes(parsed.inputPriority) ? parsed.inputPriority : 'auto';
      return {
        ...base,
        unlocked: safeUnlocked,
        bestScore: safeScore,
        soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : base.soundEnabled,
        volume: safeVol,
        inputPriority: safePriority,
        inertiaJump: typeof parsed.inertiaJump === 'boolean' ? parsed.inertiaJump : true,
        rooms: parsed.rooms && typeof parsed.rooms === 'object' && !Array.isArray(parsed.rooms) ? parsed.rooms : {},
        keys: Object.fromEntries(Object.entries(DEFAULT_KEYS).map(([k, v]) => [k, typeof parsed.keys?.[k] === 'string' && parsed.keys[k] ? parsed.keys[k] : v]))
      };
    } catch {
      return base;
    }
  }

  let save = loadSave();

  function persistSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
  }

  // Load the single custom character created in studio.html (prefers last saved active element)
  function loadCharacterSprites() {
    const SAFE_IMG = /^data:image\/(png|jpeg|webp);base64,/i;
    let preferred = 'fire';
    try {
      const saved = localStorage.getItem(ACTIVE_ELEMENT_KEY);
      if (saved === 'water' || saved === 'fire') preferred = saved;
    } catch {}
    const order = preferred === 'water' ? ['water', 'fire'] : ['fire', 'water'];
    for (const slot of order) {
      try {
        const raw = localStorage.getItem('tet-puzzle-' + slot);
        const data = raw ? JSON.parse(raw) : null;
        if (data?.frames && typeof Image === 'function') {
          const frames = {};
          let hasAny = false;
          for (const [name, src] of Object.entries(data.frames)) {
            if (typeof src !== 'string' || !SAFE_IMG.test(src)) continue;
            const img = new Image();
            img.onload = () => {
              // Pre-downscale high-res Studio PNGs once into a 48x60 offscreen canvas for fast 60 FPS drawImage
              if (typeof document !== 'undefined' && img.naturalWidth > 96) {
                try {
                  const off = document.createElement('canvas');
                  off.width = 48;
                  off.height = PH + 12;
                  const octx = off.getContext('2d');
                  if (octx) {
                    octx.drawImage(img, 0, 0, off.width, off.height);
                    frames[name] = off;
                  }
                } catch {}
              }
            };
            img.src = src;
            frames[name] = img;
            hasAny = true;
          }
          if (hasAny) return frames;
        }
      } catch {}
    }
    return null;
  }

  let charSprites = loadCharacterSprites();

  // Live level & engine state
  let levelIndex = 0;
  let level = null;
  let player = null;
  let cameraX = 0;
  let prevCameraX = 0;
  let mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'won' | 'lost' | 'allclear'
  let time = 0;
  let score = 0;
  let starsTaken = 0;
  let acc = 0;
  let lastTs = 0;
  let elapsed = 0;
  let keyRebind = null;
  let rafId = null;

  // Input state
  const pressed = new Set();
  const touchHeld = { left: false, right: false, jump: false, down: false };
  let jumpBuffer = 0;
  let poseCommand = '';
  let lastPoseDir = 0;
  let lastPoseDirTime = -10;
  let poseJumpLatched = false;
  let poseRestartCooldown = 0;
  let webcamActive = false;

  // Visual effects
  const particles = [];
  const popups = [];

  function spawnParticles(x, y, color, count, speed = 150) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.8) * speed;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 60,
        r: 2.5 + Math.random() * 3.5,
        color,
        life: 0.4 + Math.random() * 0.5,
        maxLife: 0.9
      });
    }
  }

  function addPopup(x, y, text, color = '#fde047') {
    popups.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
  }

  function makePlayer(x, y) {
    return {
      x, y, prevX: x, prevY: y, w: PW, h: PH,
      vx: 0, vy: 0,
      grounded: false,
      coyote: 0,
      crouching: false,
      face: 1,
      shield: false,
      speedTimer: 0,
      starTimer: 0,
      invuln: 0
    };
  }

  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  let countdownRemaining = 0;
  let countdownLastInt = 0;

  function updateCountdownUI(label, isGo = false) {
    const ov = $('countdownOverlay');
    const num = $('countdownNumber');
    const tag = $('countdownStageTag');
    if (!ov || !num) return;
    if (!label) {
      ov.classList.remove('is-active');
      return;
    }
    if (tag && level) tag.textContent = `Màn ${levelIndex + 1}/5 · ${level.name}`;
    ov.classList.add('is-active');
    num.className = 'countdown-number' + (isGo ? ' is-go' : '');
    num.textContent = label;
    // Re-trigger pulse animation safely
    if (num.style) {
      num.style.animation = 'none';
      void num.offsetWidth;
      num.style.animation = '';
    }
  }

  function startCountdownLevel(index) {
    loadLevel(index, false);
    hideOverlay();
    mode = 'countdown';
    countdownRemaining = 5.0;
    countdownLastInt = 5;
    pressed.clear();
    for (const k of Object.keys(touchHeld)) touchHeld[k] = false;
    poseCommand = '';
    poseJumpLatched = false;
    jumpBuffer = 0;
    Audio().init();
    Audio().setEnabled(save.soundEnabled);
    Audio().setVolume(save.volume);
    Audio().update(false);
    Audio().play('brick');
    updateCountdownUI('5', false);
    syncHud();
  }

  function loadLevel(index, startPlaying = true) {
    const safeIdx = Math.max(0, Math.min(MarioLevels.definitions.length - 1, index));
    levelIndex = safeIdx;
    level = MarioLevels.build(levelIndex);
    player = makePlayer(level.spawn.x, level.spawn.y);
    cameraX = 0;
    prevCameraX = 0;
    time = 0;
    score = 0;
    starsTaken = 0;
    acc = 0;
    jumpBuffer = 0;
    pressed.clear();
    poseCommand = '';
    poseJumpLatched = false;
    particles.length = 0;
    popups.length = 0;
    charSprites = loadCharacterSprites();

    if (startPlaying) {
      updateCountdownUI('');
      mode = 'playing';
      hideOverlay();
      Audio().init();
      Audio().setEnabled(save.soundEnabled);
      Audio().setVolume(save.volume);
      Audio().update(true);
      Audio().play('level');
    } else {
      updateCountdownUI('');
    }
    syncHud();
  }

  function pauseGame() {
    if (mode !== 'playing' && mode !== 'countdown') return;
    updateCountdownUI('');
    mode = 'paused';
    pressed.clear();
    for (const k of Object.keys(touchHeld)) touchHeld[k] = false;
    Audio().update(false);
    showOverlay('Sảnh chờ · Tạm dừng', `Đang ở Màn ${levelIndex + 1}: ${level.name}. Bạn có thể vào Xưởng đổi ngoại hình rồi quay lại tiếp tục ngay vị trí cũ.`, true, 'Tiếp tục');
    syncHud();
  }

  function resumeGame() {
    if (mode !== 'paused') return;
    mode = 'playing';
    hideOverlay();
    Audio().init();
    Audio().update(true);
    syncHud();
  }

  function openLobby() {
    if (mode === 'playing' || mode === 'countdown') { pauseGame(); return; }
    updateCountdownUI('');
    mode = 'menu';
    Audio().update(false);
    const nextNum = Math.min(save.unlocked, MarioLevels.definitions.length - 1) + 1;
    showOverlay(
      'Mario Đại Náo Năm Dê',
      'Chạy, nhảy, húc hộp Lì Xì, đạp tiểu yêu, gom 15 sao và kéo Cột Cờ Khai Xuân qua 5 màn Tết Việt Nam!',
      true,
      save.unlocked > 0 ? `Tiếp tục Màn ${nextNum}` : 'Chơi ngay · Màn 1'
    );
    syncHud();
  }

  function openStudio() {
    if (mode === 'playing') pauseGame();
    if (mode !== 'paused' && mode !== 'menu') mode = 'menu';
    try {
      if (mode === 'paused' && level && player) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({
          levelIndex, level, player, cameraX, time, score, starsTaken
        }));
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
      location.href = 'studio.html?return=game&mode=edit';
    } catch {
      if ($('menuText')) $('menuText').textContent = 'Không thể lưu phiên chơi tạm thời trong trình duyệt này.';
    }
  }

  function restoreSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return false;
      const s = JSON.parse(raw);
      if (!s || !MarioLevels.definitions[s.levelIndex] || !s.level || !s.player || !Array.isArray(s.level.ground)) return false;
      sessionStorage.removeItem(SESSION_KEY);
      ({ levelIndex, level, player, cameraX, time, score, starsTaken } = s);
      charSprites = loadCharacterSprites();
      mode = 'paused';
      showOverlay('Đã cập nhật nhân vật!', `Ngoại hình mới từ Xưởng đã được đồng bộ. Tiếp tục Màn ${levelIndex + 1} ngay vị trí cũ!`, true, 'Tiếp tục chơi');
      syncHud();
      return true;
    } catch {
      return false;
    }
  }

  function formatClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function getStats() {
    const totalStars = typeof TetJourney !== 'undefined' ? TetJourney.totalStars(save.rooms) : 0;
    let completedCount = 0;
    let bestAnyTime = 0;
    for (let i = 0; i < MarioLevels.definitions.length; i++) {
      const r = save.rooms[i];
      if (r && r.done) {
        completedCount++;
        if (r.time > 0 && (bestAnyTime === 0 || r.time < bestAnyTime)) bestAnyTime = r.time;
      }
    }
    const worldDone = w => Boolean(save.rooms[w] && save.rooms[w].done);
    return { completedCount, totalStars, totalGems: totalStars, bestAnyTime, worldDone, raw: save };
  }

  function renderLobbySummary() {
    const el = $('lobbySummary');
    if (!el || typeof TetJourney === 'undefined') return;
    const totalS = TetJourney.totalStars(save.rooms);
    const seals = TetJourney.earnedSeals(save.rooms).filter(s => s.unlocked).length;
    el.innerHTML = `<span class="summary-pill">★ ${totalS}/${TetJourney.MAX_STARS} Sao</span><span class="summary-pill">🏵 ${seals}/5 Ấn Khai Xuân</span><span class="summary-pill">🏅 Kỷ lục: ${save.bestScore} điểm</span>`;
  }

  function showOverlay(title, text, showContinue = false, continueLabel = 'Tiếp tục') {
    const ov = $('gameOverlay');
    if (ov) ov.classList.remove('hidden');
    if ($('menuTitle')) $('menuTitle').textContent = title;
    if ($('menuText')) $('menuText').textContent = text;
    renderLobbySummary();
    const rewardPanel = $('rewardPanel');
    if (rewardPanel) {
      const won = mode === 'won' || mode === 'allclear';
      rewardPanel.classList.toggle('hidden', !won);
      if (won) {
        $('rewardStars').textContent = '★'.repeat(starsTaken) + '☆'.repeat(3 - starsTaken);
        $('rewardLetter').textContent = TetJourney.reward(levelIndex);
        $('rewardMessage').textContent = mode === 'allclear'
          ? 'XUÂN ĐINH MÙI 2027 – AN KHANG – ĐẠI CÁT!'
          : 'Lời chúc · ' + TetJourney.collectedGreeting(save.rooms);
        const extra = $('rewardExtra');
        if (extra) {
          const totalS = TetJourney.totalStars(save.rooms);
          const seal = TetJourney.worlds[levelIndex]?.seal || '';
          extra.textContent = `Điểm: ${score} · Tổng sao: ${totalS}/${TetJourney.MAX_STARS} ★` + (seal ? ` · Mở ${seal}!` : '');
        }
      }
    }
    const actions = $('lobbyActions');
    if (actions) actions.classList.toggle('hidden', mode !== 'paused' && mode !== 'menu');
    const cb = $('continueButton');
    if (cb) {
      cb.textContent = continueLabel;
      cb.classList.toggle('hidden', !showContinue);
    }
  }

  function hideOverlay() {
    const ov = $('gameOverlay');
    if (ov) ov.classList.add('hidden');
  }

  // HUD dirty cache + Reusable collision buffers + Static sky gradient cache + Dev Perf Monitor
  const hudCache = {};
  const solidsBuf = [];
  const oneWaysBuf = [];
  let cachedSkyGrad = null;
  let cachedSkyId = '';
  let fxEcoMode = false;
  try {
    const fs = JSON.parse(localStorage.getItem('tet-mario-flow-settings-v1') || 'null');
    if (fs && fs.fxQuality === 'eco') fxEcoMode = true;
  } catch {}

  const perf = {
    enabled: false,
    fps: 0,
    avgFps: 0,
    frameMs: 0,
    maxFrameMs: 0,
    physicsMs: 0,
    renderMs: 0,
    aiMs: 0,
    aiHz: 0,
    drops: 0,
    samples: 0,
    fpsSum: 0,
    lastPaintAt: 0
  };

  function setTextCached(id, val) {
    if (hudCache[id] === val) return;
    const el = $(id);
    if (el) { el.textContent = val; hudCache[id] = val; }
  }

  function syncHud() {
    if (!level) return;
    setTextCached('roomLabel', `Màn ${levelIndex + 1}/5 · ${level.name}`);
    setTextCached('gemLabel', `★ ${starsTaken}/3`);
    if (typeof TetJourney !== 'undefined') setTextCached('totalStarLabel', `Tổng ${TetJourney.totalStars(save.rooms)}/15 ★`);
    setTextCached('clockLabel', formatClock(time));
    const tags = [`Điểm: ${score}`];
    if (player?.shield) tags.push('🛡 Bánh Chưng');
    if (player?.speedTimer > 0) tags.push(`🧨 ${Math.ceil(player.speedTimer)}s`);
    if (player?.starTimer > 0) tags.push(`✨ ${Math.ceil(player.starTimer)}s`);
    setTextCached('actorLabel', tags.join(' · '));
    setTextCached('soundButton', save.soundEnabled ? '♪ Bật' : '♪ Tắt');
    setTextCached('pauseButton', mode === 'paused' ? 'Tiếp tục' : 'Tạm dừng');
  }

  function readInput() {
    const k = save.keys;
    const kbLeft = pressed.has(k.left) || pressed.has('ArrowLeft') || touchHeld.left;
    const kbRight = pressed.has(k.right) || pressed.has('ArrowRight') || touchHeld.right;
    const kbDown = pressed.has(k.down) || pressed.has('ArrowDown') || touchHeld.down;
    const kbActive = kbLeft || kbRight || kbDown || jumpBuffer > 0;

    let useWebcam = save.inputPriority !== 'keyboard';
    if (save.inputPriority === 'auto' && kbActive) useWebcam = false;

    const inertiaWindow = webcamActive ? 0.55 : 0.4;
    const inertia = useWebcam && save.inertiaJump && poseCommand === 'w' && (elapsed - lastPoseDirTime) <= inertiaWindow ? lastPoseDir : 0;
    const aiLeft = useWebcam && (poseCommand === 'a' || poseCommand === 'wa' || inertia === -1);
    const aiRight = useWebcam && (poseCommand === 'd' || poseCommand === 'wd' || inertia === 1);
    const aiDown = useWebcam && poseCommand === 's';

    return {
      left: (save.inputPriority !== 'webcam' && kbLeft) || aiLeft,
      right: (save.inputPriority !== 'webcam' && kbRight) || aiRight,
      down: (save.inputPriority !== 'webcam' && kbDown) || aiDown,
      usingWebcam: useWebcam && (aiLeft || aiRight || aiDown || poseCommand === 'w')
    };
  }

  function triggerBlockHit(block) {
    if (block.broken) return;
    block.bump = 1;
    if (block.kind === 'brick') {
      Audio().play('brick');
      if (player.shield || player.starTimer > 0) {
        block.broken = true;
        score += 50;
        spawnParticles(block.x + block.w / 2, block.y + block.h / 2, '#d97706', 14, 190);
        addPopup(block.x + 20, block.y, '+50');
      } else {
        spawnParticles(block.x + block.w / 2, block.y, '#f59e0b', 6, 90);
      }
      return;
    }
    if (block.kind === 'question' && !block.used) {
      block.used = true;
      Audio().play('powerup');
      if (block.item === 'coin') {
        score += 100;
        spawnParticles(block.x + 22, block.y - 10, '#facc15', 12, 130);
        addPopup(block.x + 10, block.y - 12, '+100 Lì Xì', '#fde047');
      } else {
        level.items.push({
          kind: block.item, // 'shield' | 'speed' | 'star_power'
          x: block.x + 6,
          y: block.y - 34,
          w: 32,
          h: 32,
          vx: 85,
          vy: -220,
          collected: false
        });
        spawnParticles(block.x + 22, block.y - 8, '#fef08a', 10, 120);
      }
    }
  }

  function hurtPlayer(reason) {
    if (player.starTimer > 0 || player.invuln > 0) return;
    if (player.shield) {
      player.shield = false;
      player.invuln = 1.6;
      player.vy = -320;
      Audio().play('brick');
      spawnParticles(player.x + PW / 2, player.y + PH / 2, '#4ade80', 14, 150);
      addPopup(player.x, player.y - 12, 'Mất giáp Bánh Chưng!', '#86efac');
      return;
    }
    Audio().play('death');
    spawnParticles(player.x + PW / 2, player.y + PH / 2, '#ef4444', 20, 180);
    if (level.checkpoint.reached) {
      // Respawn cleanly at checkpoint without losing collected stars
      player.x = level.checkpoint.x;
      player.y = level.checkpoint.y - PH - 4;
      player.vx = 0;
      player.vy = 0;
      player.invuln = 1.8;
      addPopup(player.x, player.y - 16, 'Hồi sinh tại Cột Mốc!', '#fde047');
      return;
    }
    mode = 'lost';
    Audio().update(false);
    if (typeof window !== 'undefined' && window.MarioFlow && typeof window.MarioFlow.onGameOver === 'function') {
      window.MarioFlow.onGameOver({
        stageIndex: levelIndex,
        stageName: level.name,
        score,
        stars: TetJourney.starRating(starsTaken),
        timeSec: time,
        reason
      });
    } else {
      showOverlay('Ôi không! Thử lại nhé', reason, true, 'Chơi lại màn này');
    }
    syncHud();
  }

  function completeStage() {
    level.flagpole.pulled = true;
    Audio().update(false);
    Audio().play('flag');
    Audio().play('win');
    score += 300;
    if (score > save.bestScore) save.bestScore = score;

    const prev = save.rooms[levelIndex] || { done: false, stars: 0, gems: 0, time: 0 };
    const prevStars = TetJourney.roomStars(prev);
    save.rooms[levelIndex] = {
      done: true,
      stars: Math.max(prevStars, TetJourney.starRating(starsTaken)),
      gems: Math.max(prevStars, TetJourney.starRating(starsTaken)),
      time: prev.time > 0 ? Math.min(prev.time, time) : time
    };
    if (levelIndex + 1 > save.unlocked && levelIndex + 1 < MarioLevels.definitions.length) {
      save.unlocked = levelIndex + 1;
    }
    persistSave();

    // Non-blocking server-verified Tournament Leaderboard sync (CHIẾN THẦN KHAI XUÂN 2027)
    if (typeof window !== 'undefined' && window.PortalAPI && typeof window.PortalAPI.tournamentSubmitStage === 'function') {
      (async () => {
        try {
          let runState = null;
          try { runState = JSON.parse(localStorage.getItem('tet-tournament-active-run-v1') || 'null'); } catch {}
          let avatarUrl = '';
          try {
            const activeEl = localStorage.getItem(ACTIVE_ELEMENT_KEY) === 'water' ? 'water' : 'fire';
            const rawChar = localStorage.getItem('tet-puzzle-' + activeEl);
            if (rawChar) {
              const parsedChar = JSON.parse(rawChar);
              if (parsedChar && parsedChar.frames && typeof parsedChar.frames.idle === 'string') avatarUrl = parsedChar.frames.idle;
            }
          } catch {}
          if (levelIndex === 0 || !runState || !runState.runId) {
            const started = await window.PortalAPI.tournamentStartRun(avatarUrl);
            if (started && started.runId) runState = { runId: started.runId, runCode: started.runCode };
          }
          const token = `${(runState && runState.runId) || 'offline'}-s${levelIndex}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          const res = await window.PortalAPI.tournamentSubmitStage({
            runId: runState && runState.runId,
            stageIndex: levelIndex,
            rawScore: score,
            stars: TetJourney.starRating(starsTaken),
            durationSec: Number(Math.max(1, time).toFixed(2)),
            submissionToken: token,
            avatarUrl
          });
          if (res && res.completedStages >= 5 && typeof res.totalScore === 'number') {
            const ovDesc = $('overlayDesc');
            if (ovDesc && mode === 'allclear') {
              ovDesc.textContent += ` · Điểm BXH Chiến Thần Khai Xuân: ${res.totalScore.toLocaleString('vi-VN')}/10.000`;
            }
          }
          if (window.MarioFlow && typeof window.MarioFlow.onStageComplete === 'function') {
            window.MarioFlow.onStageComplete({
              stageIndex: levelIndex,
              rawScore: score,
              stars: TetJourney.starRating(starsTaken),
              timeSec: time,
              allClear: levelIndex + 1 >= MarioLevels.definitions.length,
              serverResult: res
            });
          }
        } catch {}
      })();
    } else if (typeof window !== 'undefined' && window.MarioFlow && typeof window.MarioFlow.onStageComplete === 'function') {
      window.MarioFlow.onStageComplete({
        stageIndex: levelIndex,
        rawScore: score,
        stars: TetJourney.starRating(starsTaken),
        timeSec: time,
        allClear: levelIndex + 1 >= MarioLevels.definitions.length,
        serverResult: null
      });
    }

    // Golden fireworks burst
    const fx = level.flagpole.x;
    spawnParticles(fx, level.floor - 220, '#facc15', 32, 240);
    spawnParticles(fx - 60, level.floor - 180, '#ef4444', 26, 220);
    spawnParticles(fx + 60, level.floor - 190, '#2dd4bf', 26, 220);

    if (levelIndex + 1 >= MarioLevels.definitions.length) {
      mode = 'allclear';
      if (typeof window !== 'undefined' && window.MarioFlow) {
        hideOverlay();
      } else {
        showOverlay(
          'XUÂN ĐINH MÙI 2027 – AN KHANG – ĐẠI CÁT!',
          `Bạn đã kéo Cột Cờ Khai Xuân và hoàn thành trọn bộ 5 màn chơi · Thời gian ${formatClock(time)}`,
          true,
          'Chơi lại từ Màn 1'
        );
      }
    } else {
      mode = 'won';
      showOverlay(
        `Hoàn thành Màn ${levelIndex + 1}: ${level.name}!`,
        `Kéo Cột Cờ Khai Xuân thành công · Thời gian ${formatClock(time)}`,
        true,
        `Sang Màn ${levelIndex + 2}`
      );
    }
    syncHud();
  }

  function collectSolids() {
    solidsBuf.length = 0;
    for (let i = 0; i < level.ground.length; i++) solidsBuf.push(level.ground[i]);
    for (let i = 0; i < level.blocks.length; i++) if (!level.blocks[i].broken) solidsBuf.push(level.blocks[i]);
    return solidsBuf;
  }

  function collectOneWayPlatforms() {
    oneWaysBuf.length = 0;
    for (let i = 0; i < level.platforms.length; i++) oneWaysBuf.push(level.platforms[i]);
    for (let i = 0; i < level.lifts.length; i++) oneWaysBuf.push(level.lifts[i]);
    return oneWaysBuf;
  }

  function stepSimulation(dt) {
    if (mode !== 'playing' || !level || !player) return;

    // Snapshot previous positions for butter-smooth sub-frame render interpolation
    player.prevX = player.x;
    player.prevY = player.y;
    prevCameraX = cameraX;

    time += dt;
    if (player.speedTimer > 0) player.speedTimer = Math.max(0, player.speedTimer - dt);
    if (player.starTimer > 0) player.starTimer = Math.max(0, player.starTimer - dt);
    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
    if (jumpBuffer > 0) jumpBuffer = Math.max(0, jumpBuffer - dt);

    // Animate block bumps & springs
    for (const b of level.blocks) if (b.bump > 0) b.bump = Math.max(0, b.bump - dt * 6);
    for (const s of level.springs) if (s.bounceAnim > 0) s.bounceAnim = Math.max(0, s.bounceAnim - dt * 5);

    // Move vertical lifts
    for (const l of level.lifts) {
      l.prevY = l.y;
      l.y += l.dir * l.speed * dt;
      if (l.y <= l.top) { l.y = l.top; l.dir = 1; }
      else if (l.y >= l.bottom) { l.y = l.bottom; l.dir = -1; }
      l.dy = (l.y - l.prevY) / dt;
    }

    // Overhauled horizontal physics: distinct acceleration, snappy turnaround, smooth webcam deceleration
    const input = readInput();
    const baseSpd = input.usingWebcam ? Math.round(BASE_SPEED * 0.84) : BASE_SPEED;
    const maxSpeed = player.speedTimer > 0 ? BOOST_SPEED : baseSpd;
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const targetVx = dir * maxSpeed;
    const reversing = dir !== 0 && player.vx !== 0 && Math.sign(dir) !== Math.sign(player.vx);
    let rate;
    if (dir === 0) rate = player.grounded ? (webcamActive ? 1750 : 3100) : 900;
    else if (reversing) rate = player.grounded ? 4400 : 2200;
    else rate = player.grounded ? 2600 : 1650;

    if (player.vx < targetVx) player.vx = Math.min(targetVx, player.vx + rate * dt);
    else if (player.vx > targetVx) player.vx = Math.max(targetVx, player.vx - rate * dt);
    if (Math.abs(player.vx) < 4 && dir === 0) player.vx = 0;
    if (dir !== 0) player.face = dir > 0 ? 1 : -1;
    else if (Math.abs(player.vx) > 8) player.face = player.vx > 0 ? 1 : -1;
    player.crouching = Boolean(input.down && player.grounded);

    // Extended coyote time when using Webcam AI for forgiving pit jumps
    if (player.grounded) player.coyote = webcamActive ? 0.16 : 0.1;
    else player.coyote = Math.max(0, player.coyote - dt);

    if (jumpBuffer > 0 && player.coyote > 0) {
      player.vy = JUMP_VEL;
      player.grounded = false;
      player.coyote = 0;
      jumpBuffer = 0;
      Audio().play('jump');
      spawnParticles(player.x + PW / 2, player.y + PH, '#fde047', fxEcoMode ? 3 : 6, 80);
    }

    // Gravity & fast fall
    player.vy = Math.min(920, player.vy + GRAVITY * (input.down && !player.grounded ? 1.45 : 1) * dt);

    const solids = collectSolids();
    const oneWays = collectOneWayPlatforms();

    // Horizontal move & collide (only full solids block horizontal movement)
    player.x += player.vx * dt;
    if (player.x < 0) { player.x = 0; player.vx = 0; }
    if (player.x + PW > level.width) { player.x = level.width - PW; player.vx = 0; }
    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (aabb(player, s)) {
        if (player.vx > 0) player.x = s.x - PW;
        else if (player.vx < 0) player.x = s.x + s.w;
        player.vx = 0;
      }
    }

    // Swept vertical sub-stepping prevents tunneling on fast falls
    const startBottom = player.y + PH;
    const totalDy = player.vy * dt;
    const vSteps = Math.max(1, Math.ceil(Math.abs(totalDy) / 12));
    const stepDy = totalDy / vSteps;
    player.grounded = false;
    for (let vs = 0; vs < vSteps; vs++) {
      const prevBottom = player.y + PH;
      player.y += stepDy;
      for (let i = 0; i < solids.length; i++) {
        const s = solids[i];
        if (aabb(player, s)) {
          if (player.vy >= 0 && prevBottom <= s.y + 18) {
            player.y = s.y - PH;
            player.vy = 0;
            player.grounded = true;
            vs = vSteps;
            break;
          } else if (player.vy < 0) {
            player.y = s.y + s.h;
            player.vy = 0;
            if (s.kind === 'brick' || s.kind === 'question') triggerBlockHit(s);
            vs = vSteps;
            break;
          }
        }
      }
    }
    // One-way platforms & lifts: jump UP smoothly from below, land cleanly on top without jitter!
    if (player.vy >= 0 && !player.grounded) {
      for (let i = 0; i < oneWays.length; i++) {
        const p = oneWays[i];
        if (aabb(player, p) && startBottom <= p.y + 18) {
          player.y = p.y - PH;
          player.vy = 0;
          player.grounded = true;
          if (p.dy) player.y += p.dy * dt;
          break;
        }
      }
    }

    // Cap particle count in eco/high mode for steady 60 FPS
    const maxP = fxEcoMode ? 28 : 90;
    if (particles.length > maxP) particles.splice(0, particles.length - maxP);

    // Speed trail particles
    if (!fxEcoMode && player.speedTimer > 0 && Math.abs(player.vx) > 80 && Math.random() < 0.45) {
      spawnParticles(player.x + PW / 2, player.y + PH - 10, '#fb923c', 1, 50);
    }
    if (!fxEcoMode && player.starTimer > 0 && Math.random() < 0.5) {
      spawnParticles(player.x + PW / 2, player.y + PH / 2, '#fde047', 1, 70);
    }

    // Pit fall check
    if (player.y > VIEW_H + 60) {
      if (level.checkpoint.reached) {
        Audio().play('death');
        player.x = level.checkpoint.x;
        player.y = level.checkpoint.y - PH - 4;
        player.vx = 0;
        player.vy = 0;
        player.invuln = 1.6;
        addPopup(player.x, player.y - 16, 'Hồi sinh tại Cột Mốc!', '#fde047');
      } else {
        mode = 'lost';
        Audio().update(false);
        Audio().play('death');
        if (typeof window !== 'undefined' && window.MarioFlow && typeof window.MarioFlow.onGameOver === 'function') {
          window.MarioFlow.onGameOver({
            stageIndex: levelIndex,
            stageName: level.name,
            score,
            stars: TetJourney.starRating(starsTaken),
            timeSec: time,
            reason: 'Rơi xuống hố sâu!'
          });
        } else {
          showOverlay('Rơi xuống hố sâu!', 'Hãy căn nhịp nhảy qua khoảng trống hoặc tận dụng bệ nâng nhé.', true, 'Chơi lại màn này');
        }
        syncHud();
      }
      return;
    }

    // Trống Hội spring pads
    for (const sp of level.springs) {
      if (aabb(player, sp) && player.vy >= 0) {
        player.y = sp.y - PH;
        player.vy = SPRING_VEL;
        player.grounded = false;
        sp.bounceAnim = 1;
        Audio().play('spring');
        spawnParticles(sp.x + sp.w / 2, sp.y, '#facc15', 10, 120);
      }
    }

    // Gai pháo spikes (forgiving inner hitbox so grazing the edge doesn't unfairly hurt)
    for (const sk of level.spikes) {
      const inner = { x: sk.x + 8, y: sk.y + 4, w: Math.max(8, sk.w - 16), h: Math.max(8, sk.h - 4) };
      if (aabb(player, inner)) {
        hurtPlayer('Chạm phải Gai Pháo!');
        if (mode !== 'playing') return;
      }
    }

    // Checkpoint lantern
    if (!level.checkpoint.reached && Math.abs(player.x - level.checkpoint.x) < 42) {
      level.checkpoint.reached = true;
      Audio().play('switch');
      spawnParticles(level.checkpoint.x, level.checkpoint.y - 60, '#facc15', 16, 140);
      addPopup(level.checkpoint.x - 20, level.checkpoint.y - 80, 'Đã lưu Cột Mốc!', '#5eead4');
    }

    // Stars (3 per stage)
    for (const st of level.stars) {
      if (st.taken) continue;
      if (Math.hypot((player.x + PW / 2) - st.x, (player.y + PH / 2) - st.y) < 34) {
        st.taken = true;
        starsTaken++;
        score += 200;
        Audio().play('gem');
        spawnParticles(st.x, st.y, '#facc15', 16, 150);
        addPopup(st.x - 10, st.y - 14, `★ ${starsTaken}/3`, '#fde047');
      }
    }

    // Spawned power-up items
    for (const it of level.items) {
      if (it.collected) continue;
      it.vy = Math.min(600, it.vy + GRAVITY * 0.7 * dt);
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      for (const s of level.ground) {
        if (aabb(it, s) && it.vy >= 0) { it.y = s.y - it.h; it.vy = 0; }
      }
      for (const s of level.platforms) {
        if (aabb(it, s) && it.vy >= 0) { it.y = s.y - it.h; it.vy = 0; }
      }
      if (aabb(player, it)) {
        it.collected = true;
        Audio().play('powerup');
        score += 150;
        if (it.kind === 'shield') {
          player.shield = true;
          addPopup(player.x, player.y - 16, '🛡 Bánh Chưng Tăng Lực!', '#4ade80');
        } else if (it.kind === 'speed') {
          player.speedTimer = 8;
          addPopup(player.x, player.y - 16, '🧨 Pháo Hoa Tăng Tốc!', '#fb923c');
        } else if (it.kind === 'star_power') {
          player.starTimer = 8;
          addPopup(player.x, player.y - 16, '✨ Sao May Mắn!', '#fde047');
        }
        spawnParticles(it.x + 16, it.y + 16, '#fde047', 14, 150);
      }
    }

    // Patrolling enemies
    for (const en of level.enemies) {
      if (!en.alive) {
        if (en.squashTimer > 0) en.squashTimer = Math.max(0, en.squashTimer - dt);
        continue;
      }
      en.prevX = en.x;
      en.x += en.vx * dt;
      if (en.x <= en.minX) { en.x = en.minX; en.vx = Math.abs(en.speed); }
      else if (en.x + en.w >= en.maxX) { en.x = en.maxX - en.w; en.vx = -Math.abs(en.speed); }

      if (aabb(player, en)) {
        const stomped = player.vy > 0 && (player.y + PH - player.vy * dt) <= en.y + en.h * 0.72;
        if (player.starTimer > 0 || stomped) {
          en.alive = false;
          en.squashTimer = 0.45;
          if (stomped) player.vy = STOMP_VEL;
          score += 150;
          Audio().play('stomp');
          spawnParticles(en.x + en.w / 2, en.y + en.h / 2, '#f97316', 14, 150);
          addPopup(en.x, en.y - 10, '+150', '#fb923c');
        } else {
          hurtPlayer('Bị tiểu yêu cản đường!');
          if (mode !== 'playing') return;
        }
      }
    }

    // Flagpole victory check (Cột Cờ Khai Xuân)
    const fp = level.flagpole;
    if (!fp.pulled && player.x + PW >= fp.x - 10 && player.x <= fp.x + 28 && player.y + PH >= fp.y - fp.h) {
      completeStage();
      return;
    }

    // Frame-rate-independent smooth horizontal camera follow (works identically on 60Hz & 120Hz+)
    const targetCam = Math.max(0, Math.min(level.width - VIEW_W, player.x - VIEW_W * 0.36));
    cameraX += (targetCam - cameraX) * (1 - Math.exp(-9.5 * dt));
  }

  function updateFx(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { particles.splice(i, 1); continue; }
      pt.vy += 320 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dt;
      pop.y -= 42 * dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }
  }

  // ==================== RENDERING (VIEWPORT-CULLED + INTERPOLATED) ====================
  function drawParallaxBackground(camX) {
    const T = level.theme;
    if (!cachedSkyGrad || cachedSkyId !== T.id) {
      const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      g.addColorStop(0, T.skyTop);
      g.addColorStop(0.58, T.skyMid);
      g.addColorStop(1, T.skyBot);
      cachedSkyGrad = g;
      cachedSkyId = T.id;
    }
    ctx.fillStyle = cachedSkyGrad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Festive moon / golden sun
    const sunX = 1040 - camX * 0.04;
    ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
    ctx.beginPath();
    ctx.arc(sunX, 118, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(sunX, 118, 42, 0, Math.PI * 2);
    ctx.fill();

    // Far hills (0.25x parallax) — batched single path
    ctx.fillStyle = T.hillFar;
    const farOff = -(camX * 0.25) % 420;
    ctx.beginPath();
    for (let x = farOff - 420; x < VIEW_W + 420; x += 420) {
      ctx.moveTo(x, VIEW_H);
      ctx.quadraticCurveTo(x + 210, 310, x + 420, VIEW_H);
    }
    ctx.fill();

    // Mid-ground hills (0.55x parallax) — batched single path
    ctx.fillStyle = T.hillNear;
    const midOff = -(camX * 0.55) % 320;
    ctx.beginPath();
    for (let x = midOff - 320; x < VIEW_W + 320; x += 320) {
      ctx.moveTo(x, VIEW_H);
      ctx.quadraticCurveTo(x + 160, 405, x + 320, VIEW_H);
    }
    ctx.fill();

    // Hanging Tết lanterns (only visible ones)
    for (let x = midOff; x < VIEW_W + 160; x += 320) {
      const lx = x + 160;
      if (lx < -30 || lx > VIEW_W + 30) continue;
      const sway = Math.sin(elapsed * 2 + x * 0.01) * 4;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx + sway, 58);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.ellipse(lx + sway, 76, 14, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Drifting apricot petals in sky (skipped in eco mode for max FPS)
    if (!fxEcoMode) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
      for (let i = 0; i < 10; i++) {
        const px = ((i * 157 + elapsed * 24 - camX * 0.35) % (VIEW_W + 40) + VIEW_W + 40) % (VIEW_W + 40) - 20;
        const py = (i * 59 + elapsed * 18) % (level.floor - 40);
        ctx.fillRect(px, py, 6, 3.5);
      }
    }
  }

  function drawWorld(camX, alpha) {
    const viewLeft = camX - 96;
    const viewRight = camX + VIEW_W + 96;

    ctx.save();
    ctx.translate(-Math.round(camX), 0);
    const T = level.theme;

    // Ground segments (viewport-culled + batched tile grid lines in 1 stroke!)
    ctx.strokeStyle = 'rgba(255, 240, 179, 0.14)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < level.ground.length; i++) {
      const seg = level.ground[i];
      if (seg.x + seg.w < viewLeft || seg.x > viewRight) continue;
      const vx0 = Math.max(seg.x, Math.floor(viewLeft));
      const vx1 = Math.min(seg.x + seg.w, Math.ceil(viewRight));
      const vw = vx1 - vx0;
      if (vw <= 0) continue;
      ctx.fillStyle = T.groundBody;
      ctx.fillRect(vx0, seg.y, vw, seg.h);
      ctx.fillStyle = T.groundTop;
      ctx.fillRect(vx0, seg.y, vw, 14);
      // Single batched path for visible brick seams instead of 100+ strokeRect calls
      const startTx = seg.x + Math.floor(Math.max(0, vx0 - seg.x) / 44) * 44;
      ctx.beginPath();
      for (let tx = startTx; tx < vx1; tx += 44) {
        ctx.rect(tx, seg.y + 14, 44, 34);
      }
      ctx.stroke();
    }

    // Platforms (viewport-culled)
    for (let i = 0; i < level.platforms.length; i++) {
      const p = level.platforms[i];
      if (p.x + p.w < viewLeft || p.x > viewRight) continue;
      ctx.fillStyle = p.style === 'bamboo' ? '#15803d' : p.style === 'stone' ? '#334155' : p.style === 'gold' || p.style === 'palace' ? '#b45309' : '#7c2d12';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = T.accent;
      ctx.fillRect(p.x + 4, p.y, p.w - 8, 4);
    }

    // Moving lifts (viewport-culled + interpolated)
    for (let i = 0; i < level.lifts.length; i++) {
      const l = level.lifts[i];
      if (l.x + l.w < viewLeft || l.x > viewRight) continue;
      const ly = l.prevY !== undefined ? l.prevY + (l.y - l.prevY) * alpha : l.y;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(l.x + l.w / 2, l.top);
      ctx.lineTo(l.x + l.w / 2, ly);
      ctx.stroke();
      ctx.fillStyle = '#b45309';
      ctx.fillRect(l.x, ly, l.w, l.h);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(l.x, ly, l.w, l.h);
    }

    // Brick & ? Lì Xì blocks (viewport-culled)
    ctx.font = '900 22px Georgia, serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < level.blocks.length; i++) {
      const b = level.blocks[i];
      if (b.broken || b.x + b.w < viewLeft || b.x > viewRight) continue;
      const by = b.y - b.bump * 9;
      if (b.kind === 'brick') {
        ctx.fillStyle = '#9a3412';
        ctx.fillRect(b.x, by, b.w, b.h);
        ctx.strokeStyle = '#fdba74';
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x + 1, by + 1, b.w - 2, b.h - 2);
        ctx.beginPath();
        ctx.moveTo(b.x, by + b.h / 2); ctx.lineTo(b.x + b.w, by + b.h / 2);
        ctx.moveTo(b.x + b.w / 2, by); ctx.lineTo(b.x + b.w / 2, by + b.h / 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = b.used ? '#475569' : '#dc2626';
        ctx.fillRect(b.x, by, b.w, b.h);
        ctx.strokeStyle = b.used ? '#94a3b8' : '#facc15';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(b.x + 1, by + 1, b.w - 2, b.h - 2);
        ctx.fillStyle = b.used ? '#cbd5e1' : '#fef08a';
        ctx.fillText(b.used ? '✓' : '?', b.x + b.w / 2, by + 30);
      }
    }

    // Trống Hội spring pads (viewport-culled)
    for (let i = 0; i < level.springs.length; i++) {
      const sp = level.springs[i];
      if (sp.x + sp.w < viewLeft || sp.x > viewRight) continue;
      const sy = sp.y + sp.bounceAnim * 6;
      const sh = sp.h - sp.bounceAnim * 4;
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(sp.x, sy, sp.w, sh);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(sp.x + 4, sy, sp.w - 8, 6);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(sp.x, sy, sp.w, sh);
    }

    // Gai pháo spikes (viewport-culled + batched path per cluster)
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < level.spikes.length; i++) {
      const sk = level.spikes[i];
      if (sk.x + sk.w < viewLeft || sk.x > viewRight) continue;
      const n = Math.max(2, Math.floor(sk.w / 14));
      const sw = sk.w / n;
      ctx.beginPath();
      for (let j = 0; j < n; j++) {
        ctx.moveTo(sk.x + j * sw, sk.y + sk.h);
        ctx.lineTo(sk.x + (j + 0.5) * sw, sk.y);
        ctx.lineTo(sk.x + (j + 1) * sw, sk.y + sk.h);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Checkpoint lantern post (viewport-culled)
    const cp = level.checkpoint;
    if (cp.x >= viewLeft && cp.x <= viewRight) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cp.x, cp.y);
      ctx.lineTo(cp.x, cp.y - 72);
      ctx.stroke();
      ctx.fillStyle = cp.reached ? '#22c55e' : '#ef4444';
      ctx.beginPath();
      ctx.ellipse(cp.x, cp.y - 78, 12, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Flagpole (Cột Cờ Khai Xuân — viewport-culled)
    const fp = level.flagpole;
    if (fp.x + 90 >= viewLeft && fp.x - 20 <= viewRight) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(fp.x - 16, fp.y - 16, 36, 16);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(fp.x, fp.y - fp.h, 8, fp.h);
      ctx.beginPath();
      ctx.arc(fp.x + 4, fp.y - fp.h, 11, 0, Math.PI * 2);
      ctx.fill();
      const fy = fp.pulled ? fp.y - fp.h + 18 : fp.y - 84;
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(fp.x + 8, fy);
      ctx.lineTo(fp.x + 84, fy + 20);
      ctx.lineTo(fp.x + 8, fy + 42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('2027', fp.x + 16, fy + 25);
    }

    // Stars (3 per stage — viewport-culled)
    for (let i = 0; i < level.stars.length; i++) {
      const st = level.stars[i];
      if (st.taken || st.x < viewLeft || st.x > viewRight) continue;
      const by = st.y + Math.sin(elapsed * 4 + st.x * 0.03) * 5;
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + k * Math.PI / 5;
        const r = k % 2 ? 7 : 15;
        const x = st.x + Math.cos(a) * r;
        const y = by + Math.sin(a) * r;
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Power-up items (viewport-culled)
    for (let i = 0; i < level.items.length; i++) {
      const it = level.items[i];
      if (it.collected || it.x + it.w < viewLeft || it.x > viewRight) continue;
      ctx.save();
      ctx.translate(it.x + 16, it.y + 16);
      if (it.kind === 'shield') {
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(-13, -13, 26, 26);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-13, -13, 26, 26);
        ctx.beginPath();
        ctx.moveTo(-13, 0); ctx.lineTo(13, 0);
        ctx.moveTo(0, -13); ctx.lineTo(0, 13);
        ctx.stroke();
      } else if (it.kind === 'speed') {
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(-9, -14, 18, 28);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-9, -4, 18, 6);
      } else {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Patrolling Tết enemies (viewport-culled + interpolated)
    for (let i = 0; i < level.enemies.length; i++) {
      const en = level.enemies[i];
      if ((!en.alive && en.squashTimer <= 0) || en.x + en.w < viewLeft || en.x > viewRight) continue;
      const ex = en.prevX !== undefined ? en.prevX + (en.x - en.prevX) * alpha : en.x;
      ctx.save();
      ctx.translate(ex + en.w / 2, en.y + en.h);
      if (!en.alive) ctx.scale(1.3, 0.3);
      else if (en.vx < 0) ctx.scale(-1, 1);

      const bodyCol = en.type === 'nien_thu' ? '#dc2626' : en.type === 'lan_nghich' ? '#f59e0b' : '#7c3aed';
      ctx.fillStyle = bodyCol;
      ctx.fillRect(-18, -en.h + 4, 36, en.h - 6);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-18, -en.h + 4, 36, en.h - 6);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(-12, -en.h + 6); ctx.lineTo(-16, -en.h - 4); ctx.lineTo(-5, -en.h + 4);
      ctx.moveTo(12, -en.h + 6); ctx.lineTo(16, -en.h - 4); ctx.lineTo(5, -en.h + 4);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-6, -en.h + 18, 4.5, 0, Math.PI * 2);
      ctx.arc(7, -en.h + 18, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(-5, -en.h + 18, 2.2, 0, Math.PI * 2);
      ctx.arc(8, -en.h + 18, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Player character (interpolated for zero micro-stutter)
    drawPlayer(alpha);

    // Particles (zero save/restore overhead, viewport-culled)
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      if (pt.x < viewLeft || pt.x > viewRight) continue;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.r, pt.y - pt.r, pt.r * 2, pt.r * 2);
    }

    // Floating score / status popups (zero save/restore overhead)
    if (popups.length > 0) {
      ctx.font = '900 16px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      for (let i = 0; i < popups.length; i++) {
        const pop = popups[i];
        ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
        ctx.fillStyle = '#111827';
        ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function drawPlayer(alpha = 1) {
    if (!player) return;
    if (player.invuln > 0 && Math.floor(elapsed * 16) % 2 === 0) return;

    const rx = player.prevX !== undefined ? player.prevX + (player.x - player.prevX) * alpha : player.x;
    const ry = player.prevY !== undefined ? player.prevY + (player.y - player.prevY) * alpha : player.y;
    const cx = rx + PW / 2;
    const bottom = ry + PH;
    ctx.save();
    ctx.translate(cx, bottom);

    // Shield or Star Power aura
    if (player.starTimer > 0) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -PH / 2, 30 + Math.sin(elapsed * 14) * 3, 0, Math.PI * 2);
      ctx.stroke();
    } else if (player.shield) {
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -PH / 2, 27, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 15, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(player.face, 1);
    if (player.crouching) ctx.scale(1, 0.78);

    const animKey = mode === 'won' || mode === 'allclear' ? 'win' : !player.grounded ? 'jump' : Math.abs(player.vx) > 15 ? 'run' : 'idle';
    const img = charSprites && charSprites[animKey];
    const ready = img && ((img.tagName === 'CANVAS') || (img.complete && img.naturalWidth > 0));
    if (ready) {
      ctx.drawImage(img, -24, -PH - 10, 48, PH + 12);
    } else {
      const bob = player.grounded && Math.abs(player.vx) > 15 ? Math.sin(elapsed * 18) * 2.5 : 0;
      ctx.translate(0, bob);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-8, -14, 6, 14);
      ctx.fillRect(2, -14, 6, 14);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-12, -32, 24, 20);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-12, -22, 24, 4);
      ctx.fillStyle = '#f7c191';
      ctx.beginPath();
      ctx.arc(0, -39, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.arc(0, -43, 13, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(-13, -45, 28, 4);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(2, -48, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(4, -39, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function render(alpha = 1) {
    if (!ctx || !level) return;
    const camX = mode === 'playing' ? (prevCameraX + (cameraX - prevCameraX) * alpha) : cameraX;
    drawParallaxBackground(camX);
    drawWorld(camX, alpha);
    if (mode === 'playing') syncHud();
  }

  function paintPerfOverlay(ts) {
    if (!perf.enabled || ts - perf.lastPaintAt < 250) return;
    perf.lastPaintAt = ts;
    const box = $('perfOverlay');
    if (!box) return;
    box.textContent =
      `FPS: ${perf.fps} (TB: ${perf.avgFps}) | Frame: ${perf.frameMs.toFixed(1)}ms (Max: ${perf.maxFrameMs.toFixed(1)}ms) | ` +
      `Phys: ${perf.physicsMs.toFixed(2)}ms | Render: ${perf.renderMs.toFixed(2)}ms | ` +
      `AI: ${Math.round(perf.aiMs)}ms (${perf.aiHz}Hz) | Drops: ${perf.drops} | Cam: ${webcamActive ? 'ON' : 'OFF'}`;
  }

  function frame(ts) {
    const rawDtMs = lastTs ? (ts - lastTs) : 16.67;
    const dt = lastTs ? Math.min(0.05, rawDtMs / 1000) : 0;
    lastTs = ts;
    elapsed += dt;

    if (rawDtMs > 0 && rawDtMs < 500) {
      perf.frameMs = rawDtMs;
      if (rawDtMs > perf.maxFrameMs) perf.maxFrameMs = rawDtMs;
      if (rawDtMs > 25) perf.drops++;
      perf.fps = Math.round(1000 / rawDtMs);
      perf.samples++;
      perf.fpsSum += perf.fps;
      perf.avgFps = Math.round(perf.fpsSum / perf.samples);
    }

    const p0 = performance.now();
    if (mode === 'countdown') {
      // Strictly lock all inputs and official play timer during 5s countdown
      pressed.clear();
      for (const k of Object.keys(touchHeld)) touchHeld[k] = false;
      poseCommand = '';
      jumpBuffer = 0;
      countdownRemaining -= dt;
      const curInt = Math.ceil(countdownRemaining);
      if (curInt > 0 && curInt < countdownLastInt) {
        countdownLastInt = curInt;
        Audio().play('brick');
        updateCountdownUI(String(curInt), false);
      } else if (countdownRemaining <= 0) {
        mode = 'playing';
        Audio().play('level');
        Audio().update(true);
        updateCountdownUI('BẮT ĐẦU!', true);
        setTimeout(() => { if (mode === 'playing') updateCountdownUI(''); }, 480);
        syncHud();
      }
    } else if (mode === 'playing') {
      acc += dt;
      let steps = 0;
      while (acc >= STEP && steps < 3) {
        stepSimulation(STEP);
        acc -= STEP;
        steps++;
      }
      if (steps === 3 && acc > STEP) acc = 0;
    }
    updateFx(dt);
    perf.physicsMs = performance.now() - p0;

    const r0 = performance.now();
    const renderAlpha = mode === 'playing' ? Math.max(0, Math.min(1, acc / STEP)) : 1;
    render(renderAlpha);
    perf.renderMs = performance.now() - r0;

    paintPerfOverlay(ts);
    rafId = requestAnimationFrame(frame);
  }

  // ==================== DIALOGS ====================
  function openPanel(title, builder) {
    const d = $('panelDialog');
    if (!d) return;
    $('panelTitle').textContent = title;
    const body = $('panelBody');
    body.replaceChildren();
    builder(body);
    if (typeof d.showModal === 'function') d.showModal();
  }

  function openLevels() {
    openPanel('Chọn 5 màn hành trình', body => {
      const summary = document.createElement('p');
      summary.textContent = `Tổng sao: ${TetJourney.totalStars(save.rooms)}/15 ★ · Lời chúc: ${TetJourney.collectedGreeting(save.rooms)}`;
      body.appendChild(summary);
      const grid = document.createElement('div');
      grid.className = 'world-list';
      MarioLevels.definitions.forEach((def, idx) => {
        const info = save.rooms[idx];
        const prevDone = idx === 0 || Boolean(save.rooms[idx - 1] && save.rooms[idx - 1].done);
        const unlocked = idx === 0 || (idx <= save.unlocked && prevDone);
        const btn = document.createElement('button');
        btn.disabled = !unlocked;
        const stars = TetJourney.roomStars(info);
        btn.textContent = unlocked
          ? `Màn ${idx + 1}: ${def.name} (${def.difficulty}) ${info?.done ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : ''}`
          : `🔒 Màn ${idx + 1}: ${def.name} (Vượt Màn ${idx} để mở)`;
        btn.onclick = () => {
          $('panelDialog').close();
          startCountdownLevel(idx);
        };
        grid.appendChild(btn);
      });
      body.appendChild(grid);
    });
  }

  function openCollection() {
    openPanel('Bộ sưu tập & Phần thưởng 2027', body => {
      const totalS = TetJourney.totalStars(save.rooms);
      const seals = TetJourney.earnedSeals(save.rooms);
      const milestones = TetJourney.unlockedMilestones(save.rooms);

      const s1 = document.createElement('div');
      s1.className = 'collection-section';
      s1.innerHTML = `<h3>5 Mảnh Lời Chúc Tết (${TetJourney.collectedCount(save.rooms)}/5)</h3>`;
      const board = document.createElement('div');
      board.className = 'char-board';
      TetJourney.greetingChars.forEach((word, idx) => {
        const tile = document.createElement('span');
        const ok = Boolean(save.rooms[idx] && save.rooms[idx].done);
        tile.className = 'char-tile' + (ok ? ' is-unlocked' : '');
        tile.textContent = ok ? word : `Màn ${idx + 1}`;
        board.appendChild(tile);
      });
      s1.appendChild(board);
      body.appendChild(s1);

      const s2 = document.createElement('div');
      s2.className = 'collection-section';
      s2.innerHTML = `<h3>5 Ấn Khai Xuân (${seals.filter(x => x.unlocked).length}/5)</h3>`;
      const sGrid = document.createElement('div');
      sGrid.className = 'seal-grid';
      seals.forEach(s => {
        const card = document.createElement('div');
        card.className = 'seal-card' + (s.unlocked ? ' is-unlocked' : '');
        card.innerHTML = `<strong>${s.unlocked ? '★ ' : '○ '}${s.name}</strong><span>${s.worldName}</span>`;
        sGrid.appendChild(card);
      });
      s2.appendChild(sGrid);
      body.appendChild(s2);

      const s3 = document.createElement('div');
      s3.className = 'collection-section';
      s3.innerHTML = `<h3>3 Mốc Mở Khóa Phụ Kiện (${totalS}/15 ★)</h3>`;
      const mList = document.createElement('div');
      mList.className = 'milestone-list';
      milestones.forEach(m => {
        const row = document.createElement('div');
        row.className = 'milestone-row' + (m.unlocked ? ' is-unlocked' : '');
        row.innerHTML = `<div><strong>${m.name}</strong><br><small>${m.reward}</small></div><span class="milestone-badge">${m.unlocked ? 'Đã mở' : `${totalS}/${m.stars} ★`}</span>`;
        mList.appendChild(row);
      });
      s3.appendChild(mList);
      body.appendChild(s3);
    });
  }

  function openAchievements() {
    const stats = getStats();
    openPanel('8 Thành Tích Đinh Mùi 2027', body => {
      const sum = document.createElement('p');
      sum.textContent = `Đã hoàn thành: ${stats.completedCount}/5 màn · Tổng sao: ${stats.totalStars}/15 ★ · Kỷ lục: ${save.bestScore} điểm`;
      body.appendChild(sum);
      for (const a of ACHIEVEMENTS) {
        const done = a.check(stats);
        const row = document.createElement('div');
        row.className = 'key-row';
        const left = document.createElement('div');
        left.innerHTML = `<strong>${done ? '✓ ' : '○ '}${a.icon} ${a.title}</strong><br><small>${a.desc}</small>`;
        row.appendChild(left);
        body.appendChild(row);
      }
    });
  }

  function keyLabel(code) {
    return String(code || '').replace(/^Key/, '').replace(/^Arrow/, '').replace('Left', '←').replace('Right', '→').replace('Up', '↑').replace('Down', '↓');
  }

  function openSettings() {
    openPanel('Cài đặt & Điều khiển', body => {
      const volRow = document.createElement('div');
      volRow.className = 'key-row';
      volRow.innerHTML = `<label for="volRange">Âm lượng: <strong id="volVal">${Math.round(save.volume * 100)}%</strong></label><input id="volRange" type="range" min="0" max="100" value="${Math.round(save.volume * 100)}">`;
      body.appendChild(volRow);
      const range = volRow.querySelector('#volRange');
      range.oninput = () => {
        save.volume = Number(range.value) / 100;
        volRow.querySelector('#volVal').textContent = `${range.value}%`;
        Audio().setVolume(save.volume);
        persistSave();
      };

      const prioRow = document.createElement('div');
      prioRow.className = 'key-row';
      prioRow.innerHTML = `<label for="prioSel">Nguồn điều khiển ưu tiên</label><select id="prioSel"><option value="auto">Tự động (Bàn phím ưu tiên khi bấm)</option><option value="keyboard">Chỉ Bàn phím &amp; Cảm ứng</option><option value="webcam">Ưu tiên Webcam AI</option></select>`;
      const prioSel = prioRow.querySelector('#prioSel');
      prioSel.value = save.inputPriority;
      prioSel.onchange = () => { save.inputPriority = prioSel.value; persistSave(); };
      body.appendChild(prioRow);

      for (const [field, label] of [['left', 'Đi trái (+ ←)'], ['right', 'Đi phải (+ →)'], ['jump', 'Nhảy (+ ↑ / Space)'], ['down', 'Cúi / rơi nhanh (+ ↓)']]) {
        const row = document.createElement('div');
        row.className = 'key-row';
        const span = document.createElement('span');
        span.textContent = label;
        const btn = document.createElement('button');
        btn.textContent = keyLabel(save.keys[field]);
        btn.onclick = () => { keyRebind = { field, btn }; btn.textContent = 'Nhấn phím…'; };
        row.append(span, btn);
        body.appendChild(row);
      }

      const actions = document.createElement('div');
      actions.className = 'menu-actions';
      const resetAll = document.createElement('button');
      resetAll.textContent = 'Đặt lại toàn bộ tiến trình 5 màn';
      resetAll.onclick = () => {
        if (!confirm('Xóa toàn bộ tiến trình 5 màn, sao và thành tích?')) return;
        save = { ...save, unlocked: 0, rooms: {}, bestScore: 0 };
        persistSave();
        loadLevel(0, true);
        $('panelDialog').close();
      };
      actions.append(resetAll);
      body.appendChild(actions);
    });
  }

  function wireUI() {
    if ($('headerLobby')) $('headerLobby').onclick = openLobby;
    if ($('headerStudioLink')) $('headerStudioLink').onclick = e => { e.preventDefault(); openStudio(); };
    if ($('studioButton')) $('studioButton').onclick = openStudio;
    if ($('exitButton')) $('exitButton').onclick = () => {
      try { sessionStorage.removeItem(SESSION_KEY); } catch {}
      Audio().update(false);
      location.href = 'index.html';
    };
    if ($('levelsButton')) $('levelsButton').onclick = openLevels;
    if ($('collectionButton')) $('collectionButton').onclick = openCollection;
    if ($('collectionQuickBtn')) $('collectionQuickBtn').onclick = openCollection;
    if ($('achButton')) $('achButton').onclick = openAchievements;
    if ($('settingsButton')) $('settingsButton').onclick = openSettings;
    if ($('closePanel')) $('closePanel').onclick = () => { keyRebind = null; $('panelDialog').close(); };
    if ($('panelDialog')) $('panelDialog').addEventListener('close', () => { keyRebind = null; });
    if ($('menuButton')) $('menuButton').onclick = openLobby;
    if ($('pauseButton')) $('pauseButton').onclick = () => {
      if (mode === 'playing') pauseGame();
      else if (mode === 'paused') resumeGame();
    };
    if ($('soundButton')) $('soundButton').onclick = () => {
      save.soundEnabled = !save.soundEnabled;
      Audio().init();
      Audio().setEnabled(save.soundEnabled);
      Audio().setVolume(save.volume);
      Audio().update(mode === 'playing');
      persistSave();
      syncHud();
    };
    if ($('continueButton')) $('continueButton').onclick = () => {
      if (mode === 'menu') startCountdownLevel(Math.min(save.unlocked, MarioLevels.definitions.length - 1));
      else if (mode === 'paused') resumeGame();
      else if (mode === 'lost') startCountdownLevel(levelIndex);
      else if (mode === 'won') startCountdownLevel(levelIndex + 1);
      else if (mode === 'allclear') startCountdownLevel(0);
      syncHud();
    };

    document.querySelectorAll('.touch-pad [data-act]').forEach(btn => {
      const act = btn.dataset.act;
      const set = val => {
        touchHeld[act] = val;
        if (val && act === 'jump') jumpBuffer = 0.12;
      };
      btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        try { btn.setPointerCapture(e.pointerId); } catch {}
        set(true);
      });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        btn.addEventListener(ev, () => set(false));
      }
    });

    window.addEventListener('keydown', e => {
      if (e.code === 'Escape' && !e.repeat && !$('panelDialog')?.open) {
        if (mode === 'playing') { e.preventDefault(); pauseGame(); }
        else if (mode === 'paused') { e.preventDefault(); resumeGame(); }
        return;
      }
      if (keyRebind) {
        e.preventDefault();
        if (e.code === 'Escape') { keyRebind.btn.textContent = keyLabel(save.keys[keyRebind.field]); keyRebind = null; return; }
        save.keys[keyRebind.field] = e.code;
        keyRebind.btn.textContent = keyLabel(e.code);
        keyRebind = null;
        persistSave();
        return;
      }
      if (e.target && e.target.closest && e.target.closest('input,textarea,select,dialog')) return;
      if (mode !== 'playing') return;

      const k = save.keys;
      const moveCodes = [k.left, k.right, k.jump, k.down, 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'];
      if (moveCodes.includes(e.code)) e.preventDefault();

      if (!pressed.has(e.code) && (e.code === k.jump || e.code === 'ArrowUp' || e.code === 'Space')) {
        jumpBuffer = 0.12;
      }
      pressed.add(e.code);
    });

    window.addEventListener('keyup', e => pressed.delete(e.code));
    window.addEventListener('blur', () => { pressed.clear(); pauseGame(); });
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
    }

    // Dev Performance Monitor toggle (F3 or button)
    const togglePerf = () => {
      perf.enabled = !perf.enabled;
      const box = $('perfOverlay');
      if (box) box.style.display = perf.enabled ? 'block' : 'none';
    };
    if ($('perfToggleBtn')) $('perfToggleBtn').onclick = togglePerf;
    window.addEventListener('keydown', e => {
      if (e.code === 'F3') { e.preventDefault(); togglePerf(); }
    });
    window.addEventListener('tet-ai-metrics', e => {
      if (e.detail) { perf.aiMs = e.detail.inferenceMs || 0; perf.aiHz = e.detail.hz || 0; }
    });

    // Google Teachable Machine 7-class pose input (supports both structured signal object & legacy string)
    window.addEventListener('tet-pose-state', e => {
      webcamActive = Boolean(e.detail && e.detail.active);
      if (!webcamActive) { poseCommand = ''; poseJumpLatched = false; }
    });
    window.addEventListener('tet-pose', e => {
      webcamActive = true;
      if (save.inputPriority === 'keyboard') return;
      const d = e.detail;
      const isObj = d && typeof d === 'object';
      const cmd = isObj ? (d.cmd || '') : String(d || '');
      const transitionTriggered = isObj ? Boolean(d.transitionTriggered) : (cmd === 'restart');

      // STRICT RULE (Class 7 — Chuyển màn / Chơi lại):
      // NEVER fires during active gameplay ('playing' or 'countdown')!
      // ONLY allowed on post-stage ('won'), Game Over ('lost'), or All-Clear/Summary ('allclear').
      if (transitionTriggered) {
        const now = Date.now();
        if (now - poseRestartCooldown >= 2500) {
          if (mode === 'won') {
            poseRestartCooldown = now;
            startCountdownLevel(levelIndex + 1);
          } else if (mode === 'lost') {
            poseRestartCooldown = now;
            if (window.MarioFlow) window.MarioFlow.closeAllModals();
            startCountdownLevel(levelIndex);
          } else if (mode === 'allclear') {
            poseRestartCooldown = now;
            if (window.MarioFlow) window.MarioFlow.closeAllModals();
            startCountdownLevel(0);
          }
        }
        poseCommand = '';
        return;
      }

      if (mode !== 'playing') return;
      if (cmd === 'a' || cmd === 'wa') { lastPoseDir = -1; lastPoseDirTime = elapsed; }
      else if (cmd === 'd' || cmd === 'wd') { lastPoseDir = 1; lastPoseDirTime = elapsed; }

      const isJump = cmd === 'w' || cmd === 'wa' || cmd === 'wd';
      const jumpEdge = isObj ? Boolean(d.jumpEdge) : (isJump && !poseJumpLatched);
      if (jumpEdge) {
        jumpBuffer = 0.18;
        poseJumpLatched = true;
      } else if (!isJump) {
        poseJumpLatched = false;
      }
      poseCommand = cmd;
    });
  }

  function resetAllProgress() {
    save = {
      version: 2,
      unlocked: 0,
      rooms: {},
      bestScore: 0,
      soundEnabled: save.soundEnabled,
      volume: save.volume,
      inputPriority: save.inputPriority,
      inertiaJump: save.inertiaJump,
      keys: { ...save.keys }
    };
    persistSave();
    try {
      localStorage.removeItem('tet-mario-personal-history-v1');
      localStorage.removeItem('tet-tournament-active-run-v1');
      localStorage.removeItem('tet-tournament-queue-v1');
      if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem('tet-mario-session-v1');
    } catch {}
    if (window.MarioFlow) window.MarioFlow.startNewSession();
    loadLevel(0, false);
    openLobby();
  }

  const hook = {
    loadLevel,
    startCountdownLevel,
    resetAllProgress,
    loadRoom: loadLevel,
    stepSimulation,
    getState: () => ({ levelIndex, level, player, cameraX, mode, time, score, starsTaken, save, countdownRemaining }),
    pauseGame, resumeGame, restoreSession, openLobby,
    press: (code, down) => {
      if (mode === 'countdown') return;
      if (down) {
        pressed.add(code);
        if (code === save.keys.jump || code === 'ArrowUp' || code === 'Space') jumpBuffer = 0.12;
      } else pressed.delete(code);
    }
  };
  window.TetMarioGame = hook;
  window.TetPuzzleGame = hook;

  if (canvas && ctx && typeof MarioLevels !== 'undefined') {
    wireUI();
    if (typeof location !== 'undefined') {
      const params = new URLSearchParams(location.search);
      if (params.get('newrun') === '1' && window.MarioFlow) window.MarioFlow.startNewSession();
      if (params.get('resume') === '1' && restoreSession()) {}
      else if (params.get('start') === '1') startCountdownLevel(0);
      else {
        loadLevel(Math.min(save.unlocked, MarioLevels.definitions.length - 1), false);
        openLobby();
      }
    } else loadLevel(0, false);
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(frame);
  }
})();
