(() => {
  'use strict';

  const SAVE_KEY = 'tet-puzzle-save-v1';
  const STEP = 1 / 60;
  const PW = 28;
  const PH = 46;

  const DEFAULT_KEYS = {
    fireLeft: 'KeyA',
    fireRight: 'KeyD',
    fireJump: 'KeyW',
    fireUse: 'KeyE',
    waterLeft: 'ArrowLeft',
    waterRight: 'ArrowRight',
    waterJump: 'ArrowUp',
    waterUse: 'Enter',
    swap: 'Tab'
  };

  const ACHIEVEMENTS = [
    { id: 'first_clear', title: 'Khai Xuân Mở Cổng', desc: 'Hoàn thành màn chơi đầu tiên.', check: s => s.completedCount >= 1 },
    { id: 'world1', title: 'Người Làng Tết', desc: 'Hoàn thành đủ 4 màn Thế giới 1.', check: s => s.worldDone(0) },
    { id: 'world2', title: 'Thám Hiểm Ngọc Xuân', desc: 'Hoàn thành đủ 4 màn Thế giới 2.', check: s => s.worldDone(1) },
    { id: 'world3', title: 'Vượt Rừng Mai', desc: 'Hoàn thành đủ 4 màn Thế giới 3.', check: s => s.worldDone(2) },
    { id: 'world4', title: 'Chinh Phục Núi Dê', desc: 'Hoàn thành đủ 4 màn Thế giới 4.', check: s => s.worldDone(3) },
    { id: 'world5', title: 'Vua Xuân Vàng 2027', desc: 'Hoàn thành toàn bộ 20 màn chơi.', check: s => s.completedCount >= 20 },
    { id: 'gem_hunter', title: 'Thợ Săn Kim Cương', desc: 'Thu thập tổng cộng từ 20 kim cương trở lên.', check: s => s.totalGems >= 20 },
    { id: 'speedrun', title: 'Nhanh Như Pháo Nổ', desc: 'Hoàn thành một màn dưới 25 giây.', check: s => s.bestAnyTime > 0 && s.bestAnyTime < 25 },
    { id: 'coop_win', title: 'Song Kiếm Hợp Bích', desc: 'Hoàn thành một màn ở chế độ hai người.', check: s => Boolean(s.raw.coopCleared) }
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

  function loadSave() {
    const base = {
      unlocked: 0,
      rooms: {},
      soundEnabled: true,
      volume: 0.55,
      coopCleared: false,
      keys: { ...DEFAULT_KEYS }
    };
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return {
        ...base,
        ...parsed,
        rooms: parsed && typeof parsed.rooms === 'object' && parsed.rooms ? parsed.rooms : {},
        keys: { ...DEFAULT_KEYS, ...(parsed && parsed.keys ? parsed.keys : {}) }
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
            if (typeof src !== 'string' || !src.startsWith('data:image/')) continue;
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

  // Game state
  let roomIndex = 0;
  let room = null;
  let players = [];
  let mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'won' | 'lost' | 'allclear'
  let coop = false;
  let active = 0; // 0 = fire, 1 = water
  let time = 0;
  let gemCount = 0;
  let gateOpen = false;
  let gateOffset = 0;
  let liftDir = -1;
  let acc = 0;
  let lastTs = 0;
  let elapsed = 0;
  let swapCooldown = 0;
  let keyRebind = null;

  const pressed = new Set();
  const useJustPressed = { fire: false, water: false };
  const jumpJustPressed = { fire: false, water: false };
  const touchHeld = {
    fire: { left: false, right: false, jump: false, use: false },
    water: { left: false, right: false, jump: false, use: false }
  };
  let aiCmd = '';
  const particles = [];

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

  function makePlayers(L) {
    return [
      { element: 'fire', x: 56, y: L.floor - PH, w: PW, h: PH, vx: 0, vy: 0, grounded: true, face: 1, done: false },
      { element: 'water', x: 108, y: L.floor - PH, w: PW, h: PH, vx: 0, vy: 0, grounded: true, face: 1, done: false }
    ];
  }

  function loadRoom(index, startPlaying = true) {
    const safeIdx = Math.max(0, Math.min(TetLevels.rooms.length - 1, index));
    roomIndex = safeIdx;
    room = TetLevels.build(TetLevels.rooms[roomIndex], roomIndex);
    players = makePlayers(room);
    time = 0;
    gemCount = 0;
    gateOpen = false;
    gateOffset = 0;
    liftDir = -1;
    active = 0;
    swapCooldown = 0;
    acc = 0;
    pressed.clear();
    useJustPressed.fire = false;
    useJustPressed.water = false;
    jumpJustPressed.fire = false;
    jumpJustPressed.water = false;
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
    syncTouchLayout();
  }

  function showOverlay(title, text, showContinue = false, continueLabel = 'Tiếp tục') {
    const ov = $('gameOverlay');
    if (ov) ov.classList.remove('hidden');
    if ($('menuTitle')) $('menuTitle').textContent = title;
    if ($('menuText')) $('menuText').textContent = text;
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
    if (gl) gl.textContent = `◆ ${gemCount}/${room.gems.length}`;
    const cl = $('clockLabel');
    if (cl) cl.textContent = formatClock(time);
    const al = $('actorLabel');
    if (al) al.textContent = coop ? '2 Người' : (active === 0 ? 'Bé Lửa' : 'Bé Nước');
    const sb = $('soundButton');
    if (sb) sb.textContent = save.soundEnabled ? '♪ Bật' : '♪ Tắt';
    const pb = $('pauseButton');
    if (pb) pb.textContent = mode === 'paused' ? 'Tiếp tục' : 'Tạm dừng';
  }

  function syncTouchLayout() {
    const waterPad = document.querySelector('[data-pad="water"]');
    const swapBtn = $('touchSwap');
    const padLabel = $('padLabel');
    if (waterPad) waterPad.classList.toggle('hidden', !coop);
    if (swapBtn) swapBtn.classList.toggle('hidden', coop);
    if (padLabel) padLabel.textContent = coop ? 'Bé Lửa' : (active === 0 ? 'Bé Lửa' : 'Bé Nước');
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
    let completedCount = 0;
    let totalGems = 0;
    let bestAnyTime = 0;
    for (let i = 0; i < TetLevels.rooms.length; i++) {
      const r = save.rooms[i];
      if (r && r.done) {
        completedCount++;
        totalGems += r.gems || 0;
        if (r.time > 0 && (bestAnyTime === 0 || r.time < bestAnyTime)) bestAnyTime = r.time;
      }
    }
    const worldDone = w => {
      for (let i = w * 4; i < w * 4 + 4; i++) {
        if (!save.rooms[i] || !save.rooms[i].done) return false;
      }
      return true;
    };
    return { completedCount, totalGems, bestAnyTime, worldDone, raw: save };
  }

  function toggleSwap() {
    if (mode !== 'playing' || coop || swapCooldown > 0) return;
    active = 1 - active;
    swapCooldown = 0.25;
    Audio().play('interact');
    syncHud();
    syncTouchLayout();
  }

  function readInput(idx) {
    const el = idx === 0 ? 'fire' : 'water';
    const k = save.keys;
    if (coop) {
      const left = pressed.has(idx === 0 ? k.fireLeft : k.waterLeft) || touchHeld[el].left;
      const right = pressed.has(idx === 0 ? k.fireRight : k.waterRight) || touchHeld[el].right;
      const jump = jumpJustPressed[el] || touchHeld[el].jump;
      const use = useJustPressed[el] || touchHeld[el].use;
      jumpJustPressed[el] = false;
      useJustPressed[el] = false;
      return { left, right, jump, use };
    }
    if (idx !== active) {
      return { left: false, right: false, jump: false, use: false };
    }
    const left = pressed.has(k.fireLeft) || pressed.has(k.waterLeft) || touchHeld.fire.left || aiCmd === 'a';
    const right = pressed.has(k.fireRight) || pressed.has(k.waterRight) || touchHeld.fire.right || aiCmd === 'd';
    const jump = jumpJustPressed.fire || jumpJustPressed.water || touchHeld.fire.jump || aiCmd === 'w';
    const use = useJustPressed.fire || useJustPressed.water || touchHeld.fire.use;
    jumpJustPressed.fire = false;
    jumpJustPressed.water = false;
    useJustPressed.fire = false;
    useJustPressed.water = false;
    return { left, right, jump, use };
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
    swapCooldown = Math.max(0, swapCooldown - dt);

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

    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      const input = readInput(i);
      const wasGrounded = p.grounded;
      const partner = players[1-i];
      const beforeX=p.x, beforeY=p.y;
      // The other player can serve as a temporary step when approached from above.
      const supports = p.y+p.h <= partner.y+1.5
        ? [...solids, {x:partner.x,y:partner.y,w:partner.w,h:partner.h,
            dx:partner.stepDx||0,dy:partner.stepDy||0}]
        : solids;
      TetPhysics.stepBody(p, input, supports, dt);
      p.stepDx=(p.x-beforeX)/dt;p.stepDy=(p.y-beforeY)/dt;
      if (wasGrounded && !p.grounded && p.vy < 0) {
        Audio().play('jump');
        spawnParticles(p.x + p.w / 2, p.y + p.h, p.element === 'fire' ? '#ff9b42' : '#5ce1e6', 5, 70);
      }
      if (p.vx > 5) p.face = 1;
      else if (p.vx < -5) p.face = -1;

      // Keep inside floor bounds safely
      if (p.y + p.h > room.floor + 2) {
        p.y = room.floor - p.h;
        p.vy = 0;
        p.grounded = true;
      }

      // Hazards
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
            showOverlay('Ôi không! Thử lại nhé', reason, true, 'Chơi lại màn');
            syncHud();
            return;
          }
        }
      }

      // Collect matching gems
      for (const g of room.gems) {
        if (g.taken) continue;
        if (g.kind !== p.element) continue;
        const cx = p.x + p.w / 2;
        const cy = p.y + p.h / 2;
        if (Math.hypot(cx - g.x, cy - g.y) < 30) {
          g.taken = true;
          gemCount++;
          Audio().play('gem');
          spawnParticles(g.x, g.y, g.kind === 'fire' ? '#ff6b4a' : '#4dd8f0', 10, 110);
        }
      }

      // Switches
      for (const sw of room.switches) {
        if (sw.element !== p.element) continue;
        const cx = p.x + p.w / 2;
        const bottom = p.y + p.h;
        const near = Math.abs(cx - sw.x) < 30 && Math.abs(bottom - sw.y) < 28;
        if (sw.kind === 'plate' && near && !sw.on) {
          sw.on = true;
          Audio().play('switch');
          spawnParticles(sw.x, sw.y - 6, sw.element === 'fire' ? '#ffb74d' : '#67e8f9', 8, 80);
        } else if (sw.kind === 'lever' && near && input.use) {
          sw.on = !sw.on;
          Audio().play('switch');
          spawnParticles(sw.x, sw.y - 14, sw.element === 'fire' ? '#ffb74d' : '#67e8f9', 8, 80);
        }
      }

      // Exit check
      const exitX = room.exits[p.element];
      p.done = gateOpen && Math.abs((p.x + p.w / 2) - exitX) < 32 && Math.abs((p.y + p.h) - room.floor) < 12;
    }

    // Unlock gate when all switches are ON
    if (!gateOpen && room.switches.every(s => s.on)) {
      gateOpen = true;
      Audio().play('gate');
      spawnParticles(room.gate.x + 8, room.floor - 100, '#ffd477', 20, 150);
    }

    // Win check
    if (players.every(p => p.done)) {
      const prev = save.rooms[roomIndex] || { done: false, gems: 0, time: 0 };
      save.rooms[roomIndex] = {
        done: true,
        gems: Math.max(prev.gems || 0, gemCount),
        time: prev.time > 0 ? Math.min(prev.time, time) : time
      };
      if (coop) save.coopCleared = true;
      if (roomIndex + 1 > save.unlocked && roomIndex + 1 < TetLevels.rooms.length) {
        save.unlocked = roomIndex + 1;
      }
      persistSave();

      Audio().update(false);
      Audio().play('win');
      spawnParticles(room.exits.fire, room.floor - 110, '#ffd477', 26, 220);
      spawnParticles(room.exits.water, room.floor - 110, '#7de3d5', 26, 220);

      if (roomIndex + 1 >= TetLevels.rooms.length) {
        mode = 'allclear';
        showOverlay(
          'Đại thắng năm Dê 2027!',
          `Bạn đã hoàn thành toàn bộ 20 màn trong ${formatClock(time)} · Thu thập ${gemCount}/${room.gems.length} kim cương.`,
          true,
          'Chơi lại từ đầu'
        );
      } else {
        mode = 'won';
        showOverlay(
          `Qua màn ${roomIndex + 1}: ${room.name}!`,
          `Thời gian: ${formatClock(time)} · Kim cương: ${gemCount}/${room.gems.length}`,
          true,
          `Sang màn ${roomIndex + 2}`
        );
      }
      syncHud();
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += 260 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function drawBackground(L) {
    const g = ctx.createLinearGradient(0, 0, 0, L.height);
    g.addColorStop(0, '#1f1c2e');
    g.addColorStop(0.55, '#2b2438');
    g.addColorStop(1, '#1a1626');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, L.width, L.height);

    // Subtle temple stone brick texture
    ctx.strokeStyle = 'rgba(255, 220, 150, 0.045)';
    ctx.lineWidth = 1;
    for (let y = 0; y < L.floor; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(L.width, y);
      ctx.stroke();
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = offset; x < L.width; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 32);
        ctx.stroke();
      }
    }

    // Swaying Tết lanterns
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

    // Subtle apricot blossom branch accents (top corners)
    ctx.fillStyle = '#facc15';
    for (const [bx, by] of [[38, 36], [62, 48], [48, 66], [1238, 38], [1214, 52]]) {
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c8232c';
      ctx.beginPath();
      ctx.arc(bx, by, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
    }
  }

  function drawCharacter(p, idx) {
    const frames = sprites[p.element];
    const img = frames && frames[!p.grounded ? 'jump' : Math.abs(p.vx) > 5 ? 'run' : 'idle'];
    const fire = p.element === 'fire';
    const cx = p.x + p.w / 2;
    const bottom = p.y + p.h;
    ctx.save();
    ctx.translate(cx, bottom);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Active pointer indicator in 1P mode
    if (!coop && idx === active && mode === 'playing') {
      ctx.fillStyle = '#ffd477';
      ctx.beginPath();
      ctx.moveTo(-6, -PH - 14 + Math.sin(elapsed * 6) * 2);
      ctx.lineTo(6, -PH - 14 + Math.sin(elapsed * 6) * 2);
      ctx.lineTo(0, -PH - 6 + Math.sin(elapsed * 6) * 2);
      ctx.closePath();
      ctx.fill();
    }

    ctx.scale(p.face, 1);

    const action=!p.grounded?'jump':Math.abs(p.vx)>5?'run':'idle';
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, -22, -PH - 8, 44, PH + 10);
    } else if (typeof TetScene!=='undefined' && TetScene.actor(ctx,p.element,action,elapsed)) {
      // Playground sprite sheets provide the default elemental characters.
    } else {
      const bob = p.grounded && Math.abs(p.vx) > 5 ? Math.sin(elapsed * 16) * 2 : 0;
      ctx.translate(0, bob);
      // Legs
      ctx.fillStyle = '#2a1d17';
      ctx.fillRect(-8, -14, 6, 13);
      ctx.fillRect(2, -14, 6, 13);
      // Body
      ctx.fillStyle = fire ? '#e03a26' : '#16949e';
      ctx.beginPath();
      ctx.roundRect(-11, -30, 22, 18, 6);
      ctx.fill();
      // Head
      ctx.fillStyle = '#f7c191';
      ctx.beginPath();
      ctx.arc(0, -36, 12, 0, Math.PI * 2);
      ctx.fill();
      // Elemental hair/crown
      ctx.fillStyle = fire ? '#ff7b1c' : '#3ed5de';
      ctx.beginPath();
      if (fire) {
        ctx.moveTo(-12, -39);
        ctx.lineTo(-9, -51);
        ctx.lineTo(-2, -46);
        ctx.lineTo(2, -56);
        ctx.lineTo(8, -46);
        ctx.lineTo(12, -39);
      } else {
        ctx.arc(0, -43, 10, Math.PI, 0);
      }
      ctx.closePath();
      ctx.fill();
      // Eyes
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
    if(typeof TetScene==='undefined'||!TetScene.background(ctx,L.width,L.height,elapsed))drawBackground(L);

    // Floor
    if(typeof TetScene==='undefined'||!TetScene.platform(ctx,{x:0,y:L.floor,w:L.width,h:L.height-L.floor})){
      ctx.fillStyle = '#4e3528';
      ctx.fillRect(0, L.floor, L.width, L.height - L.floor);
      ctx.fillStyle = '#73503d';
      ctx.fillRect(0, L.floor, L.width, 8);
    }

    // Platforms
    for (const p of L.platforms) {
      if(typeof TetScene!=='undefined'&&TetScene.platform(ctx,p))continue;
      ctx.fillStyle = '#5c4132';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = '#d99c4e';
      ctx.fillRect(p.x, p.y, p.w, 3);
    }

    // Moving lift
    ctx.fillStyle = '#b45309';
    if(typeof TetScene==='undefined'||!TetScene.lift(ctx,L.lift))ctx.fillRect(L.lift.x, L.lift.y, L.lift.w, L.lift.h);
    ctx.strokeStyle = '#ffd477';
    ctx.lineWidth = 2;
    ctx.strokeRect(L.lift.x, L.lift.y, L.lift.w, L.lift.h);
    // Lift rope guide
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
      // Shimmer wave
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
      if(typeof TetScene!=='undefined')TetScene.gate(ctx,L.gate.x,gy+L.gate.h);
    }

    // Exit doors
    for (const [el, x] of [['fire', L.exits.fire], ['water', L.exits.water]]) {
      if(typeof TetScene!=='undefined'&&TetScene.exit(ctx,el,x,L.floor,elapsed))continue;
      ctx.fillStyle = el === 'fire' ? '#7f1d1d' : '#134e4a';
      ctx.strokeStyle = gateOpen ? '#ffd477' : '#9ca3af';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x - 24, L.floor - 76, 48, 76, [24, 24, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff2d8';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(el === 'fire' ? 'LỬA' : 'NƯỚC', x, L.floor - 42);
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
        if (!sw.on) {
          ctx.fillStyle = '#fff2d8';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(sw.element === 'fire' ? 'E' : (coop ? '↵' : 'E'), sw.x, sw.y - 38);
        }
      }
    }

    // Gems
    for (const g of L.gems) {
      if (g.taken) continue;
      if(typeof TetScene!=='undefined'&&TetScene.gem(ctx,g.kind,g.x,g.y,elapsed))continue;
      const by = g.y + Math.sin(elapsed * 4 + g.x * 0.05) * 4;
      ctx.fillStyle = g.kind === 'fire' ? '#ff5733' : '#38bdf8';
      ctx.strokeStyle = '#fff7e6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(g.x, by - 11);
      ctx.lineTo(g.x + 10, by);
      ctx.lineTo(g.x, by + 11);
      ctx.lineTo(g.x - 10, by);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Players
    players.forEach((p, idx) => drawCharacter(p, idx));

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
    openPanel('Chọn thế giới & màn chơi', body => {
      TetLevels.worlds.forEach((wName, w) => {
        const h = document.createElement('h3');
        h.className = 'world-title';
        h.textContent = `Thế giới ${w + 1}: ${wName}`;
        body.appendChild(h);
        const grid = document.createElement('div');
        grid.className = 'world-list';
        for (let j = 0; j < 4; j++) {
          const idx = w * 4 + j;
          const info = save.rooms[idx];
          const unlocked = idx <= save.unlocked || Boolean(info && info.done);
          const btn = document.createElement('button');
          btn.disabled = !unlocked;
          btn.textContent = `${idx + 1}. ${TetLevels.rooms[idx][0]}${info && info.done ? ' ✓' : ''}`;
          btn.onclick = () => {
            $('panelDialog').close();
            loadRoom(idx, true);
          };
          grid.appendChild(btn);
        }
        body.appendChild(grid);
      });
    });
  }

  function openAchievements() {
    const stats = getStats();
    openPanel('Thành tích', body => {
      const sum = document.createElement('p');
      sum.textContent = `Đã hoàn thành: ${stats.completedCount}/20 màn · Tổng kim cương: ${stats.totalGems}`;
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
        ['fireLeft', 'Bé Lửa · Trái'],
        ['fireRight', 'Bé Lửa · Phải'],
        ['fireJump', 'Bé Lửa · Nhảy'],
        ['fireUse', 'Bé Lửa · Tương tác'],
        ['waterLeft', 'Bé Nước · Trái'],
        ['waterRight', 'Bé Nước · Phải'],
        ['waterJump', 'Bé Nước · Nhảy'],
        ['waterUse', 'Bé Nước · Tương tác'],
        ['swap', 'Đổi bạn (1 người)']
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
        if (!confirm('Xóa cả hai nhân vật và ảnh mặt đã lưu trên trình duyệt?')) return;
        try {
          localStorage.removeItem('tet-puzzle-fire');
          localStorage.removeItem('tet-puzzle-water');
        } catch {}
        sprites = { fire: null, water: null };
        clearChar.textContent = 'Đã xóa ảnh nhân vật';
      };
      const resetAll = document.createElement('button');
      resetAll.textContent = 'Xóa tiến trình màn chơi';
      resetAll.onclick = () => {
        if (!confirm('Xóa toàn bộ tiến trình màn chơi trên trình duyệt?')) return;
        save = { unlocked: 0, rooms: {}, soundEnabled: save.soundEnabled, volume: save.volume, coopCleared: false, keys: { ...DEFAULT_KEYS } };
        persistSave();
        loadRoom(0, false);
        showOverlay('Đã đặt lại tiến trình', 'Chọn chế độ để bắt đầu lại.', false);
        $('panelDialog').close();
      };
      actions.append(clearChar, resetAll);
      body.appendChild(actions);
    });
  }

  function wireUI() {
    if ($('soloButton')) $('soloButton').onclick = () => { coop = false; loadRoom(roomIndex, true); };
    if ($('coopButton')) $('coopButton').onclick = () => { coop = true; loadRoom(roomIndex, true); };
    if ($('levelsButton')) $('levelsButton').onclick = openLevels;
    if ($('achButton')) $('achButton').onclick = openAchievements;
    if ($('settingsButton')) $('settingsButton').onclick = openSettings;
    if ($('closePanel')) $('closePanel').onclick = () => { keyRebind = null; $('panelDialog').close(); };
    if ($('menuButton')) $('menuButton').onclick = () => {
      mode = 'menu';
      Audio().update(false);
      showOverlay('Lửa Nước Đại Náo Năm Dê', 'Chọn chế độ chơi hoặc chọn màn để tiếp tục.', false);
      syncHud();
    };
    if ($('pauseButton')) $('pauseButton').onclick = () => {
      if (mode === 'playing') {
        mode = 'paused';
        Audio().update(false);
        showOverlay('Đã tạm dừng', 'Hai bạn đang nghỉ chân đón Tết.', true, 'Tiếp tục');
      } else if (mode === 'paused') {
        mode = 'playing';
        hideOverlay();
        Audio().update(true);
      }
      syncHud();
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
      if (mode === 'paused') {
        mode = 'playing';
        hideOverlay();
        Audio().update(true);
      } else if (mode === 'lost') {
        loadRoom(roomIndex, true);
      } else if (mode === 'won') {
        loadRoom(roomIndex + 1, true);
      } else if (mode === 'allclear') {
        loadRoom(0, true);
      }
      syncHud();
    };
    if ($('touchSwap')) $('touchSwap').onclick = toggleSwap;

    document.querySelectorAll('.touch-pad').forEach(pad => {
      const el = pad.dataset.pad === 'water' ? 'water' : 'fire';
      pad.querySelectorAll('[data-act]').forEach(btn => {
        const act = btn.dataset.act;
        const set = val => {
          touchHeld[el][act] = val;
          if (val && act === 'jump') jumpJustPressed[el] = true;
          if (val && act === 'use') useJustPressed[el] = true;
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
    });

    window.addEventListener('keydown', e => {
      if (keyRebind) {
        e.preventDefault();
        save.keys[keyRebind.field] = e.code;
        keyRebind.btn.textContent = keyLabel(e.code);
        keyRebind = null;
        persistSave();
        return;
      }
      if (e.target && e.target.closest && e.target.closest('input,textarea,dialog')) return;
      if (mode !== 'playing') return;

      const k = save.keys;
      const handled = Object.values(k).includes(e.code);
      if (handled) e.preventDefault();

      if (e.code === k.swap && !e.repeat) {
        toggleSwap();
        return;
      }
      if (!pressed.has(e.code)) {
        if (e.code === k.fireJump) jumpJustPressed.fire = true;
        if (e.code === k.waterJump) jumpJustPressed.water = true;
        if (e.code === k.fireUse) useJustPressed.fire = true;
        if (e.code === k.waterUse) useJustPressed.water = true;
      }
      pressed.add(e.code);
    });

    window.addEventListener('keyup', e => pressed.delete(e.code));
    window.addEventListener('blur', () => {
      pressed.clear();
      aiCmd = '';
      if (mode === 'playing') {
        mode = 'paused';
        Audio().update(false);
        showOverlay('Đã tạm dừng', 'Trở lại khi bạn sẵn sàng nhé.', true, 'Tiếp tục');
        syncHud();
      }
    });

    window.addEventListener('tet-pose', e => {
      const cmd = e.detail || '';
      if (cmd === 'tab' && aiCmd !== 'tab' && mode === 'playing') toggleSwap();
      aiCmd = cmd;
    });
  }

  // Expose minimal test hook
  window.TetPuzzleGame = {
    loadRoom,
    stepSimulation,
    getState: () => ({ roomIndex, room, players, mode, coop, active, time, gemCount, gateOpen, save }),
    setCoop: v => { coop = Boolean(v); syncTouchLayout(); syncHud(); },
    press: (code, down) => {
      if (down) {
        pressed.add(code);
        if (code === save.keys.fireJump) jumpJustPressed.fire = true;
        if (code === save.keys.waterJump) jumpJustPressed.water = true;
        if (code === save.keys.fireUse) useJustPressed.fire = true;
        if (code === save.keys.waterUse) useJustPressed.water = true;
      } else pressed.delete(code);
    }
  };

  if (canvas && ctx && typeof TetLevels !== 'undefined' && typeof TetPhysics !== 'undefined') {
    wireUI();
    loadRoom(0, false);
    requestAnimationFrame(frame);
  }
})();
