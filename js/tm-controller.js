// Google Teachable Machine 7-Class AI Controller — Decoupled Throttled Inference, EMA Smoothing, Hysteresis & Hold-to-Confirm Transition.
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const URL_STORAGE_KEY = 'tet-tm-model-url';
  const DEFAULT_MODEL_URL = 'https://teachablemachine.withgoogle.com/models/cAFHKG5z_/';
  const LEGACY_URLS = new Set([
    'https://teachablemachine.withgoogle.com/models/efUmmm5Rj/',
    'https://teachablemachine.withgoogle.com/models/38L33CO04/'
  ]);

  // Standardized 7 Classes (Exact order & Vietnamese display labels)
  const CLASSES = [
    { index: 1, id: 'idle',       cmd: '',        label: 'Đứng Yên',               charState: 'Đang đứng yên',        color: '#94a3b8' },
    { index: 2, id: 'right',      cmd: 'd',       label: 'Phải',                   charState: 'Đang di chuyển phải',  color: '#38bdf8' },
    { index: 3, id: 'left',       cmd: 'a',       label: 'Trái',                   charState: 'Đang di chuyển trái',  color: '#fb923c' },
    { index: 4, id: 'jump',       cmd: 'w',       label: 'Nhảy',                   charState: 'Đang nhảy',            color: '#facc15' },
    { index: 5, id: 'jump_right', cmd: 'wd',      label: 'Nhảy Phải',              charState: 'Đang nhảy sang phải',  color: '#4ade80' },
    { index: 6, id: 'jump_left',  cmd: 'wa',      label: 'Nhảy Trái',              charState: 'Đang nhảy sang trái',  color: '#a78bfa' },
    { index: 7, id: 'transition', cmd: 'restart', label: 'Chuyển màn / Chơi lại',  charState: 'Đang chờ xác nhận',    color: '#f43f5e' }
  ];
  const CLASS_BY_ID = Object.fromEntries(CLASSES.map(c => [c.id, c]));

  function normalizeLabel(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/đ/g, 'd')
      .trim()
      .replace(/[\s/+-]+/g, '_');
  }

  function mapLabelToClassId(className) {
    const k = normalizeLabel(className);
    if (!k) return 'idle';
    if (k.includes('chuyen_man') || k.includes('choi_lai') || k.includes('dau_x') || k.includes('transition') || k.includes('restart') || k.includes('replay') || k === 'x') return 'transition';
    if ((k.includes('nhay') || k.includes('jump')) && (k.includes('phai') || k.includes('right'))) return 'jump_right';
    if ((k.includes('nhay') || k.includes('jump')) && (k.includes('trai') || k.includes('left'))) return 'jump_left';
    if (k.includes('nhay') || k.includes('jump') || k === 'len' || k === 'up') return 'jump';
    if (k.includes('phai') || k.includes('right')) return 'right';
    if (k.includes('trai') || k.includes('left')) return 'left';
    if (k.includes('dung_yen') || k.includes('nen_trong') || k.includes('idle') || k.includes('background') || k.includes('none') || k.includes('cho')) return 'idle';
    return 'idle';
  }

  // ==================== INTERMEDIATE AI SIGNAL PROCESSOR ====================
  // Combines: EMA smoothing + Hysteresis + Movement hold-grace + Edge-triggered Jump + 1.0s Hold-to-Confirm Transition
  function createSignalProcessor(opts = {}) {
    const alpha = opts.alpha ?? 0.58;           // Fast 2-tick response while rejecting 1-frame spikes
    const graceMs = opts.graceMs ?? 420;        // Generous dip tolerance so running never stutters
    const transitionHoldMs = opts.transitionHoldMs ?? 1000;
    const transitionCooldownMs = opts.transitionCooldownMs ?? 2500;

    const ema = Object.fromEntries(CLASSES.map(c => [c.id, c.id === 'idle' ? 1 : 0]));
    let activeId = 'idle';
    let lastStrongMoveId = 'idle';
    let lastStrongMoveAt = 0;
    let jumpLatched = false;
    let transitionHoldStart = 0;
    let lastTransitionFireAt = 0;

    function reset() {
      for (const c of CLASSES) ema[c.id] = c.id === 'idle' ? 1 : 0;
      activeId = 'idle';
      lastStrongMoveId = 'idle';
      lastStrongMoveAt = 0;
      jumpLatched = false;
      transitionHoldStart = 0;
    }

    function update(rawProbsByClassId, nowMs, enterThresholdPct = 72) {
      const enterThresh = Math.max(0.5, Math.min(0.95, enterThresholdPct / 100));
      const exitThresh = Math.max(0.35, enterThresh - 0.20);

      // 1. EMA smoothing across all 7 canonical classes
      for (const c of CLASSES) {
        const raw = Math.max(0, Math.min(1, Number(rawProbsByClassId[c.id]) || 0));
        ema[c.id] = ema[c.id] * (1 - alpha) + raw * alpha;
      }

      // 2. Find top smoothed class
      let bestId = 'idle';
      let bestProb = -1;
      for (const c of CLASSES) {
        if (ema[c.id] > bestProb) {
          bestProb = ema[c.id];
          bestId = c.id;
        }
      }

      // 3. Class 7 (transition) hold-to-confirm gate (never fires on 1-frame spikes!)
      let transitionProgress = 0;
      let transitionTriggered = false;
      if (bestId === 'transition' && bestProb >= enterThresh) {
        if (!transitionHoldStart) transitionHoldStart = nowMs;
        const held = nowMs - transitionHoldStart;
        transitionProgress = Math.min(1, held / transitionHoldMs);
        if (held >= transitionHoldMs && (nowMs - lastTransitionFireAt) >= transitionCooldownMs) {
          transitionTriggered = true;
          lastTransitionFireAt = nowMs;
          transitionHoldStart = 0;
          transitionProgress = 1;
        }
        activeId = 'transition';
        jumpLatched = false;
        return {
          classId: 'transition',
          cmd: transitionTriggered ? 'restart' : '',
          jumpEdge: false,
          transitionTriggered,
          transitionProgress,
          confidence: bestProb,
          smoothed: { ...ema }
        };
      } else {
        transitionHoldStart = 0;
      }

      // 4. Hysteresis: stay in active class if still above exitThresh, otherwise switch if new class >= enterThresh
      const activeProb = ema[activeId] || 0;
      let resolvedId = activeId;
      if (bestId !== activeId && bestProb >= enterThresh) {
        resolvedId = bestId;
      } else if (activeProb < exitThresh) {
        if (bestProb >= enterThresh) resolvedId = bestId;
        else if ((activeId === 'left' || activeId === 'right') && (nowMs - lastStrongMoveAt) <= graceMs) {
          resolvedId = lastStrongMoveId;
        } else {
          resolvedId = 'idle';
        }
      }

      if ((resolvedId === 'left' || resolvedId === 'right') && ema[resolvedId] >= exitThresh) {
        lastStrongMoveId = resolvedId;
        lastStrongMoveAt = nowMs;
      }

      // 5. Edge-triggered jump gate: only fires jumpEdge=true on transition INTO a jump class
      const isJump = resolvedId === 'jump' || resolvedId === 'jump_left' || resolvedId === 'jump_right';
      let jumpEdge = false;
      if (isJump && !jumpLatched) {
        jumpEdge = true;
        jumpLatched = true;
      } else if (!isJump) {
        jumpLatched = false;
      }

      activeId = resolvedId;
      const meta = CLASS_BY_ID[resolvedId] || CLASS_BY_ID.idle;
      return {
        classId: resolvedId,
        cmd: meta.cmd,
        jumpEdge,
        transitionTriggered: false,
        transitionProgress: 0,
        confidence: ema[resolvedId] || 0,
        smoothed: { ...ema }
      };
    }

    return { update, reset, getState: () => ({ activeId, jumpLatched, smoothed: { ...ema } }) };
  }

  // Expose processor & 7-class definitions for automated testing
  if (typeof window !== 'undefined') {
    window.TetAISignal = { CLASSES, mapLabelToClassId, createSignalProcessor };
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CLASSES, mapLabelToClassId, createSignalProcessor };
    return;
  }

  // ==================== BROWSER RUNTIME CONTROLLER ====================
  let webcam = null, model = null, running = false, generation = 0, activeKind = 'pose';
  let previewCanvas = null, previewCtx = null;
  let timerId = null;
  let poseTestOnly = false;
  let lastInferenceMs = 0;
  let xHoldAccum = 0;
  const scripts = new Map();
  const signal = createSignalProcessor();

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

  function getThreshold() {
    const el = $('tmThreshold');
    const v = el ? Number(el.value) : 72;
    return Number.isFinite(v) ? Math.max(50, Math.min(95, v)) : 72;
  }

  function emitPose(detail) {
    window.dispatchEvent(new CustomEvent('tet-pose', { detail }));
  }
  function emitState(active) {
    window.dispatchEvent(new CustomEvent('tet-pose-state', { detail: { active } }));
  }
  function emitMetrics(inferenceMs, hz) {
    window.dispatchEvent(new CustomEvent('tet-ai-metrics', { detail: { inferenceMs, hz, active: running } }));
  }

  // Crossed-arms "X" fallback detector for 6-class Pose models (maps cleanly to Class 7 'transition')
  function isCrossedArmsX(pose) {
    if (!pose || !Array.isArray(pose.keypoints) || pose.keypoints.length < 11) return false;
    const ls = pose.keypoints[5], rs = pose.keypoints[6];
    const lw = pose.keypoints[9], rw = pose.keypoints[10];
    if (!ls || !rs || !lw || !rw) return false;
    if (ls.score < 0.3 || rs.score < 0.3 || lw.score < 0.3 || rw.score < 0.3) return false;
    const shoulderDx = ls.position.x - rs.position.x;
    const shoulderW = Math.abs(shoulderDx);
    if (shoulderW < 16) return false;
    const wristDx = lw.position.x - rw.position.x;
    if ((wristDx * shoulderDx) >= 0) return false;
    const shoulderY = (ls.position.y + rs.position.y) / 2;
    return Math.abs(lw.position.y - shoulderY) < shoulderW * 1.45 && Math.abs(rw.position.y - shoulderY) < shoulderW * 1.45;
  }

  let barNodes = [];
  let lastBarVals = [];
  let lastActiveBarIdx = -1;

  function render7ClassBars(smoothed, activeId, transitionProgress) {
    const box = $('tmClassBars');
    if (!box) return;
    if (box.childElementCount !== CLASSES.length) {
      box.replaceChildren();
      barNodes = [];
      lastBarVals = [];
      lastActiveBarIdx = -1;
      for (const c of CLASSES) {
        const row = document.createElement('div');
        row.className = 'tm-bar-row';
        row.innerHTML = `<span class="tm-bar-name">${c.index}. ${c.label}</span><div class="tm-bar-track"><div class="tm-bar-fill"></div></div><strong class="tm-bar-pct">0%</strong>`;
        box.appendChild(row);
        barNodes.push({ row, fill: row.querySelector('.tm-bar-fill'), pct: row.querySelector('.tm-bar-pct') });
        lastBarVals.push(-1);
      }
    }
    for (let idx = 0; idx < CLASSES.length; idx++) {
      const c = CLASSES[idx];
      const node = barNodes[idx];
      const val = c.id === 'transition' && transitionProgress > 0
        ? Math.round(transitionProgress * 100)
        : Math.round((smoothed[c.id] || 0) * 100);
      // Dirty-check + compositor-only transform: scaleX() avoids 7 CSS layout reflows per tick!
      if (lastBarVals[idx] !== val) {
        lastBarVals[idx] = val;
        node.fill.style.transform = `scaleX(${(val / 100).toFixed(3)})`;
        node.pct.textContent = val + '%';
      }
      const isAct = c.id === activeId;
      if (isAct && lastActiveBarIdx !== idx) {
        if (lastActiveBarIdx >= 0 && barNodes[lastActiveBarIdx]) barNodes[lastActiveBarIdx].row.classList.remove('is-active');
        node.row.classList.add('is-active');
        lastActiveBarIdx = idx;
      }
    }
  }

  function updateStatusReadout(result, inferenceMs) {
    const meta = CLASS_BY_ID[result.classId] || CLASS_BY_ID.idle;
    const pct = Math.round(result.confidence * 100);
    if ($('confidence')) $('confidence').value = pct;
    if ($('prediction')) {
      $('prediction').textContent = result.classId === 'transition'
        ? `${meta.label} · Giữ ${Math.round(result.transitionProgress * 100)}%`
        : `${meta.label} · ${pct}%`;
    }
    if ($('aiCharState')) {
      $('aiCharState').textContent = poseTestOnly
        ? `Chế độ thử tư thế (${meta.charState})`
        : meta.charState;
      $('aiCharState').style.color = meta.color;
    }
    if ($('aiSpeedReadout')) {
      $('aiSpeedReadout').textContent = `${Math.round(inferenceMs)} ms/lần`;
    }
    const holdBar = $('aiTransitionHold');
    if (holdBar) {
      if (result.transitionProgress > 0 && result.transitionProgress < 1) {
        holdBar.style.display = 'block';
        holdBar.textContent = `⏳ Giữ tư thế Chuyển màn / Chơi lại: ${Math.round(result.transitionProgress * 100)}%`;
      } else {
        holdBar.style.display = 'none';
      }
    }
  }

  function drawPosePreview(pose, activeId) {
    if (!previewCtx || !webcam || !webcam.canvas) return;
    try {
      previewCtx.drawImage(webcam.canvas, 0, 0, previewCanvas.width, previewCanvas.height);
      // Only draw heavy skeleton keypoints in Pose Test Mode to save CPU/GPU during gameplay
      if (poseTestOnly && activeKind === 'pose' && pose && Array.isArray(pose.keypoints) && typeof tmPose !== 'undefined') {
        tmPose.drawKeypoints(pose.keypoints, 0.5, previewCtx);
        tmPose.drawSkeleton(pose.keypoints, 0.5, previewCtx);
      }
      const meta = CLASS_BY_ID[activeId] || CLASS_BY_ID.idle;
      previewCtx.fillStyle = activeId === 'idle' ? 'rgba(15, 23, 42, 0.8)' : 'rgba(185, 28, 28, 0.9)';
      previewCtx.fillRect(6, 6, previewCanvas.width - 12, 24);
      previewCtx.strokeStyle = meta.color;
      previewCtx.lineWidth = 1.4;
      previewCtx.strokeRect(6, 6, previewCanvas.width - 12, 24);
      previewCtx.fillStyle = '#fff7e6';
      previewCtx.font = 'bold 11px "Segoe UI", sans-serif';
      previewCtx.textAlign = 'left';
      previewCtx.fillText(`${meta.index}. ${meta.label}`, 12, 22);
    } catch {}
  }

  function stop() {
    running = false;
    generation++;
    if (timerId) { clearTimeout(timerId); timerId = null; }
    signal.reset();
    xHoldAccum = 0;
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
    if ($('aiCharState')) $('aiCharState').textContent = 'Đang dùng bàn phím / chờ bật AI';
    if ($('aiSpeedReadout')) $('aiSpeedReadout').textContent = '—';
    if ($('aiTransitionHold')) $('aiTransitionHold').style.display = 'none';
    if ($('confidence')) $('confidence').value = 0;
    emitPose({ cmd: '', classId: 'idle', jumpEdge: false, transitionTriggered: false });
    emitState(false);
    emitMetrics(0, 0);
  }

  // Decoupled, adaptive throttled inference loop (runs ~10-12 Hz so game stays at 60 FPS!)
  async function inferenceTick(g) {
    if (!running || g !== generation) return;
    const t0 = performance.now();
    try {
      if (!webcam || !webcam.canvas || (webcam.webcam && (webcam.webcam.readyState < 2 || webcam.webcam.videoWidth === 0))) {
        timerId = setTimeout(() => inferenceTick(g), 100);
        return;
      }

      webcam.update();
      let predictions = [];
      let pose = null;
      if (activeKind === 'pose') {
        const res = await model.estimatePose(webcam.canvas);
        pose = res && res.pose ? res.pose : null;
        if (!res || !res.posenetOutput) {
          drawPosePreview(pose, 'idle');
          timerId = setTimeout(() => inferenceTick(g), 95);
          return;
        }
        predictions = await model.predict(res.posenetOutput);
      } else {
        predictions = await model.predict(webcam.canvas);
      }
      if (!running || g !== generation) return;

      lastInferenceMs = performance.now() - t0;

      // Aggregate model predictions into the 7 standardized classes
      const rawMap = Object.fromEntries(CLASSES.map(c => [c.id, 0]));
      let modelHasClass7 = false;
      for (const p of (predictions || [])) {
        const cid = mapLabelToClassId(p.className);
        if (cid === 'transition') modelHasClass7 = true;
        if (p.probability > rawMap[cid]) rawMap[cid] = p.probability;
      }
      // If model has 6 classes, bridge PoseNet crossed-arms "X" into Class 7 cleanly
      if (!modelHasClass7 && activeKind === 'pose') {
        if (isCrossedArmsX(pose)) xHoldAccum = Math.min(1, xHoldAccum + 0.34);
        else xHoldAccum = Math.max(0, xHoldAccum - 0.34);
        rawMap.transition = xHoldAccum;
      }

      const result = signal.update(rawMap, performance.now(), getThreshold());
      drawPosePreview(pose, result.classId);
      render7ClassBars(result.smoothed, result.classId, result.transitionProgress);
      updateStatusReadout(result, lastInferenceMs);

      // Adaptive delay: ~145ms (~5-6 Hz) during gameplay so WebGL PoseNet never chokes 60 FPS Canvas
      const baseDelay = poseTestOnly ? 95 : 145;
      const nextDelay = Math.max(baseDelay, Math.min(260, Math.round(lastInferenceMs * 2.2 + 80)));
      emitMetrics(lastInferenceMs, Math.round(1000 / Math.max(1, nextDelay + lastInferenceMs)));

      if (!poseTestOnly) {
        emitPose(result);
      } else {
        emitPose({ cmd: '', classId: 'idle', jumpEdge: false, transitionTriggered: false });
      }

      timerId = setTimeout(() => inferenceTick(g), nextDelay);
    } catch (e) {
      stop();
      if ($('aiStatus')) $('aiStatus').textContent = 'Webcam/AI tạm dừng an toàn: ' + formatError(e) + ' — Bạn vẫn có thể chơi bằng bàn phím!';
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
    if (/^\.?\/?[\w./-]+\/?$/.test(trimmed) && !trimmed.includes('..')) {
      return new URL(trimmed.replace(/\/?$/, '/'), location.href).href;
    }
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'teachablemachine.withgoogle.com' || !/^\/models\/[\w-]+\/?$/.test(parsed.pathname)) {
      throw new Error('URL cần có dạng https://teachablemachine.withgoogle.com/models/ID/ hoặc thư mục ./my_model/');
    }
    return parsed.origin + parsed.pathname.replace(/\/?$/, '/');
  }

  function formatError(e) {
    const raw = typeof e === 'string' ? e : (e && e.message) ? e.message : String(e || '');
    const name = e && e.name ? e.name : '';
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return 'Trang cần chạy qua HTTPS hoặc localhost để mở camera.';
    }
    if (name === 'NotReadableError' || /in use|Could not start video/i.test(raw)) {
      return 'Webcam đang bị ứng dụng hoặc tab khác chiếm dụng.';
    }
    if (name === 'NotFoundError' || /Requested device not found/i.test(raw)) {
      return 'Không tìm thấy webcam trên thiết bị này.';
    }
    if (name === 'NotAllowedError' || /denied|permission/i.test(raw)) {
      return 'Chưa cấp quyền Camera cho trình duyệt.';
    }
    return raw || 'Lỗi không xác định khi mở camera.';
  }

  async function startWithLoader(loaderFn, kind, g) {
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Trang cần chạy qua HTTPS hoặc localhost để mở camera.');
    }
    await ensureLibraries(kind);
    if (g !== generation) return;
    activeKind = kind;
    const loaded = await loaderFn();
    if (g !== generation) return;

    const lib = kind === 'image' ? tmImage : tmPose;
    // 160x160 webcam resolution cuts PoseNet pixel workload by ~56% vs 240x240 while keeping pose accuracy solid
    const size = 160;
    const cam = new lib.Webcam(size, size, true);
    await cam.setup();
    await cam.play();
    if (g !== generation) { cam.stop(); return; }

    webcam = cam;
    model = loaded;
    signal.reset();

    previewCanvas = document.createElement('canvas');
    previewCanvas.width = size;
    previewCanvas.height = size;
    previewCanvas.setAttribute('aria-label', 'Khung hình webcam Google Teachable Machine 7 lớp');
    previewCtx = previewCanvas.getContext('2d');
    if ($('cam')) $('cam').replaceChildren(previewCanvas);

    running = true;
    emitState(true);
    if ($('aiStatus')) {
      $('aiStatus').textContent = kind === 'pose'
        ? 'AI Pose 7 lớp đang hoạt động (tách luồng ~10Hz giúp game mượt 60 FPS).'
        : 'AI Image 7 lớp đang hoạt động (tách luồng chống lag).';
    }
    inferenceTick(g);
  }

  // Restore saved URL
  const urlInput = $('modelUrl');
  if (urlInput) {
    try {
      const savedUrl = localStorage.getItem(URL_STORAGE_KEY);
      if (savedUrl && !LEGACY_URLS.has(savedUrl)) urlInput.value = savedUrl;
      else {
        urlInput.value = DEFAULT_MODEL_URL;
        localStorage.setItem(URL_STORAGE_KEY, DEFAULT_MODEL_URL);
      }
    } catch { urlInput.value = DEFAULT_MODEL_URL; }
  }

  const threshSlider = $('tmThreshold');
  const threshLabel = $('tmThresholdVal');
  if (threshSlider && threshLabel) {
    threshSlider.addEventListener('input', () => { threshLabel.textContent = threshSlider.value + '%'; });
  }

  if ($('cameraStart')) {
    $('cameraStart').onclick = async () => {
      const localFilesInput = $('tmLocalFiles');
      const localFiles = localFilesInput && localFilesInput.files ? Array.from(localFilesInput.files) : [];
      const rawUrl = urlInput ? urlInput.value.trim() : '';
      if (!rawUrl && !localFiles.length) {
        if ($('aiStatus')) $('aiStatus').textContent = 'Hãy dán URL mô hình Teachable Machine hoặc chọn 3 tệp cục bộ.';
        return;
      }
      const g = ++generation;
      $('cameraStart').disabled = true;
      if ($('cameraStop')) $('cameraStop').disabled = false;
      if ($('aiStatus')) $('aiStatus').textContent = 'Đang nạp mô hình AI 7 lớp…';

      try {
        if (localFiles.length) {
          const modelFile = localFiles.find(f => f.name.endsWith('model.json'));
          const metaFile = localFiles.find(f => f.name.endsWith('metadata.json'));
          const weightsFile = localFiles.find(f => f.name.endsWith('.bin'));
          if (!modelFile || !metaFile || !weightsFile) throw new Error('Cần đủ 3 tệp: model.json, metadata.json, weights.bin.');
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
        if ($('aiStatus')) $('aiStatus').textContent = 'Không thể bật AI: ' + formatError(e) + ' — Hãy chơi bằng bàn phím!';
      }
    };
  }

  if ($('cameraStop')) {
    $('cameraStop').onclick = () => {
      stop();
      if ($('aiStatus')) $('aiStatus').textContent = 'Đã tắt Webcam AI. Đang điều khiển bằng bàn phím / cảm ứng.';
    };
  }

  if ($('aiCalibrateBtn')) {
    $('aiCalibrateBtn').onclick = () => {
      signal.reset();
      xHoldAccum = 0;
      if ($('aiStatus')) $('aiStatus').textContent = 'Đã hiệu chỉnh lại bộ lọc AI về trạng thái Đứng Yên.';
    };
  }

  if ($('aiTestModeBtn')) {
    $('aiTestModeBtn').onclick = () => {
      poseTestOnly = !poseTestOnly;
      $('aiTestModeBtn').textContent = poseTestOnly ? 'Đang thử tư thế (Bấm để chơi)' : 'Kiểm tra tư thế';
      $('aiTestModeBtn').setAttribute('aria-pressed', String(poseTestOnly));
      if (poseTestOnly) emitPose({ cmd: '', classId: 'idle', jumpEdge: false, transitionTriggered: false });
    };
  }

  if ($('aiKeyboardModeBtn')) {
    $('aiKeyboardModeBtn').onclick = () => {
      stop();
      if ($('aiStatus')) $('aiStatus').textContent = 'Đã chuyển sang chế độ Bàn phím & Cảm ứng.';
    };
  }

  window.addEventListener('pagehide', stop);
})();
