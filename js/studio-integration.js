// Keep independent character drafts and hand their rendered sprites to the game.
(function () {
  'use strict';
  const params = new URLSearchParams(location.search);
  const editing = params.get('return') === 'game' && params.get('mode') === 'edit';
  const freshStart = params.get('fresh') === '1';
  const defaults = structuredClone(state);
  const bar = document.createElement('section');
  bar.className = 'studio-toolbar';
  bar.style.cssText = 'position:relative;margin:12px auto;padding:16px;max-width:900px;background:#fff8e8;color:#2a1d17;border:2px solid #aa6c28;border-radius:14px;display:flex;gap:10px;flex-wrap:wrap;align-items:center;z-index:10';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.style.cssText = 'width:100%;margin:4px 0';
  const heading = document.createElement('strong');
  heading.textContent = 'Xưởng Nhân Vật Du Xuân · Mario Đại Náo Năm Dê (1 người chơi)';
  heading.style.width = '100%';
  bar.append(heading);
  function button(label, fn) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.style.cssText = 'background:#a72a30;color:white;border:0;padding:10px 14px;border-radius:8px;font-weight:bold;cursor:pointer';
    b.onclick = fn; bar.append(b); return b;
  }
  const genderLabel = document.createElement('span');
  genderLabel.textContent = 'Giới tính nhân vật:';
  const genderGroup = document.createElement('div');
  genderGroup.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap';
  genderGroup.append(genderLabel);
  const genderButtons = {};
  const elementButtons = {};
  const hairButtons = {};
  const hairOptions = {
    male: [['sidepart','Side part'],['layer','Layer'],['mullet','Mullet'],['ivy','Ivy']],
    female: [['curtain','Layer mái bay'],['ponytail','Đuôi ngựa mái thưa'],['nezha','Búi tóc Na Tra'],['updo','Búi tóc quyến rũ']]
  };
  function defaultHair(gender) { return hairOptions[gender][0][0]; }
  function savedHair(gender, style) {
    const legacy = {braid:'nezha',pigtails:'nezha',loose:'curtain'};
    const candidate = gender === 'female' ? (legacy[style] || style) : style;
    return hairOptions[gender]?.some(([id]) => id === candidate) ? candidate : defaultHair(gender);
  }
  const hairGroup = document.createElement('div');
  hairGroup.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;width:100%';
  const hairLabel = document.createElement('span');
  hairLabel.textContent = 'Kiểu tóc:';
  hairGroup.append(hairLabel);
  function syncGender() {
    for (const [value, b] of Object.entries(elementButtons)) {
      b.setAttribute('aria-pressed', String(state.element === value));
      b.style.background = state.element === value ? '#126d77' : '#35425f';
    }
    for (const [value, b] of Object.entries(genderButtons)) {
      b.setAttribute('aria-pressed', String(state.gender === value));
      b.style.background = state.gender === value ? '#126d77' : '#35425f';
    }
    for (const [value, b] of Object.entries(hairButtons)) {
      const available = hairOptions[state.gender] || hairOptions.male;
      b.style.display = available.some(([id]) => id === value) ? '' : 'none';
      b.setAttribute('aria-pressed', String(state.hairStyle === value));
      b.style.background = state.hairStyle === value ? '#126d77' : '#35425f';
    }
  }
  for (const [value, label] of [['male', 'Nam'], ['female', 'Nữ']]) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.style.cssText = 'color:white;border:0;padding:8px 14px;border-radius:8px;cursor:pointer';
    b.onclick = () => {
      if (state.gender !== value) state.hairStyle = defaultHair(value);
      state.gender = value; syncButtons(); syncGender(); drawCharacter(performance.now()/1000);
    };
    genderButtons[value] = b; genderGroup.append(b);
  }
  function snapshot() {
    const out = document.createElement('canvas'); out.width = 120; out.height = 160;
    out.getContext('2d').drawImage(canvas, canvas.width*.15, canvas.height*.03, canvas.width*.70, canvas.height*.91, 0, 0, 120, 160);
    return out.toDataURL('image/png');
  }
  function store(silent = false) {
    if (faceProcessing) { status.textContent = 'Hãy đợi xử lý ảnh hoàn tất.'; return false; }
    if (state.faceMode === 'photo' && !faceLoaded) {
      status.textContent = 'Hãy đợi ảnh hiển thị hoặc chọn mặt hoạt hình.'; return false;
    }
    const anim = state.anim, frames = {};
    try {
      for (const a of ['idle','run','jump','win']) {
        state.anim = a; drawCharacter(performance.now()/1000); frames[a] = snapshot();
      }
      const props = {};
      for (const hand of ['left','right']) if (state.hands[hand].hasCustom) props[hand] = appliedCanvases[hand].toDataURL('image/png');
      const data = {config: structuredClone(state), frames, face: state.faceMode === 'photo' ? faceImg.src : null, props};
      data.config.anim = anim;
      localStorage.setItem('tet-puzzle-' + state.element, JSON.stringify(data));
      localStorage.setItem('tet-puzzle-active-element', state.element);
      if (!silent) status.textContent = 'Đã lưu Nhân vật Du Xuân (' + (state.element === 'fire' ? 'Phong cách Đỏ Xuân' : 'Phong cách Ngọc Xuân') + ') cho Mario Đại Náo Năm Dê.';
      return true;
    } catch {
      status.textContent = 'Không thể lưu. Bộ nhớ trình duyệt có thể đã đầy.'; return false;
    } finally { state.anim = anim; drawCharacter(performance.now()/1000); }
  }
  function reset(element) {
    faceRequest++; faceProcessing = false; sourceFaceFile = null;
    if (sourceFaceUrl) URL.revokeObjectURL(sourceFaceUrl);
    sourceFaceUrl = null;
    for (const id of ['faceSourcePreview','faceCutPreview']) {
      const preview = document.getElementById(id); preview.removeAttribute('src'); preview.hidden = true;
    }
    document.getElementById('faceProcessStatus').textContent = '';
    const gender = element === 'fire' ? 'male' : 'female';
    Object.assign(state, structuredClone(defaults), {element, gender, hairStyle: defaultHair(gender)});
    if (typeof TetOffsets !== 'undefined') { TetOffsets.clearHistory(element); TetOffsets.normalize(state); }
    if (element === 'water') {
      Object.assign(state,{shirtColor:'#26778A',pantsColor:'#284858',shoeColor:'#263B48'});
    }
    faceLoaded = false; faceImg = new Image();
    for (const hand of ['left','right']) {
      const c = appliedCanvases[hand]; c.getContext('2d').clearRect(0,0,c.width,c.height);
    }
  }
  function imageFrom(src) {
    return new Promise((resolve,reject) => { const img = new Image(); img.onload=()=>resolve(img); img.onerror=reject; img.src=src; });
  }
  const SAFE_IMG_DATA = /^data:image\/(png|jpeg|webp);base64,/i;
  async function restore(element) {
    reset(element);
    const raw = localStorage.getItem('tet-puzzle-' + element);
    if (raw) {
      const data = JSON.parse(raw);
      const cfg = data && typeof data.config === 'object' && data.config ? data.config : {};
      const gender = cfg.gender || (element === 'fire' ? 'male' : 'female');
      const hairStyle = savedHair(gender, cfg.hairStyle);
      const safeHands = structuredClone(defaults.hands);
      if (cfg.hands && typeof cfg.hands === 'object') {
        for (const h of ['left', 'right']) {
          if (cfg.hands[h] && typeof cfg.hands[h] === 'object') Object.assign(safeHands[h], cfg.hands[h]);
        }
      }
      const safeAcc = defaults.acc ? { ...defaults.acc, ...(cfg.acc && typeof cfg.acc === 'object' ? cfg.acc : {}) } : cfg.acc;
      Object.assign(state, cfg, {element, gender, hairStyle, hands: safeHands, ...(safeAcc ? { acc: safeAcc } : {})});
      // Old saves have no offsets; malformed ones fall back to safe defaults per part.
      if (typeof TetOffsets !== 'undefined') TetOffsets.normalize(state);
      if (typeof data.face === 'string' && SAFE_IMG_DATA.test(data.face)) {
        let face = data.face;
        if (face.startsWith('data:image/jpeg')) {
          const blob = await (await fetch(face)).blob();
          const result = await TetFace.prepare(blob);
          if (result.dataUrl && SAFE_IMG_DATA.test(result.dataUrl)) face = result.dataUrl;
        }
        faceImg = await imageFrom(face); faceLoaded = true;
        const preview = document.getElementById('faceCutPreview'); preview.src = face; preview.hidden = false;
      }
      for (const hand of ['left','right']) if (typeof data.props?.[hand] === 'string' && SAFE_IMG_DATA.test(data.props[hand])) {
        const c = appliedCanvases[hand]; c.getContext('2d').drawImage(await imageFrom(data.props[hand]),0,0,c.width,c.height);
      }
    }
    syncButtons(); syncGender(); drawCharacter(performance.now()/1000);
  }
  let busy = false;
  async function switchTo(element) {
    if (busy || element === state.element) return;
    if (!store(true)) return;
    busy = true;
    try { await restore(element); status.textContent = 'Đang chỉnh ' + (element === 'fire' ? 'Lửa.' : 'Nước.'); }
    catch { reset(element); syncButtons(); syncGender(); status.textContent = 'Không đọc được bản lưu. Đã mở nhân vật mặc định.'; }
    finally { busy = false; }
  }
  document.querySelectorAll('.el-btn').forEach(b => b.addEventListener('click', e => {
    e.preventDefault(); e.stopImmediatePropagation(); switchTo(b.dataset.element);
  }, true));
  for (const [element, label] of [['fire','Lửa'], ['water','Nước']]) {
    const b = button(label, () => switchTo(element));
    elementButtons[element] = b;
  }
  button('Lưu nhân vật', () => { if (!busy) store(); });
  button(editing ? 'Lưu và về sảnh' : (freshStart ? 'BẮT ĐẦU HÀNH TRÌNH' : 'Lưu & bắt đầu chơi'), async () => {
    if (busy || !store()) return;
    localStorage.setItem('tet-puzzle-active-element', state.element);
    location.href = 'lua-nuoc-ai.html?' + (editing ? 'resume=1' : 'start=1&newrun=1');
  });
  bar.append(genderGroup);
  for (const [value, label] of Object.values(hairOptions).flat()) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.style.cssText = 'color:white;border:0;padding:8px 12px;border-radius:8px;cursor:pointer';
    b.onclick = () => { state.hairStyle = value; syncGender(); drawCharacter(performance.now()/1000); };
    hairButtons[value] = b; hairGroup.append(b);
  }
  bar.append(hairGroup);
  syncGender();
  for (const element of ['fire','water']) button('Xóa bản lưu ' + (element === 'fire' ? 'Lửa' : 'Nước'), () => {
    if (!confirm('Xóa nhân vật và ảnh mặt đã lưu trên trình duyệt?')) return;
    try {
      localStorage.removeItem('tet-puzzle-' + element);
      if (state.element === element) { reset(element); syncButtons(); syncGender(); }
      status.textContent = 'Đã xóa bản lưu.';
    } catch { status.textContent = 'Không thể xóa bản lưu.'; }
  });
  const note = document.createElement('p');
  note.style.cssText = 'width:100%;margin:4px 0';
  note.textContent = 'Tùy chỉnh Nhân vật Du Xuân của bạn (ghép mặt thật bằng MediaPipe cục bộ, chỉnh phụ kiện 4 hướng) rồi bấm Lưu & bắt đầu chơi để vào ngay Màn 1 Mario Đại Náo Năm Dê.';
  const milestoneBar = document.createElement('p');
  milestoneBar.className = 'studio-milestone-bar';
  milestoneBar.style.cssText = 'width:100%;margin:2px 0;font-size:.86rem;font-weight:700;color:#7c2d12';
  try {
    const rawSave = localStorage.getItem('tet-puzzle-save-v1');
    const parsedSave = rawSave ? JSON.parse(rawSave) : null;
    const rooms = parsedSave && parsedSave.rooms ? parsedSave.rooms : {};
    let totalStars = 0;
    for (let i = 0; i < 5; i++) {
      const r = rooms[i];
      if (r && r.done) totalStars += Math.max(0, Math.min(3, Math.floor(Number(r.stars != null ? r.stars : r.gems) || 0)));
    }
    const tiers = [5, 10, 15].map(t => `${t}★ ${totalStars >= t ? '✓' : '○'}`).join(' · ');
    milestoneBar.textContent = `Tiến trình sao 5 ván: ${totalStars}/15 ★ · Mốc mở khóa phụ kiện: ${tiers}`;
  } catch {}
  const topNav = document.createElement('div');
  topNav.className = 'studio-top-back';
  topNav.style.cssText = 'max-width:72rem;margin:0 auto 12px;display:flex;justify-content:flex-end';
  const homeLink = document.createElement('a');
  homeLink.className = 'studio-home-link';
  homeLink.href = freshStart ? 'lua-nuoc-ai.html' : 'index.html';
  homeLink.textContent = freshStart ? '← Về Sảnh Chờ Game' : '← Trang sự kiện';
  homeLink.style.cssText = 'color:#991b1b;font-weight:800;text-decoration:underline;padding:6px 12px;border-radius:10px;background:#fff8e8;border:1.5px solid #aa6c28';
  topNav.append(homeLink);
  document.body.prepend(topNav);

  bar.append(milestoneBar, note, status);
  document.body.append(bar);
  syncGender();
  window.addEventListener('load', async () => {
    busy = true;
    const initial = localStorage.getItem('tet-puzzle-active-element') === 'water' ? 'water' : 'fire';
    try {
      if (freshStart) {
        // Mandatory fresh-default rule: reset character cleanly without erasing stars/records
        reset(initial);
        syncButtons();
        syncGender();
        drawCharacter(performance.now() / 1000);
        status.textContent = 'Nhân vật đã được đặt về mặc định sạch cho lượt chơi mới. Hãy thiết kế rồi bấm BẮT ĐẦU HÀNH TRÌNH!';
      } else {
        await restore(initial);
      }
    }
    catch { reset(initial); syncButtons(); syncGender(); status.textContent = 'Không đọc được bản lưu.'; }
    finally { busy = false; }
  });
})();
