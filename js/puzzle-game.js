(() => {
  'use strict';

  const SAVE_KEY = 'tet-puzzle-save-v1';
  const ACTIVE_ELEMENT_KEY = 'tet-puzzle-active-element';
  const SESSION_KEY = 'tet-puzzle-session-v3';
  const STEP = 1 / 60;
  const PW = 28;
  const PH = 46;

  const DEFAULT_KEYS = {
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    down: 'KeyS'
  };

  const ACHIEVEMENTS = [
    { id: 'first_clear', title: 'Khai Xuân Mở Cổng', desc: 'Hoàn thành ván chơi đầu tiên.', check: s => s.completedCount >= 1 },
    { id: 'world2', title: 'Thám Hiểm Hang Đèn', desc: 'Hoàn thành Ván 2 — Hang Động Ngọc Xuân.', check: s => s.worldDone(1) },
    { id: 'world3', title: 'Vượt Rừng Mai', desc: 'Hoàn thành Ván 3 — Rừng Mai Bí Ẩn.', check: s => s.worldDone(2) },
    { id: 'world4', title: 'Chinh Phục Núi Dê', desc: 'Hoàn thành Ván 4 — Núi Dê Đại Náo.', check: s => s.worldDone(3) },
    { id: 'world5', title: 'Vua Xuân Vàng 2027', desc: 'Hoàn thành trọn bộ 5 ván chơi.', check: s => s.completedCount >= 5 },
    { id: 'gem_hunter', title: 'Người Gom Sao', desc: 'Thu thập tổng cộng từ 10 sao trở lên.', check: s => s.totalGems >= 10 },
    { id: 'perfect_stars', title: 'Đại Cát 15 Sao', desc: 'Đạt trọn vẹn 15/15 sao qua 5 ván.', check: s => s.totalGems >= 15 },
    { id: 'speedrun', title: 'Nhanh Như Pháo Nổ', desc: 'Hoàn thành một ván dưới 25 giây.', check: s => s.bestAnyTime > 0 && s.bestAnyTime < 25 }
  ];

  const $ = id => document.getElementById(id);
  const canvas = $('puzzleCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  const Audio = () => (typeof window !== 'undefined' && window.TetAudio) || {
    init() { return false; },
    setEnabled() {},
    setVolume() {},
    play() { return false; },
    update() {}
  };

  function readActiveElement() {
    try {
      if (typeof location !== 'undefined') {
        const q = new URLSearchParams(location.search).get('element');
        if (q === 'fire' || q === 'water') {
          localStorage.setItem(ACTIVE_ELEMENT_KEY, q);
          return q;
        }
      }
      const saved = localStorage.getItem(ACTIVE_ELEMENT_KEY);
      if (saved === 'water' || saved === 'fire') return saved;
    } catch {}
    return 'fire';
  }

  let activeElement = readActiveElement();

  function elementLabel(el) {
    return el === 'water' ? 'Bé Nước' : 'Bé Lửa';
  }

  function loadSave() {
    const base = {
      unlocked: 0,
      rooms: {},
      soundEnabled: true,
      volume: 0.55,
      keys: { ...DEFAULT_KEYS }
    };
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      const maxUnlocked = typeof TetLevels !== 'undefined' ? TetLevels.rooms.length - 1 : 4;
      const rawUnlocked = Number(parsed.unlocked);
      const safeUnlocked = Number.isFinite(rawUnlocked) ? Math.max(0, Math.min(maxUnlocked, Math.floor(rawUnlocked))) : 0;
      const rawVol = Number(parsed.volume);
      const safeVol = Number.isFinite(rawVol) ? Math.max(0, Math.min(1, rawVol)) : base.volume;
      return {
        ...base,
        unlocked: safeUnlocked,
        soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : base.soundEnabled,
        volume: safeVol,
        rooms: parsed.rooms && typeof parsed.rooms === 'object' && !Array.isArray(parsed.rooms) ? parsed.rooms : {},
        keys: Object.fromEntries(Object.entries(DEFAULT_KEYS).map(([key, value]) => [key, typeof parsed.keys?.[key] === 'string' && parsed.keys[key] ? parsed.keys[key] : value]))
      };
    } catch {
      return base;
    }
  }

  let save = loadSave();

  function persistSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
  }

  function loadSprites() {
    const out = { fire: null, water: null };
    for (const type of ['fire', 'water']) {
      try {
        const raw = localStorage.getItem('tet-puzzle-' + type);
        const data = raw ? JSON.parse(raw) : null;
        if (data?.frames && typeof Image === 'function') {
          out[type] = {};
          for (const [name, src] of Object.entries(data.frames)) {
            if (typeof src !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/i.test(src)) continue;
            const img = new Image();
            img.src = src;
            out[type][name] = img;
          }
        }
      } catch {}
    }
    return out;
  }

  let sprites = loadSprites();

  // Game state (single chosen character)
  let roomIndex = 0;
  let room = null;
  let players = [];
  let mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'won' | 'lost' | 'allclear'
  let time = 0;
  let gemCount = 0;
  let gateOpen = false;
  let gateOffset = 0;
  let liftDir = -1;
  let acc = 0;
  let lastTs = 0;
  let elapsed = 0;
  let keyRebind = null;

  // Teachable Machine Pose inertia state (0.4s diagonal jump)
  const pressed = new Set();
  let poseCommand = '';
  let lastPoseDir = 0;
  let lastPoseDirTime = -10;
  let jumpJustPressed = false;
  const touchHeld = { left: false, right: false, jump: false, down: false };
  const particles = [];

  function pauseGame() {
    if (mode !== 'playing') return;
    mode = 'paused';
    pressed.clear();
    jumpJustPressed = false;
    for (const key of Object.keys(touchHeld)) touchHeld[key] = false;
    Audio().update(false);
    showOverlay('Sảnh chờ', `Trò chơi đang tạm dừng (${elementLabel(activeElement)}). Bạn có thể đổi nhân vật ở Xưởng rồi quay lại.`, true);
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
    if (mode === 'playing') { pauseGame(); return; }
    mode = 'menu';
    Audio().update(false);
    const nextNum = Math.min(save.unlocked, TetLevels.rooms.length - 1) + 1;
    showOverlay(
      'Lửa Nước Đại Náo Năm Dê',
      `Nhân vật đang chọn: ${elementLabel(activeElement)}. Vượt 5 ván du xuân bằng bàn phím hoặc cử chỉ webcam Google Teachable Machine!`,
      true,
      save.unlocked > 0 ? `Tiếp tục Ván ${nextNum}` : 'Bắt đầu Ván 1'
    );
    syncHud();
  }

  function openStudio() {
    if (mode === 'playing') pauseGame();
    if (mode !== 'paused' && mode !== 'menu') mode = 'menu';
    try {
      if (mode === 'paused' && room && players.length === 1) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({ activeElement, roomIndex, room, players, time, gemCount, gateOpen, gateOffset, liftDir }));
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
      location.href = 'studio.html?return=game&mode=edit';
    } catch {
      if ($('menuText')) $('menuText').textContent = 'Không thể lưu phiên chơi trong trình duyệt này.';
    }
  }

  function restoreSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return false;
      const s = JSON.parse(raw);
      if (!s || !TetLevels.rooms[s.roomIndex] || !s.room || !Array.isArray(s.room.platforms) || !Array.isArray(s.room.hazards) || !Array.isArray(s.room.switches) || !Array.isArray(s.room.gems) || !s.room.lift || !s.room.gate || !s.room.exits || !Array.isArray(s.players) || s.players.length !== 1) return false;
      sessionStorage.removeItem(SESSION_KEY);
      // If the player switched character in Studio (Fire <-> Water), start fresh with the new chosen character!
      const currentEl = readActiveElement();
      if (s.activeElement && s.activeElement !== currentEl) {
        activeElement = currentEl;
        loadRoom(s.roomIndex, false);
        mode = 'paused';
        showOverlay('Đã đổi nhân vật!', `Bạn vừa chọn ${elementLabel(activeElement)} trong Xưởng. Sẵn sàng chinh phục Ván ${s.roomIndex + 1}!`, true, 'Bắt đầu chơi');
        return true;
      }
      ({ roomIndex, room, players, time, gemCount, gateOpen, gateOffset, liftDir } = s);
      activeElement = currentEl;
      mode = 'paused';
      showOverlay('Sảnh chờ', `Nhân vật ${elementLabel(activeElement)} đã cập nhật. Tiếp tục ván chơi khi sẵn sàng.`, true);
      syncHud();
      return true;
    } catch { return false; }
  }

  function spawnParticles(x, y, color, count, speed = 120) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.35 + Math.random() * 0.75) * speed;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        r: 2.5 + Math.random() * 3.5,
        color,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9
      });
    }
  }

  function makePlayers(L, element) {
    return [
      { element, x: 64, y: L.floor - PH, w: PW, h: PH, vx: 0, vy: 0, grounded: true, face: 1, done: false }
    ];
  }

  function loadRoom(index, startPlaying = true, forcedElement) {
    if (forcedElement === 'fire' || forcedElement === 'water') activeElement = forcedElement;
    else activeElement = readActiveElement();
    const safeIdx = Math.max(0, Math.min(TetLevels.rooms.length - 1, index));
    roomIndex = safeIdx;
    room = TetLevels.build(TetLevels.rooms[roomIndex], roomIndex, activeElement);
    players = makePlayers(room, activeElement);
    time = 0;
    gemCount = 0;
    gateOpen = false;
    gateOffset = 0;
    liftDir = -1;
    acc = 0;
    pressed.clear();
    poseCommand = '';
    lastPoseDir = 0;
    jumpJustPressed = false;
    if (startPlaying) {
      mode = 'playing';
      hideOverlay();
      Audio().init();
      Audio().setEnabled(save.soundEnabled);
      Audio().setVolume(save.volume);
      Audio().update(true);
      Audio().play('level');
    }
    syncHud();
  }

  function renderLobbySummary() {
    const el = $('lobbySummary');
    if (!el || typeof TetJourney === 'undefined') return;
    const stars = TetJourney.totalStars(save.rooms);
    const seals = TetJourney.earnedSeals(save.rooms).filter(s => s.unlocked).length;
    el.innerHTML = `<span class="summary-pill">${activeElement === 'fire' ? '🔥' : '💧'} ${elementLabel(activeElement)}</span><span class="summary-pill">★ ${stars}/${TetJourney.MAX_STARS} Sao</span><span class="summary-pill">🏵 ${seals}/5 Ấn Khai Xuân</span>`;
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
        $('rewardStars').textContent = '★'.repeat(gemCount) + '☆'.repeat(3 - gemCount);
        $('rewardLetter').textContent = TetJourney.reward(roomIndex);
        $('rewardMessage').textContent = 'Lời chúc 2027 · ' + TetJourney.collectedGreeting(save.rooms);
        const extra = $('rewardExtra');
        if (extra) {
          const totalS = TetJourney.totalStars(save.rooms);
          const sealName = TetJourney.worlds[roomIndex] ? TetJourney.worlds[roomIndex].seal : '';
          extra.textContent = `Tổng sao: ${totalS}/${TetJourney.MAX_STARS} ★` + (sealName ? ` · Đã mở ${sealName}!` : '');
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

  function formatClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function syncHud() {
    if (!room) return;
    const worldName = TetLevels.worlds[room.world] || '';
    const rl = $('roomLabel');
    if (rl) rl.textContent = `${worldName} · ${roomIndex + 1}/${TetLevels.rooms.length}`;
    const gl = $('gemLabel');
    if (gl) gl.textContent = `★ ${gemCount}/${room.gems.length}`;
    const tsl = $('totalStarLabel');
    if (tsl && typeof TetJourney !== 'undefined') tsl.textContent = `Tổng ${TetJourney.totalStars(save.rooms)}/${TetJourney.MAX_STARS} ★`;
    const cl = $('clockLabel');
    if (cl) cl.textContent = formatClock(time);
    const al = $('actorLabel');
    if (al) al.textContent = `1 Người · ${elementLabel(activeElement)}`;
    const pl = $('padLabel');
    if (pl) pl.textContent = elementLabel(activeElement);
    const sb = $('soundButton');
    if (sb) sb.textContent = save.soundEnabled ? '♪ Bật' : '♪ Tắt';
    const pb = $('pauseButton');
    if (pb) pb.textContent = mode === 'paused' ? 'Tiếp tục' : 'Tạm dừng';
  }

  function keyLabel(code) {
    return String(code || '')
      .replace(/^Key/, '')
      .replace(/^Arrow/, '')
      .replace('Left', '←')
      .replace('Right', '→')
      .replace('Up', '↑')
      .replace('Down', '↓');
  }

  function getStats() {
    const totalGems = typeof TetJourney !== 'undefined' ? TetJourney.totalStars(save.rooms) : 0;
    let completedCount = 0;
    let bestAnyTime = 0;
    for (let i = 0; i < TetLevels.rooms.length; i++) {
      const r = save.rooms[i];
      if (r && r.done) {
        completedCount++;
        if (r.time > 0 && (bestAnyTime === 0 || r.time < bestAnyTime)) bestAnyTime = r.time;
      }
    }
    const worldDone = w => Boolean(save.rooms[w] && save.rooms[w].done);
    return { completedCount, totalGems, bestAnyTime, worldDone, raw: save };
  }

  function readInput() {
    const k = save.keys;
    const jump = jumpJustPressed || touchHeld.jump;
    jumpJustPressed = false;
    // Direct directional jumps (Nhay_Trai -> 'wa', Nhay_Phai -> 'wd') + 0.4s inertia fallback for Nhay_Thang ('w')
    const poseJumpInertia = poseCommand === 'w' && (elapsed - lastPoseDirTime) <= 0.4 ? lastPoseDir : 0;
    return {
      left: pressed.has(k.left) || pressed.has('ArrowLeft') || touchHeld.left || poseCommand === 'a' || poseCommand === 'wa' || poseJumpInertia === -1,
      right: pressed.has(k.right) || pressed.has('ArrowRight') || touchHeld.right || poseCommand === 'd' || poseCommand === 'wd' || poseJumpInertia === 1,
      down: pressed.has(k.down) || pressed.has('ArrowDown') || touchHeld.down || poseCommand === 's',
      jump
    };
  }

  function buildSolids() {
    const solids = [
      { x: -32, y: 0, w: 32, h: room.height },
      { x: room.width, y: 0, w: 32, h: room.height },
      { x: 0, y: -32, w: room.width, h: 32 },
      { x: 0, y: room.floor, w: room.width, h: room.height - room.floor }
    ];
    for (const p of room.platforms) solids.push(p);
    solids.push(room.lift);
    if (!gateOpen || gateOffset < room.gate.h - 24) {
      solids.push({
        x: room.gate.x,
        y: room.gate.y - gateOffset,
        w: room.gate.w,
        h: room.gate.h
      });
    }
    return solids;
  }

  function stepSimulation(dt) {
    if (mode !== 'playing' || !room) return;

    time += dt;

    // Move elevator smoothly between top and bottom
    const liftSpeed = 76;
    const prevY = room.lift.y;
    room.lift.y += liftDir * liftSpeed * dt;
    if (room.lift.y <= room.lift.top) {
      room.lift.y = room.lift.top;
      liftDir = 1;
    } else if (room.lift.y >= room.lift.bottom) {
      room.lift.y = room.lift.bottom;
      liftDir = -1;
    }
    room.lift.dx = 0;
    room.lift.dy = (room.lift.y - prevY) / dt;

    // Animate gate opening
    if (gateOpen && gateOffset < room.gate.h) {
      gateOffset = Math.min(room.gate.h, gateOffset + 280 * dt);
    }

    const solids = buildSolids();
    const p = players[0];
    if (!p) return;

    const input = readInput();
    const wasGrounded = p.grounded;
    TetPhysics.stepBody(p, input, solids, dt);

    if (wasGrounded && !p.grounded && p.vy < 0) {
      Audio().play('jump');
      spawnParticles(p.x + p.w / 2, p.y + p.h, p.element === 'fire' ? '#ff9b42' : '#5ce1e6', 5, 70);
    }
    if (p.vx > 5) p.face = 1;
    else if (p.vx < -5) p.face = -1;

    if (p.y + p.h > room.floor + 2) {
      p.y = room.floor - p.h;
      p.vy = 0;
      p.grounded = true;
    }

    // Hazards (Fire safe on 'f', Water safe on 'w', both lose on opposite pool or 'm' mud)
    for (const h of room.hazards) {
      const hitH = TetPhysics.overlapX(p, h) && p.y + p.h >= h.y - 2 && p.y <= h.y + h.h;
      if (hitH) {
        const deadly = h.kind === 'm' || h.kind !== p.element[0];
        if (deadly) {
          mode = 'lost';
          Audio().update(false);
          Audio().play('death');
          spawnParticles(p.x + p.w / 2, p.y + p.h / 2, h.kind === 'm' ? '#8b6f4e' : (h.kind === 'f' ? '#ff5722' : '#38bdf8'), 18, 160);
          const reason = h.kind === 'm' ? 'Chạm hố bùn!' : (h.kind === 'f' ? 'Bé Nước chạm dung nham!' : 'Bé Lửa chạm hồ nước!');
          showOverlay('Ôi không! Thử lại nhé', reason, true, 'Chơi lại ván này');
          syncHud();
          return;
        }
      }
    }

    // Collect stars
    for (const g of room.gems) {
      if (g.taken) continue;
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2;
      if (Math.hypot(cx - g.x, cy - g.y) < 30) {
        g.taken = true;
        gemCount++;
        Audio().play('gem');
        spawnParticles(g.x, g.y, p.element === 'fire' ? '#ff6b4a' : '#4dd8f0', 10, 110);
      }
    }

    // Switches (adapted to active character's element)
    for (const sw of room.switches) {
      if (sw.element !== p.element) continue;
      const cx = p.x + p.w / 2;
      const bottom = p.y + p.h;
      const near = Math.abs(cx - sw.x) < 32 && Math.abs(bottom - sw.y) < 30;
      if (near && !sw.on) {
        sw.on = true;
        Audio().play('switch');
        spawnParticles(sw.x, sw.y - 10, sw.element === 'fire' ? '#ffb74d' : '#67e8f9', 8, 80);
      }
    }

    // Unlock gate when all switches are ON
    if (!gateOpen && room.switches.every(s => s.on)) {
      gateOpen = true;
      Audio().play('gate');
      spawnParticles(room.gate.x + 8, room.floor - 100, '#ffd477', 20, 150);
    }

    // Exit check (single active character reaches their element exit door)
    const exitX = room.exits[p.element];
    p.done = gateOpen && Math.abs((p.x + p.w / 2) - exitX) < 34 && Math.abs((p.y + p.h) - room.floor) < 12;

    if (p.done) {
      const prev = save.rooms[roomIndex] || { done: false, gems: 0, time: 0 };
      const prevStars = TetJourney.roomStars(prev);
      save.rooms[roomIndex] = {
        done: true,
        gems: Math.max(prev.gems || 0, gemCount),
        stars: Math.max(prevStars, TetJourney.starRating(gemCount)),
        time: prev.time > 0 ? Math.min(prev.time, time) : time
      };
      if (roomIndex + 1 > save.unlocked && roomIndex + 1 < TetLevels.rooms.length) {
        save.unlocked = roomIndex + 1;
      }
      persistSave();

      Audio().update(false);
      Audio().play('win');
      spawnParticles(exitX, room.floor - 110, '#ffd477', 30, 220);

      if (roomIndex + 1 >= TetLevels.rooms.length) {
        mode = 'allclear';
        showOverlay(
          'Đại thắng năm Dê 2027!',
          `Hoàn thành trọn bộ 5 ván cùng ${elementLabel(activeElement)} · ${TetJourney.starRating(gemCount)}/3 sao · Thời gian ${formatClock(time)}`,
          true,
          'Chơi lại từ Ván 1'
        );
      } else {
        mode = 'won';
        showOverlay(
          `Qua Ván ${roomIndex + 1}: ${room.name}!`,
          `${'★'.repeat(gemCount)}${'☆'.repeat(3 - gemCount)} · Nhận chữ ${TetJourney.reward(roomIndex)} · Thời gian ${formatClock(time)}`,
          true,
          `Sang Ván ${roomIndex + 2}`
        );
      }
      syncHud();
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      pt.vy += 260 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }

  function drawBackground(L) {
    const g = ctx.createLinearGradient(0, 0, 0, L.height);
    g.addColorStop(0, '#1f1c2e');
    g.addColorStop(0.55, '#2b2438');
    g.addColorStop(1, '#1a1626');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, L.width, L.height);

    ctx.strokeStyle = 'rgba(255, 220, 150, 0.045)';
    ctx.lineWidth = 1;
    for (let y = 0; y < L.floor; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(L.width, y);
      ctx.stroke();
      const shift = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = shift; x < L.width; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 32);
        ctx.stroke();
      }
    }

    for (let x = 110; x < 1060; x += 220) {
      const sway = Math.sin(elapsed * 1.4 + x * 0.02) * 3;
      ctx.strokeStyle = 'rgba(229,169,16,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + sway, 46);
      ctx.stroke();
      ctx.fillStyle = '#c8232c';
      ctx.beginPath();
      ctx.ellipse(x + sway, 62, 13, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd477';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(x + sway, 62, 6, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawCharacter(p) {
    const frames = sprites[p.element];
    const img = frames && frames[!p.grounded ? 'jump' : Math.abs(p.vx) > 5 ? 'run' : 'idle'];
    const fire = p.element === 'fire';
    const cx = p.x + p.w / 2;
    const bottom = p.y + p.h;
    ctx.save();
    ctx.translate(cx, bottom);

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(p.face, 1);
    if (p.crouching) ctx.scale(1, 0.75);

    const action = !p.grounded ? 'jump' : Math.abs(p.vx) > 5 ? 'run' : 'idle';
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -22, -PH - 8, 44, PH + 10);
    } else if (typeof TetScene !== 'undefined' && TetScene.actor(ctx, p.element, action, elapsed)) {
      // Playground sprite sheets provide the default elemental character.
    } else {
      const bob = p.grounded && Math.abs(p.vx) > 5 ? Math.sin(elapsed * 16) * 2 : 0;
      ctx.translate(0, bob);
      ctx.fillStyle = '#2a1d17';
      ctx.fillRect(-8, -14, 6, 13);
      ctx.fillRect(2, -14, 6, 13);
      ctx.fillStyle = fire ? '#e03a26' : '#16949e';
      ctx.beginPath();
      ctx.roundRect(-11, -30, 22, 18, 6);
      ctx.fill();
      ctx.fillStyle = '#f7c191';
      ctx.beginPath();
      ctx.arc(0, -36, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fire ? '#ff7b1c' : '#3ed5de';
      ctx.beginPath();
      if (fire) {
        ctx.moveTo(-12, -39); ctx.lineTo(-9, -51); ctx.lineTo(-2, -46);
        ctx.lineTo(2, -56); ctx.lineTo(8, -46); ctx.lineTo(12, -39);
      } else {
        ctx.arc(0, -43, 10, Math.PI, 0);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2a1d17';
      ctx.beginPath();
      ctx.arc(-4, -36, 2, 0, Math.PI * 2);
      ctx.arc(5, -36, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function render() {
    if (!ctx || !room) return;
    const L = room;
    if (typeof TetScene === 'undefined' || !TetScene.background(ctx, L.width, L.height, elapsed)) drawBackground(L);

    // Floor
    if (typeof TetScene === 'undefined' || !TetScene.platform(ctx, { x: 0, y: L.floor, w: L.width, h: L.height - L.floor })) {
      ctx.fillStyle = '#4e3528';
      ctx.fillRect(0, L.floor, L.width, L.height - L.floor);
      ctx.fillStyle = '#73503d';
      ctx.fillRect(0, L.floor, L.width, 8);
    }

    // Platforms
    for (const p of L.platforms) {
      if (typeof TetScene !== 'undefined' && TetScene.platform(ctx, p)) continue;
      ctx.fillStyle = '#5c4132';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#d99c4e';
      ctx.fillRect(p.x, p.y, p.w, 3);
    }

    // Moving lift
    ctx.fillStyle = '#b45309';
    if (typeof TetScene === 'undefined' || !TetScene.lift(ctx, L.lift)) ctx.fillRect(L.lift.x, L.lift.y, L.lift.w, L.lift.h);
    ctx.strokeStyle = '#ffd477';
    ctx.lineWidth = 2;
    ctx.strokeRect(L.lift.x, L.lift.y, L.lift.w, L.lift.h);
    ctx.strokeStyle = 'rgba(255,212,119,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(L.lift.x + L.lift.w / 2, L.lift.top);
    ctx.lineTo(L.lift.x + L.lift.w / 2, L.lift.y);
    ctx.stroke();

    // Hazards
    for (const h of L.hazards) {
      const col = h.kind === 'f' ? '#ef4444' : h.kind === 'w' ? '#06b6d4' : '#78563a';
      ctx.fillStyle = col;
      ctx.fillRect(h.x, h.y, h.w, h.h + 4);
      ctx.fillStyle = h.kind === 'f' ? '#fde047' : h.kind === 'w' ? '#a5f3fc' : '#a18061';
      for (let wx = h.x + 6; wx < h.x + h.w - 6; wx += 18) {
        const wy = h.y + Math.sin(elapsed * 5 + wx * 0.2) * 2;
        ctx.fillRect(wx, wy, 10, 3);
      }
    }

    // Gate
    const gy = L.gate.y - gateOffset;
    if (gy + L.gate.h > 0) {
      ctx.fillStyle = gateOpen ? 'rgba(255,212,119,0.4)' : '#991b1b';
      ctx.fillRect(L.gate.x, gy, L.gate.w, L.gate.h);
      ctx.strokeStyle = '#ffd477';
      ctx.lineWidth = 2;
      ctx.strokeRect(L.gate.x, gy, L.gate.w, L.gate.h);
      if (typeof TetScene !== 'undefined') TetScene.gate(ctx, L.gate.x, gy + L.gate.h);
    }

    // Single Exit Door matching chosen character's element
    const exitX = L.exits[activeElement];
    if (typeof TetScene === 'undefined' || !TetScene.exit(ctx, activeElement, exitX, L.floor, elapsed)) {
      ctx.fillStyle = activeElement === 'fire' ? '#7f1d1d' : '#134e4a';
      ctx.strokeStyle = gateOpen ? '#ffd477' : '#9ca3af';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(exitX - 26, L.floor - 78, 52, 78, [26, 26, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff2d8';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(activeElement === 'fire' ? 'LỬA' : 'NƯỚC', exitX, L.floor - 42);
    }

    // Switches
    for (const sw of L.switches) {
      const col = sw.element === 'fire' ? '#ef4444' : '#22d3ee';
      if (sw.kind === 'plate') {
        ctx.fillStyle = sw.on ? '#facc15' : col;
        ctx.fillRect(sw.x - 18, sw.y - (sw.on ? 3 : 8), 36, sw.on ? 3 : 8);
      } else {
        ctx.fillStyle = '#6b5344';
        ctx.fillRect(sw.x - 14, sw.y - 6, 28, 6);
        ctx.strokeStyle = sw.on ? '#facc15' : col;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y - 6);
        ctx.lineTo(sw.x + (sw.on ? 12 : -12), sw.y - 26);
        ctx.stroke();
        ctx.fillStyle = sw.on ? '#facc15' : col;
        ctx.beginPath();
        ctx.arc(sw.x + (sw.on ? 12 : -12), sw.y - 26, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Stars
    for (const g of L.gems) {
      if (g.taken) continue;
      const by = g.y + Math.sin(elapsed * 4 + g.x * 0.05) * 4;
      ctx.fillStyle = '#ffd477';
      ctx.strokeStyle = '#fff7e6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 5.5 : 12;
        const x = g.x + Math.cos(a) * r, y = by + Math.sin(a) * r;
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Single chosen player
    players.forEach(drawCharacter);

    // Particles
    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (mode === 'playing') syncHud();
  }

  function frame(ts) {
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
    lastTs = ts;
    elapsed += dt;
    if (mode === 'playing') {
      acc += dt;
      while (acc >= STEP) {
        stepSimulation(STEP);
        acc -= STEP;
      }
    }
    updateParticles(dt);
    render();
    requestAnimationFrame(frame);
  }

  // Panels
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
    openPanel('Chọn 5 ván hành trình', body => {
      const summary = document.createElement('p');
      summary.textContent = `Nhân vật: ${elementLabel(activeElement)} · Tổng sao: ${TetJourney.totalStars(save.rooms)}/${TetJourney.MAX_STARS} ★`;
      body.appendChild(summary);
      const grid = document.createElement('div');
      grid.className = 'world-list';
      TetLevels.rooms.forEach((row, idx) => {
        const info = save.rooms[idx];
        const unlocked = idx <= save.unlocked || Boolean(info && info.done);
        const btn = document.createElement('button');
        btn.disabled = !unlocked;
        const stars = TetJourney.roomStars(info);
        btn.textContent = `Ván ${idx + 1}: ${row[0]} (${TetLevels.worlds[idx]}) ${info?.done ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : ''}`;
        btn.onclick = () => {
          $('panelDialog').close();
          loadRoom(idx, true);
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
      s1.innerHTML = `<h3>Lời chúc 5 ván (${TetJourney.collectedCount(save.rooms)}/5)</h3>`;
      const board = document.createElement('div');
      board.className = 'char-board';
      TetJourney.greetingChars.forEach((word, idx) => {
        const tile = document.createElement('span');
        const ok = Boolean(save.rooms[idx] && save.rooms[idx].done);
        tile.className = 'char-tile' + (ok ? ' is-unlocked' : '');
        tile.textContent = ok ? word : `Ván ${idx + 1}`;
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
      s3.innerHTML = `<h3>Mốc Mở Khóa Phụ Kiện (${totalS}/${TetJourney.MAX_STARS} ★)</h3>`;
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
    openPanel('Thành tích', body => {
      const sum = document.createElement('p');
      sum.textContent = `Đã hoàn thành: ${stats.completedCount}/5 ván · Tổng sao: ${stats.totalGems}/${TetJourney.MAX_STARS} ★`;
      body.appendChild(sum);
      for (const a of ACHIEVEMENTS) {
        const done = a.check(stats);
        const row = document.createElement('div');
        row.className = 'key-row';
        const left = document.createElement('div');
        left.innerHTML = `<strong>${done ? '✓ ' : '○ '}${a.title}</strong><br><small>${a.desc}</small>`;
        row.appendChild(left);
        body.appendChild(row);
      }
    });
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

      const keyEntries = [
        ['left', 'Đi sang trái (kèm phím ←)'],
        ['right', 'Đi sang phải (kèm phím →)'],
        ['jump', 'Nhảy (kèm phím ↑ / Space)'],
        ['down', 'Cúi / rơi nhanh (kèm phím ↓)']
      ];
      for (const [field, label] of keyEntries) {
        const row = document.createElement('div');
        row.className = 'key-row';
        const span = document.createElement('span');
        span.textContent = label;
        const btn = document.createElement('button');
        btn.textContent = keyLabel(save.keys[field]);
        btn.onclick = () => {
          keyRebind = { field, btn };
          btn.textContent = 'Nhấn phím…';
        };
        row.append(span, btn);
        body.appendChild(row);
      }

      const actions = document.createElement('div');
      actions.className = 'menu-actions';
      const clearChar = document.createElement('button');
      clearChar.textContent = 'Xóa ảnh nhân vật đã lưu';
      clearChar.onclick = () => {
        if (!confirm('Xóa nhân vật và ảnh mặt đã lưu trên trình duyệt?')) return;
        try {
          localStorage.removeItem('tet-puzzle-fire');
          localStorage.removeItem('tet-puzzle-water');
        } catch {}
        sprites = { fire: null, water: null };
        clearChar.textContent = 'Đã xóa ảnh nhân vật';
      };
      const resetAll = document.createElement('button');
      resetAll.textContent = 'Xóa tiến trình 5 ván';
      resetAll.onclick = () => {
        if (!confirm('Xóa toàn bộ tiến trình 5 ván chơi trên trình duyệt?')) return;
        save = { unlocked: 0, rooms: {}, soundEnabled: save.soundEnabled, volume: save.volume, keys: { ...DEFAULT_KEYS } };
        persistSave();
        loadRoom(0, true);
        $('panelDialog').close();
      };
      actions.append(clearChar, resetAll);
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
      if (mode === 'menu') {
        loadRoom(Math.min(save.unlocked, TetLevels.rooms.length - 1), true);
      } else if (mode === 'paused') {
        resumeGame();
      } else if (mode === 'lost') {
        loadRoom(roomIndex, true);
      } else if (mode === 'won') {
        loadRoom(roomIndex + 1, true);
      } else if (mode === 'allclear') {
        loadRoom(0, true);
      }
      syncHud();
    };

    document.querySelectorAll('.touch-pad [data-act]').forEach(btn => {
      const act = btn.dataset.act;
      const set = val => {
        touchHeld[act] = val;
        if (val && act === 'jump') jumpJustPressed = true;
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
        if (e.code === 'Escape') {
          keyRebind.btn.textContent = keyLabel(save.keys[keyRebind.field]);
          keyRebind = null;
          return;
        }
        if (Object.entries(save.keys).some(([field, code]) => field !== keyRebind.field && code === e.code)) {
          keyRebind.btn.textContent = 'Phím đã dùng';
          return;
        }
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

      if (!pressed.has(e.code)) {
        if (e.code === k.jump || e.code === 'ArrowUp' || e.code === 'Space') jumpJustPressed = true;
      }
      pressed.add(e.code);
    });

    window.addEventListener('keyup', e => pressed.delete(e.code));
    window.addEventListener('blur', () => {
      pressed.clear();
      pauseGame();
    });

    window.addEventListener('tet-pose', e => {
      if (mode !== 'playing') return;
      const cmd = e.detail || '';
      if (cmd === 'a' || cmd === 'wa') { lastPoseDir = -1; lastPoseDirTime = elapsed; }
      else if (cmd === 'd' || cmd === 'wd') { lastPoseDir = 1; lastPoseDirTime = elapsed; }
      const isJump = cmd === 'w' || cmd === 'wa' || cmd === 'wd';
      const wasJump = poseCommand === 'w' || poseCommand === 'wa' || poseCommand === 'wd';
      if (isJump && !wasJump) jumpJustPressed = true;
      poseCommand = cmd;
    });
  }

  // Minimal test hook
  window.TetPuzzleGame = {
    loadRoom,
    stepSimulation,
    getState: () => ({ activeElement, roomIndex, room, players, mode, time, gemCount, gateOpen, save }),
    pauseGame, resumeGame, restoreSession, openLobby,
    press: (code, down) => {
      if (down) {
        pressed.add(code);
        if (code === save.keys.jump || code === 'ArrowUp' || code === 'Space') jumpJustPressed = true;
      } else pressed.delete(code);
    }
  };

  if (canvas && ctx && typeof TetLevels !== 'undefined' && typeof TetPhysics !== 'undefined') {
    wireUI();
    if (typeof location !== 'undefined') {
      const params = new URLSearchParams(location.search);
      if (params.get('resume') === '1' && restoreSession()) {}
      else if (params.get('start') === '1') loadRoom(Math.min(save.unlocked, TetLevels.rooms.length - 1), true);
      else {
        loadRoom(Math.min(save.unlocked, TetLevels.rooms.length - 1), false);
        openLobby();
      }
    } else loadRoom(0, false);
    requestAnimationFrame(frame);
  }
})();
