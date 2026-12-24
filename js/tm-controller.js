// Google Teachable Machine controller (Pose & Image models, Cloud URL, Local ./my_model/, or File Upload).
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const URL_STORAGE_KEY = 'tet-tm-model-url';
  let webcam = null, model = null, running = false, generation = 0, activeKind = 'pose';
  let previewCanvas = null, previewCtx = null;
  const scripts = new Map();

  function loadScript(src) {
    if (!scripts.has(src)) {
      scripts.set(src, new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = () => { scripts.delete(src); s.remove(); reject(new Error('Không tải được thư viện Google Teachable Machine.')); };
        document.head.append(s);
      }));
    }
    return scripts.get(src);
  }

  // Flexible Vietnamese & English class label mapping (supports 6-class & 4-class models)
  const LABEL_MAP = {
    nen_trong: '', cho_luot: '', dung_yen: '', idle: '', background: '', none: '', cho: '',
    trai: 'a', di_trai: 'a', sang_trai: 'a', left: 'a',
    phai: 'd', di_phai: 'd', sang_phai: 'd', right: 'd',
    nhay_trai: 'wa', nhay_qua_trai: 'wa', jump_left: 'wa',
    nhay_phai: 'wd', nhay_qua_phai: 'wd', jump_right: 'wd',
    nhay_thang: 'w', nhay_thang_dung: 'w', nhay: 'w', nhay_len: 'w', len: 'w', jump: 'w', up: 'w',
    cui: 's', xuong: 's', down: 's',
    choi_lai: 'restart', dau_x: 'restart', x: 'restart', replay: 'restart', restart: 'restart',
    doi_nguoi: 'tab'
  };

  function normalizeLabel(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/đ/g, 'd')
      .trim()
      .replace(/[\s-]+/g, '_');
  }

  function mapCommand(className) {
    const key = normalizeLabel(className);
    if (key in LABEL_MAP) return LABEL_MAP[key];
    if ((key.includes('nhay') || key.includes('jump')) && (key.includes('trai') || key.includes('left'))) return 'wa';
    if ((key.includes('nhay') || key.includes('jump')) && (key.includes('phai') || key.includes('right'))) return 'wd';
    if (key.includes('nhay') || key.includes('jump')) return 'w';
    if (key.includes('trai') || key.includes('left')) return 'a';
    if (key.includes('phai') || key.includes('right')) return 'd';
    if (key.includes('cui') || key.includes('down')) return 's';
    if (key.includes('choi_lai') || key.includes('dau_x') || key.includes('restart') || key.includes('replay') || key === 'x') return 'restart';
    if (key.includes('doi')) return 'tab';
    return '';
  }

  function getThreshold() {
    const el = $('tmThreshold');
    const v = el ? Number(el.value) : 75;
    return Number.isFinite(v) ? Math.max(50, Math.min(95, v)) : 75;
  }

  function emit(cmd) {
    window.dispatchEvent(new CustomEvent('tet-pose', { detail: cmd }));
  }
  let lastRawCmd = '', stableCount = 0, activeCmd = '';
  function emitStable(cmd) {
    if (cmd === lastRawCmd) stableCount++;
    else { lastRawCmd = cmd; stableCount = 1; }
    if (stableCount >= 2) {
      activeCmd = cmd;
      emit(cmd);
    }
  }

  function renderClassBars(predictions) {
    const box = $('tmClassBars');
    if (!box) return;
    if (!predictions || !predictions.length) { box.replaceChildren(); return; }
    if (box.childElementCount !== predictions.length) {
      box.replaceChildren();
      for (const p of predictions) {
        const row = document.createElement('div');
        row.className = 'tm-bar-row';
        const name = document.createElement('span');
        name.className = 'tm-bar-name';
        name.textContent = p.className;
        const track = document.createElement('div');
        track.className = 'tm-bar-track';
        const fill = document.createElement('div');
        fill.className = 'tm-bar-fill';
        track.appendChild(fill);
        const pct = document.createElement('strong');
        pct.className = 'tm-bar-pct';
        row.append(name, track, pct);
        box.appendChild(row);
      }
    }
    const thresh = getThreshold();
    predictions.forEach((p, idx) => {
      const row = box.children[idx];
      const pctVal = Math.round(p.probability * 100);
      row.querySelector('.tm-bar-name').textContent = p.className;
      row.querySelector('.tm-bar-fill').style.width = pctVal + '%';
      row.querySelector('.tm-bar-pct').textContent = pctVal + '%';
      row.classList.toggle('is-active', pctVal >= thresh);
    });
  }

  const CMD_BADGE = {
    '': '● ĐỨNG YÊN',
    a: '← CHẠY TRÁI',
    d: 'CHẠY PHẢI →',
    w: '↑ NHẢY',
    wa: '↖ NHẢY TRÁI',
    wd: '↗ NHẢY PHẢI',
    s: '↓ CÚI',
    restart: '↺ CHƠI LẠI (X)'
  };

  function emitState(active) {
    window.dispatchEvent(new CustomEvent('tet-pose-state', { detail: { active } }));
  }

  // Detect crossed-arms "X" gesture directly from PoseNet 17 keypoints (no retraining needed!)
  let xHoldFrames = 0;
  function isCrossedArmsX(pose) {
    if (!pose || !Array.isArray(pose.keypoints) || pose.keypoints.length < 11) return false;
    const ls = pose.keypoints[5], rs = pose.keypoints[6];
    const lw = pose.keypoints[9], rw = pose.keypoints[10];
    if (!ls || !rs || !lw || !rw) return false;
    if (ls.score < 0.3 || rs.score < 0.3 || lw.score < 0.3 || rw.score < 0.3) return false;
    const shoulderDx = ls.position.x - rs.position.x;
    const shoulderW = Math.abs(shoulderDx);
    if (shoulderW < 18) return false;
    const wristDx = lw.position.x - rw.position.x;
    // Arms crossed: left & right wrists swap sides relative to shoulders
    if ((wristDx * shoulderDx) >= 0) return false;
    // Wrists must be in chest/shoulder vertical zone
    const shoulderY = (ls.position.y + rs.position.y) / 2;
    const leftInChest = Math.abs(lw.position.y - shoulderY) < shoulderW * 1.45;
    const rightInChest = Math.abs(rw.position.y - shoulderY) < shoulderW * 1.45;
    return leftInChest && rightInChest;
  }

  function stop() {
    running = false;
    generation++;
    activeCmd = ''; lastRawCmd = ''; stableCount = 0; xHoldFrames = 0;
    if (webcam) {
      try { webcam.stop(); } catch {}
      webcam = null;
    }
    model = null;
    previewCanvas = null;
    previewCtx = null;
    if ($('cam')) $('cam').replaceChildren();
    if ($('tmClassBars')) $('tmClassBars').replaceChildren();
    if ($('cameraStart')) $('cameraStart').disabled = false;
    if ($('cameraStop')) $('cameraStop').disabled = true;
    if ($('prediction')) $('prediction').textContent = 'Chưa nhận diện';
    if ($('confidence')) $('confidence').value = 0;
    emit('');
    emitState(false);
  }

  function drawPosePreview(pose) {
    if (!previewCtx || !webcam || !webcam.canvas) return;
    try {
      previewCtx.drawImage(webcam.canvas, 0, 0, previewCanvas.width, previewCanvas.height);
      if (activeKind === 'pose' && pose && Array.isArray(pose.keypoints) && typeof tmPose !== 'undefined') {
        tmPose.drawKeypoints(pose.keypoints, 0.5, previewCtx);
        tmPose.drawSkeleton(pose.keypoints, 0.5, previewCtx);
      }
      // Live command HUD pill on top of webcam preview
      const label = CMD_BADGE[activeCmd] || '● ĐỨNG YÊN';
      previewCtx.fillStyle = activeCmd ? 'rgba(185, 28, 28, 0.88)' : 'rgba(15, 23, 42, 0.78)';
      previewCtx.fillRect(6, 6, 124, 24);
      previewCtx.strokeStyle = '#facc15';
      previewCtx.lineWidth = 1.2;
      previewCtx.strokeRect(6, 6, 124, 24);
      previewCtx.fillStyle = '#fef08a';
      previewCtx.font = 'bold 12px "Segoe UI", sans-serif';
      previewCtx.textAlign = 'left';
      previewCtx.fillText(label, 12, 22);
    } catch {}
  }

  async function loop(g) {
    if (!running || g !== generation) return;
    try {
      if (!webcam || !webcam.canvas || (webcam.webcam && (webcam.webcam.readyState < 2 || webcam.webcam.videoWidth === 0))) {
        requestAnimationFrame(() => loop(g));
        return;
      }
      webcam.update();
      let predictions = [];
      let pose = null;
      if (activeKind === 'pose') {
        const res = await model.estimatePose(webcam.canvas);
        pose = res && res.pose ? res.pose : null;
        if (!res || !res.posenetOutput) {
          drawPosePreview(pose);
          requestAnimationFrame(() => loop(g));
          return;
        }
        predictions = await model.predict(res.posenetOutput);
      } else {
        predictions = await model.predict(webcam.canvas);
      }
      if (!running || g !== generation) return;
      drawPosePreview(pose);
      if (!Array.isArray(predictions) || !predictions.length) {
        requestAnimationFrame(() => loop(g));
        return;
      }
      const best = predictions.reduce((a, b) => a.probability > b.probability ? a : b);
      const pct = Math.round(best.probability * 100);
      const thresh = getThreshold();
      if (activeKind === 'pose' && isCrossedArmsX(pose)) {
        xHoldFrames = Math.min(6, xHoldFrames + 1);
      } else {
        xHoldFrames = Math.max(0, xHoldFrames - 1);
      }
      const xProb = activeKind === 'pose' ? xHoldFrames / 6 : 0;
      const displayPreds = activeKind === 'pose'
        ? [...predictions, { className: 'Dấu X', probability: xProb }]
        : predictions;
      renderClassBars(displayPreds);

      if (xHoldFrames >= 6) {
        if ($('confidence')) $('confidence').value = 100;
        if ($('prediction')) $('prediction').textContent = 'Dấu X (Chơi lại) · 100%';
        activeCmd = 'restart';
        emit('restart');
        xHoldFrames = 0;
      } else {
        if ($('confidence')) $('confidence').value = pct;
        if ($('prediction')) {
          $('prediction').textContent = pct >= thresh
            ? `${best.className} · ${pct}%`
            : `Đang chờ (${best.className} · ${pct}%)`;
        }
        emitStable(pct >= thresh ? mapCommand(best.className) : '');
      }
      requestAnimationFrame(() => loop(g));
    } catch (e) {
      stop();
      if ($('aiStatus')) $('aiStatus').textContent = 'Lỗi nhận diện: ' + formatError(e);
    }
  }

  async function detectModelKindFromMeta(meta) {
    const selected = $('tmModelType') ? $('tmModelType').value : 'auto';
    if (selected === 'pose' || selected === 'image') return selected;
    const pkg = String(meta?.packageName || '').toLowerCase();
    if (pkg.includes('image')) return 'image';
    if (pkg.includes('pose')) return 'pose';
    if (meta && meta.imageSize && !meta.modelSettings) return 'image';
    return 'pose';
  }

  async function ensureLibraries(kind) {
    await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.3.1/dist/tf.min.js');
    if (kind === 'image') {
      await loadScript('https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8.6/dist/teachablemachine-image.min.js');
    } else {
      await loadScript('https://cdn.jsdelivr.net/npm/@teachablemachine/pose@0.8.6/dist/teachablemachine-pose.min.js');
    }
  }

  function resolveModelBaseUrl(rawInput) {
    const trimmed = rawInput.trim();
    // Allow relative local folder like ./my_model/ or my_model/
    if (/^\.?\/?[\w./-]+\/?$/.test(trimmed) && !trimmed.includes('..')) {
      const normalized = trimmed.replace(/\/?$/, '/');
      return new URL(normalized, location.href).href;
    }
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'teachablemachine.withgoogle.com' || !/^\/models\/[\w-]+\/?$/.test(parsed.pathname)) {
      throw new Error('URL cần có dạng https://teachablemachine.withgoogle.com/models/ID/ hoặc thư mục cục bộ ./my_model/');
    }
    return parsed.origin + parsed.pathname.replace(/\/?$/, '/');
  }

  function formatError(e) {
    const raw = typeof e === 'string' ? e : (e && e.message) ? e.message : String(e || '');
    const name = e && e.name ? e.name : '';
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return 'Trình duyệt chặn webcam vì trang chưa chạy qua HTTPS hoặc http://localhost:8765 (không mở trực tiếp bằng file://).';
    }
    if (name === 'NotReadableError' || /in use|Could not start video/i.test(raw)) {
      return 'Webcam đang bị tab hoặc ứng dụng khác sử dụng (hãy tắt camera ở tab Teachable Machine hoặc ứng dụng khác rồi thử lại).';
    }
    if (name === 'NotFoundError' || /Requested device not found/i.test(raw)) {
      return 'Không tìm thấy thiết bị webcam trên máy tính này.';
    }
    if (name === 'NotAllowedError' || /denied|permission|Could not open your camera/i.test(raw)) {
      return 'Không mở được webcam: bạn chưa cấp quyền camera cho trang này, hoặc camera đang bị tab/ứng dụng khác chiếm dụng. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ → Cho phép Camera rồi thử lại.';
    }
    return raw || 'Không rõ nguyên nhân. Hãy kiểm tra quyền camera và thử lại.';
  }

  async function startWithLoader(loaderFn, kind, g) {
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Trình duyệt chặn webcam vì trang chưa chạy qua HTTPS hoặc http://localhost:8765 (không mở trực tiếp bằng file://).');
    }
    await ensureLibraries(kind);
    if (g !== generation) return;
    activeKind = kind;
    const loaded = await loaderFn();
    if (g !== generation) return;

    const lib = kind === 'image' ? tmImage : tmPose;
    const size = 240;
    const cam = new lib.Webcam(size, size, true);
    await cam.setup();
    await cam.play();
    if (g !== generation) { cam.stop(); return; }

    webcam = cam;
    model = loaded;

    previewCanvas = document.createElement('canvas');
    previewCanvas.width = size;
    previewCanvas.height = size;
    previewCanvas.setAttribute('aria-label', 'Khung hình webcam Google Teachable Machine');
    previewCtx = previewCanvas.getContext('2d');
    if ($('cam')) $('cam').replaceChildren(previewCanvas);

    running = true;
    emitState(true);
    if ($('aiStatus')) {
      $('aiStatus').textContent = kind === 'pose'
        ? 'Webcam Pose AI đang hoạt động (có khung xương). Giữ đủ phần thân trong khung.'
        : 'Webcam Image AI đang hoạt động. Giữ cử chỉ rõ ràng trước camera.';
    }
    loop(g);
  }

  const DEFAULT_MODEL_URL = 'https://teachablemachine.withgoogle.com/models/38L33CO04/';
  const LEGACY_URLS = new Set(['https://teachablemachine.withgoogle.com/models/efUmmm5Rj/']);
  // Restore saved URL, auto-upgrading legacy 24-sample default to the new 2347-sample model
  const urlInput = $('modelUrl');
  if (urlInput) {
    try {
      const savedUrl = localStorage.getItem(URL_STORAGE_KEY);
      if (savedUrl && !LEGACY_URLS.has(savedUrl)) {
        urlInput.value = savedUrl;
      } else {
        urlInput.value = DEFAULT_MODEL_URL;
        localStorage.setItem(URL_STORAGE_KEY, DEFAULT_MODEL_URL);
      }
    } catch {
      urlInput.value = DEFAULT_MODEL_URL;
    }
  }

  const threshSlider = $('tmThreshold');
  const threshLabel = $('tmThresholdVal');
  if (threshSlider && threshLabel) {
    threshSlider.addEventListener('input', () => {
      threshLabel.textContent = threshSlider.value + '%';
    });
  }

  if ($('cameraStart')) {
    $('cameraStart').onclick = async () => {
      const localFilesInput = $('tmLocalFiles');
      const localFiles = localFilesInput && localFilesInput.files ? Array.from(localFilesInput.files) : [];
      const rawUrl = urlInput ? urlInput.value.trim() : '';

      if (!rawUrl && !localFiles.length) {
        if ($('aiStatus')) $('aiStatus').textContent = 'Hãy dán URL mô hình Teachable Machine (hoặc chọn 3 tệp model.json, metadata.json, weights.bin).';
        return;
      }

      const g = ++generation;
      $('cameraStart').disabled = true;
      if ($('cameraStop')) $('cameraStop').disabled = false;
      if ($('aiStatus')) $('aiStatus').textContent = 'Đang tải mô hình Google Teachable Machine…';

      try {
        if (localFiles.length) {
          const modelFile = localFiles.find(f => f.name.endsWith('model.json'));
          const metaFile = localFiles.find(f => f.name.endsWith('metadata.json'));
          const weightsFile = localFiles.find(f => f.name.endsWith('.bin'));
          if (!modelFile || !metaFile || !weightsFile) {
            throw new Error('Cần chọn đủ 3 tệp: model.json, metadata.json và weights.bin.');
          }
          const meta = JSON.parse(await metaFile.text());
          const kind = await detectModelKindFromMeta(meta);
          await startWithLoader(() => (kind === 'image' ? tmImage : tmPose).loadFromFiles(modelFile, weightsFile, metaFile), kind, g);
        } else {
          const baseUrl = resolveModelBaseUrl(rawUrl);
          try { localStorage.setItem(URL_STORAGE_KEY, rawUrl); } catch {}
          let meta = {};
          try {
            const resp = await fetch(baseUrl + 'metadata.json');
            if (resp.ok) meta = await resp.json();
          } catch {}
          const kind = await detectModelKindFromMeta(meta);
          await startWithLoader(() => (kind === 'image' ? tmImage : tmPose).load(baseUrl + 'model.json', baseUrl + 'metadata.json'), kind, g);
        }
      } catch (e) {
        stop();
        if ($('aiStatus')) $('aiStatus').textContent = 'Không thể kết nối: ' + formatError(e);
      }
    };
  }

  if ($('cameraStop')) {
    $('cameraStop').onclick = () => {
      stop();
      if ($('aiStatus')) $('aiStatus').textContent = 'Webcam đã tắt.';
    };
  }

  window.addEventListener('pagehide', stop);
})();
