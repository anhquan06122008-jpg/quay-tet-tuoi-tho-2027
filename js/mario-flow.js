// MARIO ĐẠI NÁO NĂM DÊ — Complete Game Experience Flow Controller
// Handles: Curtain transition, 4-section Intro, 3-Choice Lobby, In-Game Records (Realtime), Settings,
// 32+ Sarcastic Game Over Taunts, Voluntary Quit Confirm, Detailed Summary & Grand Victory Celebration.
(() => {
  'use strict';

  const INTRO_SEEN_KEY = 'tet-mario-intro-seen-v1';
  const AI_GUIDE_SEEN_KEY = 'tet-mario-aiguide-seen-v1';
  const HISTORY_KEY = 'tet-mario-personal-history-v1';
  const SETTINGS_KEY = 'tet-mario-flow-settings-v1';
  const GAME_VERSION = 'v2027.2 · FPTU HCM Edition';
  const DEFAULT_AVATAR = 'playground/assets/images/goat_medallion.webp';

  const STAGE_NAMES = [
    'Làng Tết Khởi Đầu',
    'Hang Động Ngọc Xuân',
    'Rừng Mai Bí Ẩn',
    'Núi Dê Đại Náo',
    'Cung Điện Xuân Vàng'
  ];

  // 32 unique, sharp, hilarious, non-offensive Vietnamese Game Over taunts
  const GAME_OVER_TAUNTS = [
    'Mario đã cố gắng hết sức. Còn bạn thì hình như chưa!',
    'Chướng ngại vật không khó, chỉ là kỹ năng của bạn đang cần một phép màu.',
    'Bánh Chưng tăng lực có thể cứu Mario, nhưng chưa chắc cứu nổi màn trình diễn này.',
    'Bạn vừa biến một hành trình huyền thoại thành một chuyến tham quan thất bại.',
    'Bảng xếp hạng đang chờ bạn. Nhưng có lẽ nó chưa cần phải lo lắng.',
    'Một cú nhảy đầy tự tin, một kết quả đầy tiếc nuối!',
    'Đừng lo, thất bại là mẹ thành công. Có điều bạn đang gọi mẹ hơi nhiều lần rồi đấy!',
    'Tiểu yêu còn chưa kịp chạy nhanh, bạn đã tự lao vào nộp mạng rồi!',
    'Hố sâu đó đứng yên một chỗ từ năm 2026 tới giờ, sao bạn vẫn nhảy trúng vậy?',
    'Cột Cờ Khai Xuân đang vẫy gọi, nhưng có vẻ bạn thích ngắm lại điểm xuất phát hơn.',
    'Phản xạ này mà đi săn lì xì là chỉ còn cái phong bì rỗng thôi đấy!',
    'Kỷ lục thế giới vừa thở phào nhẹ nhõm sau pha xử lý vừa rồi của bạn.',
    'Bạn nhảy đẹp lắm, tiếc là nhảy đúng vào chỗ không nên đáp xuống.',
    'Bàn phím không có lỗi. Webcam cũng không có lỗi. Chúng ta đều biết lỗi ở đâu mà!',
    'Trống Hội bật cao vậy mà bạn vẫn tìm được cách hạ cánh vào gai pháo — nể thật!',
    'Mùa xuân sắp qua rồi, bạn định ở lại màn này ăn Tết luôn hả?',
    'Cú rơi đó mượt đến mức trọng lực cũng phải vỗ tay khen ngợi.',
    'Top 1 Đại Cát Vương đang cười nhẹ khi thấy lượt chơi này của bạn.',
    'Nếu rơi hố được cộng điểm thì bạn đã phá đảo bảng xếp hạng rồi!',
    'Nghe nói bạn định speedrun? Đúng là nhanh thật — nhanh ra màn hình Game Over!',
    'Tiểu yêu tuần tra gửi lời cảm ơn vì bạn đã tặng nó một chiến thắng miễn phí.',
    'Đừng buồn, ít nhất bạn đã kiểm tra kỹ xem cái hố đó có sâu thật không.',
    'Một pha xử lý đi vào lòng đất — theo đúng nghĩa đen!',
    'Bạn đang chơi Mario hay đang thử độ bền của nút Chơi Lại vậy?',
    '15 ngôi sao Khai Xuân vẫn đang nằm yên chờ một chiến binh thực thụ.',
    'Pha vừa rồi hơi cay, nhưng không cay bằng việc bấm Chơi Lại rồi lại rớt đúng chỗ cũ!',
    'Cần thêm chút bình tĩnh và bớt chút "tay nhanh hơn não" ở khúc nhảy vừa rồi nhé!',
    'Màn này mới là khởi động thôi mà bạn đã muốn gọi cứu viện rồi sao?',
    'Thử lại đi! Chẳng lẽ bạn để mấy con tiểu yêu pixel này khinh thường mình?',
    'Gió xuân thổi nhẹ một cái là bạn bay thẳng về màn hình Game Over luôn!',
    'Đỉnh cao của sự tự tin là lao thẳng vào chướng ngại vật mà không cần né.',
    'Phục thù ngay thôi — đừng để cú ngã này trở thành kỷ niệm Tết 2027 đáng quên nhất!'
  ];

  const NO_RECORD_TAUNTS = [
    'Kỷ lục cũ vẫn đứng vững. Có vẻ hôm nay bạn đến chỉ để thăm hỏi nó.',
    'Bạn đã tiến bộ! Nhưng bảng xếp hạng vẫn chưa cảm nhận được áp lực.',
    'Ít nhất bạn đã có thêm kinh nghiệm. Lần sau nhớ dùng nó nhé!',
    'Một lượt chơi đầy cảm xúc… chủ yếu là cảm xúc tiếc nuối.',
    'Chưa vượt kỷ lục cũ, nhưng tinh thần dám thử lại vẫn đáng khen!'
  ];

  let tauntBag = [];
  function nextTaunt() {
    if (!tauntBag.length) {
      tauntBag = [...GAME_OVER_TAUNTS];
      for (let i = tauntBag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [tauntBag[i], tauntBag[j]] = [tauntBag[j], tauntBag[i]];
      }
    }
    return tauntBag.pop();
  }

  function pickVictoryPraise({ totalStars, totalTimeSec, failCount, rank }) {
    if (rank === 1) return 'ĐẠI CÁT VƯƠNG ĐÃ XUẤT HIỆN! Bạn chính thức đứng trên đỉnh bảng xếp hạng Chiến Thần Khai Xuân 2027!';
    if (totalStars >= 15 && failCount === 0) return '15 ngôi sao đã được tìm thấy mà không một lần gục ngã! Hành trình hoàn hảo, huyền thoại chính thức được ghi danh!';
    if (totalStars >= 15) return '15 ngôi sao đã được tìm thấy. Hành trình gian nan đã kết thúc, huyền thoại chính thức được ghi danh!';
    if (totalTimeSec > 0 && totalTimeSec < 180) return 'Tốc độ kinh ngạc! Toàn bộ 5 vùng đất đều phải cúi đầu trước phản xạ tia chớp của bạn!';
    if (failCount === 0) return 'Không một vết xước qua cả 5 vùng đất Tết! Bạn chính là Chiến Thần Khai Xuân thực thụ của năm 2027!';
    return 'Huyền thoại đã xuất hiện! Một hành trình, năm thử thách và một nhà vô địch xứng đáng. Xin chúc mừng!';
  }

  const $ = id => document.getElementById(id);
  const fmtClock = sec => {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  const fmtNum = n => (Number(n) || 0).toLocaleString('vi-VN');
  const safeAvatar = url => (typeof url === 'string' && /^data:image\/(png|jpeg|webp);base64,/i.test(url) ? url : DEFAULT_AVATAR);

  function loadSettings() {
    const base = { bgm: true, sfx: true, volume: 0.55, fxQuality: 'high' };
    try {
      const parsed = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      return parsed && typeof parsed === 'object' ? { ...base, ...parsed } : base;
    } catch { return base; }
  }
  let flowSettings = loadSettings();
  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(flowSettings)); } catch {}
  }

  function loadPersonalBest() {
    try {
      const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || 'null');
      return raw && typeof raw === 'object' ? raw : { bestScore: 0, bestStars: 0, bestTime: 0, runs: [] };
    } catch { return { bestScore: 0, bestStars: 0, bestTime: 0, runs: [] }; }
  }
  function savePersonalRun(summary, isFullClear) {
    const hist = loadPersonalBest();
    const prev = { bestScore: hist.bestScore, bestStars: hist.bestStars, bestTime: hist.bestTime };
    let isNewPB = false;
    if (isFullClear && summary.totalRawScore > hist.bestScore) {
      hist.bestScore = summary.totalRawScore;
      hist.bestStars = Math.max(hist.bestStars, summary.totalStars);
      hist.bestTime = hist.bestTime > 0 ? Math.min(hist.bestTime, summary.totalTime) : summary.totalTime;
      isNewPB = true;
    }
    hist.runs = [{
      at: new Date().toISOString(),
      completed: isFullClear,
      stagesCleared: summary.stagesCleared,
      score: summary.totalRawScore,
      stars: summary.totalStars,
      time: summary.totalTime,
      fails: summary.failCount
    }, ...(hist.runs || [])].slice(0, 20);
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(hist)); } catch {}
    return { prev, current: hist, isNewPB };
  }

  // Active play session tracker
  let currentUser = null;
  let lastKnownRank = null;
  let lastTop1Score = null;
  let session = createEmptySession();

  function createEmptySession() {
    return {
      startedAt: new Date().toISOString(),
      failCount: 0,
      stages: STAGE_NAMES.map((name, idx) => ({
        index: idx, name, status: 'CHƯA CHƠI', rawScore: 0, stars: 0, time: 0
      }))
    };
  }

  function getCharacterAvatar(pose = 'idle') {
    try {
      const el = localStorage.getItem('tet-puzzle-active-element') === 'water' ? 'water' : 'fire';
      const raw = JSON.parse(localStorage.getItem('tet-puzzle-' + el) || 'null');
      if (raw && raw.frames) {
        return safeAvatar(raw.frames[pose] || raw.frames.idle);
      }
    } catch {}
    return DEFAULT_AVATAR;
  }

  function getSessionTotals() {
    let totalRawScore = 0, totalStars = 0, totalTime = 0, stagesCleared = 0;
    for (const st of session.stages) {
      if (st.status === 'HOÀN THÀNH') {
        stagesCleared++;
        totalRawScore += st.rawScore;
        totalStars += st.stars;
        totalTime += st.time;
      }
    }
    return { totalRawScore, totalStars, totalTime, stagesCleared, failCount: session.failCount };
  }

  function openModal(id) {
    for (const mid of ['introModal', 'aiGuideModal', 'recordsModal', 'settingsModal', 'gameOverModal', 'quitConfirmModal', 'summaryModal', 'victoryModal']) {
      const el = $(mid);
      if (el) el.classList.toggle('is-open', mid === id);
    }
  }
  function closeAllModals() {
    for (const mid of ['introModal', 'aiGuideModal', 'recordsModal', 'settingsModal', 'gameOverModal', 'quitConfirmModal', 'summaryModal', 'victoryModal']) {
      const el = $(mid);
      if (el) el.classList.remove('is-open');
    }
  }

  // ==================== IN-GAME KỶ LỤC MARIO (REALTIME) ====================
  async function loadRecordsModal() {
    const statusEl = $('recSyncStatus');
    if (statusEl) statusEl.textContent = 'Đang đồng bộ kỷ lục từ máy chủ…';
    if (!window.PortalAPI) {
      if (statusEl) statusEl.textContent = 'Chưa kết nối máy chủ Cloud.';
      return;
    }
    const data = await window.PortalAPI.tournamentGetLeaderboard({ limit: 50 });
    if (data.error) {
      if (statusEl) statusEl.textContent = 'Cần đăng nhập tài khoản sự kiện để xem Kỷ Lục trực tuyến.';
      return;
    }

    // Detect live record / rank overtake!
    const notice = $('recLiveNotice');
    const newTop1 = data.titles && data.titles.daiCatVuong ? data.titles.daiCatVuong.value : null;
    const myRank = data.myBest ? data.myBest.rank : null;
    if (notice) {
      if (lastTop1Score !== null && newTop1 !== null && newTop1 > lastTop1Score) {
        notice.textContent = `🔥 KỶ LỤC MỚI! ${data.titles.daiCatVuong.fullName} vừa đạt ${fmtNum(newTop1)} điểm!`;
        notice.style.display = 'block';
      } else if (lastKnownRank !== null && myRank !== null && myRank < lastKnownRank) {
        notice.textContent = `⚡ BỨT PHÁ! Bạn vừa vượt lên Hạng #${myRank} trên bảng xếp hạng!`;
        notice.style.display = 'block';
      }
    }
    if (newTop1 !== null) lastTop1Score = newTop1;
    if (myRank !== null) lastKnownRank = myRank;

    if (statusEl) {
      statusEl.textContent = `Đã đồng bộ Realtime · ${data.summary.totalParticipants || 0} người chơi · ${data.summary.totalCompletedRuns || 0} lượt hợp lệ`;
    }

    // A. Render Leaderboard Table
    const tbody = $('recRankTbody');
    if (tbody) {
      tbody.replaceChildren();
      const entries = data.entries || [];
      if (!entries.length) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;opacity:.8">Chưa có chiến binh nào hoàn thành đủ 5/5 màn. Hãy là người đầu tiên!</td></tr>';
      } else {
        for (const e of entries) {
          const isMe = currentUser && e.userId === currentUser.id;
          const tr = document.createElement('tr');
          if (isMe) tr.style.background = 'rgba(20,184,166,0.18)';
          const medal = e.rank === 1 ? '🏆 #1' : (e.rank === 2 ? '🥈 #2' : (e.rank === 3 ? '🥉 #3' : `#${e.rank}`));
          tr.innerHTML = `
            <td><strong>${medal}</strong></td>
            <td><div style="display:flex;align-items:center;gap:8px"><img src="${safeAvatar(e.avatarUrl)}" width="32" height="32" style="border-radius:8px;object-fit:contain;background:#14192d;border:1px solid #f5c542" alt=""><span><strong class="rn"></strong><br><small style="opacity:.75">${e.studentId}</small></span></div></td>
            <td><strong style="color:#f5c542">${fmtNum(e.totalScore)}</strong></td>
            <td>${fmtNum(e.rawGameScore)}</td>
            <td>${e.totalStars}/15 ★</td>
            <td>${fmtClock(e.totalTimeSec)}</td>
          `;
          tr.querySelector('.rn').textContent = e.fullName + (isMe ? ' (Bạn)' : '');
          tbody.appendChild(tr);
        }
      }
    }

    // B. Render 4 Special Titles
    const titlesBox = $('recTitlesGrid');
    if (titlesBox) {
      const t = data.titles || {};
      const defs = [
        { icon: '👑', name: 'ĐẠI CÁT VƯƠNG', desc: 'Top 1 tổng điểm (thang 10.000)', obj: t.daiCatVuong, val: v => `${fmtNum(v)} / 10.000 điểm` },
        { icon: '⚡', name: 'CHIẾN THẦN TỐC ĐỘ', desc: 'Thời gian hoàn thành 5 màn nhanh nhất', obj: t.chienThanTocDo, val: v => `${fmtClock(v)} (${Number(v).toFixed(1)}s)` },
        { icon: '⭐', name: 'THỢ SĂN SAO XUÂN', desc: 'Số sao Khai Xuân thu thập nhiều nhất', obj: t.thoSanSaoXuan, val: v => `${v} / 15 ★` },
        { icon: '🏅', name: 'VUA ĐIỂM SỐ', desc: 'Tổng điểm game gốc cao nhất', obj: t.vuaDiemSo, val: v => `${fmtNum(v)} điểm game` }
      ];
      titlesBox.replaceChildren();
      for (const d of defs) {
        const card = document.createElement('div');
        card.className = 'intro-box';
        card.style.background = 'rgba(255,255,255,0.06)';
        card.style.borderColor = 'rgba(245,197,66,0.4)';
        card.style.color = '#fff7e6';
        card.innerHTML = d.obj && d.obj.fullName
          ? `<h3 style="color:#f5c542;margin:0 0 4px">${d.icon} ${d.name}</h3><p style="margin:0 0 6px;font-size:.8rem;opacity:.8">${d.desc}</p><strong style="font-size:.98rem;display:block"></strong><span style="color:#5eead4;font-weight:800;font-size:.86rem">${d.val(d.obj.value)}</span>`
          : `<h3 style="color:#f5c542;margin:0 0 4px">${d.icon} ${d.name}</h3><p style="margin:0 0 6px;font-size:.8rem;opacity:.8">${d.desc}</p><strong style="color:#fde047;font-size:.85rem">CHIẾN BINH TIẾP THEO CÓ THỂ LÀ BẠN!</strong>`;
        if (d.obj && d.obj.fullName) card.querySelector('strong').textContent = `${d.obj.fullName} (${d.obj.studentId})`;
        titlesBox.appendChild(card);
      }
    }
  }

  // ==================== SUMMARY (EARLY EXIT / FAILURE) ====================
  function renderStageRows(tbodyId) {
    const tbody = $(tbodyId);
    if (!tbody) return;
    tbody.replaceChildren();
    for (const st of session.stages) {
      const tr = document.createElement('tr');
      const played = st.status !== 'CHƯA CHƠI';
      tr.innerHTML = `
        <td><strong>${st.name}</strong></td>
        <td>${st.status}</td>
        <td>${played ? fmtNum(st.rawScore) : '—'}</td>
        <td>${played ? `${st.stars}/3 ★` : '—'}</td>
        <td>${played ? fmtClock(st.time) : '—'}</td>
      `;
      tbody.appendChild(tr);
    }
  }

  function showSummaryScreen() {
    const totals = getSessionTotals();
    const { prev } = savePersonalRun(totals, false);
    $('sumAvatar').src = getCharacterAvatar('idle');
    $('sumPlayerName').textContent = currentUser ? `${currentUser.fullName} (${currentUser.studentId})` : 'Người chơi Du Xuân';
    $('sumScore').textContent = fmtNum(totals.totalRawScore);
    $('sumStars').textContent = `${totals.totalStars}/15 ★`;
    $('sumTime').textContent = fmtClock(totals.totalTime);
    $('sumFails').textContent = String(totals.failCount);
    $('sumProgressNote').textContent = `Đã vượt qua ${totals.stagesCleared}/5 màn · Kỷ lục cá nhân trước đó: ${fmtNum(prev.bestScore)} điểm (${prev.bestStars}/15 ★). Lượt chơi chưa hoàn thành 5/5 màn chỉ lưu lịch sử cá nhân, không ghi vào bảng xếp hạng chính thức.`;
    $('sumCompareTaunt').textContent = NO_RECORD_TAUNTS[Math.floor(Math.random() * NO_RECORD_TAUNTS.length)];
    renderStageRows('sumStageTbody');
    openModal('summaryModal');
  }

  // ==================== GRAND VICTORY (5/5 ALL CLEAR) ====================
  async function showVictoryScreen(serverResult) {
    const totals = getSessionTotals();
    const { prev, isNewPB } = savePersonalRun(totals, true);
    $('vicAvatar').src = getCharacterAvatar('win');
    $('vicPlayerName').textContent = currentUser ? `${currentUser.fullName} (${currentUser.studentId})` : 'Chiến Thần Khai Xuân';
    $('vicRawScore').textContent = fmtNum(totals.totalRawScore);
    $('vicStars').textContent = `${totals.totalStars}/15 ★`;
    $('vicTime').textContent = fmtClock(totals.totalTime);
    $('vicFails').textContent = String(totals.failCount);
    $('vicOfficialScore').textContent = serverResult && typeof serverResult.totalScore === 'number'
      ? `${fmtNum(serverResult.totalScore)} / 10.000`
      : 'Đang đồng bộ Cloud…';
    renderStageRows('vicStageTbody');

    const badges = $('vicTitleBadges');
    badges.replaceChildren();
    if (isNewPB) {
      const b = document.createElement('span');
      b.className = 'title-badge-pill';
      b.textContent = '✨ KỶ LỤC CÁ NHÂN MỚI!';
      badges.appendChild(b);
    }

    let myRank = null;
    if (window.PortalAPI) {
      try {
        const lb = await window.PortalAPI.tournamentGetLeaderboard({ limit: 50 });
        if (lb && lb.myBest) {
          myRank = lb.myBest.rank;
          $('vicOfficialScore').textContent = `${fmtNum(lb.myBest.totalScore)} / 10.000 · Hạng #${myRank}`;
        }
        const t = (lb && lb.titles) || {};
        const checkTitle = (obj, label) => {
          if (obj && currentUser && obj.studentId === currentUser.studentId) {
            const b = document.createElement('span');
            b.className = 'title-badge-pill';
            b.textContent = label;
            badges.appendChild(b);
          }
        };
        checkTitle(t.daiCatVuong, '👑 ĐẠI CÁT VƯƠNG');
        checkTitle(t.chienThanTocDo, '⚡ CHIẾN THẦN TỐC ĐỘ');
        checkTitle(t.thoSanSaoXuan, '⭐ THỢ SĂN SAO XUÂN');
        checkTitle(t.vuaDiemSo, '🏅 VUA ĐIỂM SỐ');
      } catch {}
    }

    $('vicPraise').textContent = pickVictoryPraise({
      totalStars: totals.totalStars,
      totalTimeSec: totals.totalTime,
      failCount: totals.failCount,
      rank: myRank
    });
    openModal('victoryModal');
  }

  // ==================== PUBLIC HOOKS CALLED BY MARIO-GAME.JS ====================
  const api = {
    startNewSession() {
      session = createEmptySession();
    },
    onStageComplete({ stageIndex, rawScore, stars, timeSec, allClear, serverResult }) {
      const st = session.stages[stageIndex];
      if (st) {
        st.status = 'HOÀN THÀNH';
        st.rawScore = rawScore;
        st.stars = stars;
        st.time = timeSec;
      }
      if (allClear) {
        showVictoryScreen(serverResult);
      }
    },
    onGameOver({ stageIndex, stageName, score, stars, timeSec, reason }) {
      session.failCount++;
      const st = session.stages[stageIndex];
      if (st && st.status !== 'HOÀN THÀNH') {
        st.status = 'THẤT BẠI';
        st.rawScore = Math.max(st.rawScore, score);
        st.stars = Math.max(st.stars, stars);
        st.time = timeSec;
      }
      $('goAvatar').src = getCharacterAvatar('idle');
      $('goTaunt').textContent = nextTaunt();
      $('goStage').textContent = `Màn ${stageIndex + 1} · ${stageName}`;
      $('goScore').textContent = fmtNum(score);
      $('goStars').textContent = `${stars}/3 ★`;
      $('goTime').textContent = fmtClock(timeSec);
      $('goFails').textContent = `Lần thử: #${session.failCount}`;
      $('goReason').textContent = reason || '';
      openModal('gameOverModal');
    },
    openIntro() { openModal('introModal'); },
    openAiGuide() { openModal('aiGuideModal'); },
    openRecords() { openModal('recordsModal'); loadRecordsModal(); },
    openSettings() {
      $('setBgm').checked = flowSettings.bgm;
      $('setSfx').checked = flowSettings.sfx;
      $('setVol').value = String(Math.round(flowSettings.volume * 100));
      $('setVolVal').textContent = `${Math.round(flowSettings.volume * 100)}%`;
      $('setFx').value = flowSettings.fxQuality;
      $('setVersion').textContent = GAME_VERSION;
      openModal('settingsModal');
    },
    openQuitConfirm() {
      if (window.TetMarioGame && window.TetMarioGame.getState().mode === 'playing') {
        window.TetMarioGame.pauseGame();
      }
      openModal('quitConfirmModal');
    },
    closeAllModals,
    getTauntCount: () => GAME_OVER_TAUNTS.length
  };
  window.MarioFlow = api;

  // ==================== BOOT & EVENT WIRING ====================
  document.addEventListener('DOMContentLoaded', async () => {
    // 1. Opening Mario curtain transition (~500ms, never blocks)
    const curtain = $('marioCurtain');
    if (curtain) {
      setTimeout(() => { curtain.classList.add('is-done'); }, 480);
      setTimeout(() => { curtain.style.display = 'none'; }, 950);
    }

    // Load authenticated member info + subscribe Realtime leaderboard updates
    if (window.PortalAPI) {
      try {
        currentUser = await window.PortalAPI.getMe();
        window.PortalAPI.subscribeRealtime({
          onLeaderboardChange: () => {
            if ($('recordsModal') && $('recordsModal').classList.contains('is-open')) {
              loadRecordsModal();
            }
          }
        });
      } catch {}
    }

    const params = new URLSearchParams(location.search);
    const startingDirectly = params.get('start') === '1' || params.get('resume') === '1';

    // 2. First-time 4-section Intro Modal -> then 7-Class AI Webcam Guide Modal before entering game
    let aiGuideSeen = false;
    try { aiGuideSeen = Boolean(sessionStorage.getItem(AI_GUIDE_SEEN_KEY)); } catch {}
    if (!startingDirectly && !localStorage.getItem(INTRO_SEEN_KEY)) {
      openModal('introModal');
    } else if (!startingDirectly && !aiGuideSeen) {
      openModal('aiGuideModal');
    }

    // Intro close button -> opens 7-Class AI Guide if not seen this session, else reveals Lobby
    if ($('introConfirmBtn')) {
      $('introConfirmBtn').onclick = () => {
        try { localStorage.setItem(INTRO_SEEN_KEY, '1'); } catch {}
        let seen = false;
        try { seen = Boolean(sessionStorage.getItem(AI_GUIDE_SEEN_KEY)); } catch {}
        if (!seen && $('aiGuideModal')) {
          openModal('aiGuideModal');
        } else {
          closeAllModals();
          if (window.TetMarioGame) window.TetMarioGame.openLobby();
        }
      };
    }

    // 7-Class AI Guide buttons
    const dismissAiGuide = () => {
      try { sessionStorage.setItem(AI_GUIDE_SEEN_KEY, '1'); } catch {}
      closeAllModals();
      if (window.TetMarioGame && window.TetMarioGame.getState().mode === 'menu') {
        window.TetMarioGame.openLobby();
      }
    };
    if ($('aiGuideCloseBtn')) $('aiGuideCloseBtn').onclick = dismissAiGuide;
    if ($('aiGuideStartCamBtn')) {
      $('aiGuideStartCamBtn').onclick = () => {
        dismissAiGuide();
        const camBtn = $('cameraStart');
        if (camBtn && !camBtn.disabled) camBtn.click();
      };
    }

    // 3-Choice Lobby & AI sidebar guide buttons
    if ($('lobbyStudioBtn')) $('lobbyStudioBtn').onclick = () => { location.href = 'studio.html?fresh=1'; };
    if ($('lobbyRecordsBtn')) $('lobbyRecordsBtn').onclick = () => api.openRecords();
    if ($('lobbySettingsBtn')) $('lobbySettingsBtn').onclick = () => api.openSettings();
    if ($('lobbyReviewIntroBtn')) $('lobbyReviewIntroBtn').onclick = () => api.openIntro();
    if ($('lobbyAiGuideBtn')) $('lobbyAiGuideBtn').onclick = () => api.openAiGuide();
    if ($('aiGuideBtn')) $('aiGuideBtn').onclick = () => api.openAiGuide();

    // Records modal tabs & close
    if ($('closeRecordsBtn')) $('closeRecordsBtn').onclick = () => closeAllModals();
    if ($('refreshRecordsBtn')) $('refreshRecordsBtn').onclick = () => loadRecordsModal();
    document.querySelectorAll('[data-rec-tab]').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('[data-rec-tab]').forEach(b => b.classList.remove('flow-btn-gold'));
        btn.classList.add('flow-btn-gold');
        $('recTabRank').style.display = btn.dataset.recTab === 'rank' ? 'block' : 'none';
        $('recTabTitles').style.display = btn.dataset.recTab === 'titles' ? 'block' : 'none';
      };
    });

    // Settings modal controls
    if ($('closeSettingsBtn')) $('closeSettingsBtn').onclick = () => closeAllModals();
    if ($('settingsReviewGuideBtn')) $('settingsReviewGuideBtn').onclick = () => api.openIntro();
    if ($('settingsResetProgressBtn')) $('settingsResetProgressBtn').onclick = () => {
      if (!confirm('Đặt lại toàn bộ tiến trình game về Màn 1 (0/15 ★, khóa lại Màn 2–5)?')) return;
      if (window.TetMarioGame && typeof window.TetMarioGame.resetAllProgress === 'function') {
        window.TetMarioGame.resetAllProgress();
      }
      closeAllModals();
    };
    const applyAudioSettings = () => {
      flowSettings.bgm = $('setBgm').checked;
      flowSettings.sfx = $('setSfx').checked;
      flowSettings.volume = Number($('setVol').value) / 100;
      flowSettings.fxQuality = $('setFx').value;
      $('setVolVal').textContent = `${Math.round(flowSettings.volume * 100)}%`;
      saveSettings();
      if (window.TetAudio) {
        window.TetAudio.setEnabled(flowSettings.bgm || flowSettings.sfx);
        window.TetAudio.setVolume(flowSettings.volume);
      }
    };
    for (const id of ['setBgm', 'setSfx', 'setVol', 'setFx']) {
      if ($(id)) $(id).addEventListener('change', applyAudioSettings);
    }

    // Game Over buttons
    if ($('goRetryBtn')) $('goRetryBtn').onclick = () => {
      closeAllModals();
      if (window.TetMarioGame) {
        const idx = window.TetMarioGame.getState().levelIndex;
        window.TetMarioGame.startCountdownLevel(idx);
      }
    };
    if ($('goQuitBtn')) $('goQuitBtn').onclick = () => showSummaryScreen();

    // Voluntary Quit HUD button & Confirm Dialog
    if ($('quitRunButton')) $('quitRunButton').onclick = () => api.openQuitConfirm();
    if ($('quitCancelBtn')) $('quitCancelBtn').onclick = () => {
      closeAllModals();
      if (window.TetMarioGame) window.TetMarioGame.resumeGame();
    };
    if ($('quitConfirmBtn')) $('quitConfirmBtn').onclick = () => showSummaryScreen();

    // Post-Summary & Post-Victory 3 Action Buttons
    for (const id of ['sumReplayBtn', 'vicReplayBtn']) {
      if ($(id)) $(id).onclick = () => {
        api.startNewSession();
        location.href = 'studio.html?fresh=1';
      };
    }
    for (const id of ['sumRankBtn', 'vicRankBtn']) {
      if ($(id)) $(id).onclick = () => api.openRecords();
    }
    for (const id of ['sumLobbyBtn', 'vicLobbyBtn']) {
      if ($(id)) $(id).onclick = () => {
        closeAllModals();
        if (window.TetMarioGame) window.TetMarioGame.openLobby();
      };
    }
  });
})();
