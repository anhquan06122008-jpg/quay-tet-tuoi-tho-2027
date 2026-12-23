(() => {
  'use strict';

  const SFX_NAMES = new Set([
    'jump',
    'gem',
    'switch',
    'gate',
    'death',
    'win',
    'level',
    'interact',
    'brick',
    'powerup',
    'stomp',
    'flag',
    'spring'
  ]);

  // Cheerful D-major pentatonic melody inspired by Tết folk tunes.
  // 0 represents a short rest.
  const BGM_MELODY = [
    587.33, 659.25, 739.99, 880.00, 739.99, 659.25, 587.33, 0,
    440.00, 587.33, 659.25, 739.99, 659.25, 587.33, 440.00, 0,
    587.33, 739.99, 880.00, 987.77, 1174.66, 987.77, 880.00, 739.99,
    659.25, 739.99, 880.00, 659.25, 587.33, 493.88, 587.33, 0
  ];
  const BGM_BASS = [
    293.66, 0, 220.00, 0, 293.66, 0, 220.00, 0,
    220.00, 0, 293.66, 0, 329.63, 0, 220.00, 0,
    293.66, 0, 369.99, 0, 440.00, 0, 369.99, 0,
    329.63, 0, 220.00, 0, 293.66, 0, 293.66, 0
  ];
  const BGM_STEP_MS = 260;

  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let enabled = true;
  let volume = 0.55;
  let unlocked = false;
  let playing = false;
  let bgmTimer = null;
  let step = 0;

  function getAudioContextCtor() {
    if (typeof window === 'undefined') return null;
    return window.AudioContext || window.webkitAudioContext || null;
  }

  function clamp01(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return volume;
    return Math.max(0, Math.min(1, n));
  }

  function setParam(param, value, time) {
    if (!param) return;
    if (typeof param.setValueAtTime === 'function') {
      param.setValueAtTime(value, time);
    } else {
      param.value = value;
    }
  }

  function applyGain() {
    if (!ctx || !masterGain) return;
    const target = enabled ? volume : 0;
    try {
      setParam(masterGain.gain, target, ctx.currentTime || 0);
    } catch {
      try { masterGain.gain.value = target; } catch {}
    }
  }

  function safeResume() {
    if (!ctx || ctx.state !== 'suspended' || typeof ctx.resume !== 'function') return;
    try {
      const p = ctx.resume();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {}
  }

  function tone(freq, duration, opts = {}) {
    if (!ctx || !masterGain) return false;
    try {
      const now = (ctx.currentTime || 0) + (opts.delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = opts.type || 'triangle';
      setParam(osc.frequency, freq, now);
      if (opts.endFreq && typeof osc.frequency.exponentialRampToValueAtTime === 'function') {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), now + duration);
      } else if (opts.endFreq && typeof osc.frequency.linearRampToValueAtTime === 'function') {
        osc.frequency.linearRampToValueAtTime(Math.max(20, opts.endFreq), now + duration);
      }

      const peak = Math.max(0.0001, opts.gain == null ? 0.25 : opts.gain);
      setParam(gain.gain, 0.0001, now);
      if (typeof gain.gain.linearRampToValueAtTime === 'function') {
        gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.02, duration * 0.25));
      } else {
        gain.gain.value = peak;
      }
      if (typeof gain.gain.exponentialRampToValueAtTime === 'function') {
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      }

      osc.connect(gain);
      gain.connect(opts.bus || sfxGain || masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.03);
      return true;
    } catch {
      return false;
    }
  }

  function playMusicStep() {
    if (!ctx || !unlocked || !enabled || !playing) return;
    if (ctx.state === 'suspended') return;
    const idx = step % BGM_MELODY.length;
    step++;
    const mel = BGM_MELODY[idx];
    const bass = BGM_BASS[idx];
    if (mel > 0) {
      tone(mel, 0.22, { type: 'triangle', gain: 0.14, bus: musicGain });
    }
    if (bass > 0) {
      tone(bass, 0.24, { type: 'sine', gain: 0.09, bus: musicGain });
    }
  }

  function startMusic() {
    if (bgmTimer !== null) return;
    if (!ctx || !unlocked || !enabled || !playing) return;
    bgmTimer = setInterval(playMusicStep, BGM_STEP_MS);
  }

  function stopMusic() {
    if (bgmTimer === null) return;
    clearInterval(bgmTimer);
    bgmTimer = null;
  }

  function syncMusic() {
    if (ctx && unlocked && enabled && playing) {
      startMusic();
    } else {
      stopMusic();
    }
  }

  function init() {
    if (ctx) {
      unlocked = true;
      safeResume();
      applyGain();
      syncMusic();
      return true;
    }

    const AudioCtx = getAudioContextCtor();
    if (typeof AudioCtx !== 'function') {
      return false;
    }

    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      musicGain = ctx.createGain();
      sfxGain = ctx.createGain();
      setParam(musicGain.gain, 0.35, ctx.currentTime || 0);
      setParam(sfxGain.gain, 0.9, ctx.currentTime || 0);
      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(ctx.destination);
      unlocked = true;
      safeResume();
      applyGain();
      syncMusic();
      return true;
    } catch {
      ctx = null;
      masterGain = null;
      musicGain = null;
      sfxGain = null;
      unlocked = false;
      stopMusic();
      return false;
    }
  }

  function setEnabled(bool) {
    enabled = Boolean(bool);
    applyGain();
    syncMusic();
  }

  function setVolume(v) {
    volume = clamp01(v);
    applyGain();
  }

  function update(playingBool) {
    playing = Boolean(playingBool);
    syncMusic();
  }

  function play(name) {
    if (!enabled || !unlocked || !ctx || !SFX_NAMES.has(name)) return false;
    safeResume();

    switch (name) {
      case 'jump':
        return tone(260, 0.14, { type: 'triangle', endFreq: 560, gain: 0.24 });
      case 'gem':
        tone(880, 0.1, { type: 'sine', gain: 0.22 });
        return tone(1318.5, 0.18, { type: 'sine', gain: 0.2, delay: 0.06 });
      case 'switch':
        tone(320, 0.06, { type: 'square', gain: 0.12 });
        return tone(480, 0.08, { type: 'triangle', gain: 0.16, delay: 0.04 });
      case 'gate':
        tone(180, 0.28, { type: 'triangle', endFreq: 260, gain: 0.22 });
        return tone(270, 0.3, { type: 'sine', endFreq: 390, gain: 0.16, delay: 0.05 });
      case 'death':
        return tone(340, 0.38, { type: 'sawtooth', endFreq: 110, gain: 0.18 });
      case 'win': {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        let ok = false;
        notes.forEach((f, i) => {
          ok = tone(f, 0.22, { type: 'triangle', gain: 0.22, delay: i * 0.08 }) || ok;
        });
        return ok;
      }
      case 'level': {
        const notes = [440, 587.33, 739.99, 880];
        let ok = false;
        notes.forEach((f, i) => {
          ok = tone(f, 0.18, { type: 'triangle', gain: 0.2, delay: i * 0.07 }) || ok;
        });
        return ok;
      }
      case 'interact':
        return tone(520, 0.09, { type: 'sine', endFreq: 660, gain: 0.18 });
      case 'brick':
        tone(190, 0.08, { type: 'square', endFreq: 110, gain: 0.18 });
        return tone(340, 0.06, { type: 'triangle', endFreq: 160, gain: 0.14, delay: 0.03 });
      case 'powerup': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        let ok = false;
        notes.forEach((f, i) => {
          ok = tone(f, 0.12, { type: 'triangle', gain: 0.22, delay: i * 0.055 }) || ok;
        });
        return ok;
      }
      case 'stomp':
        tone(240, 0.09, { type: 'square', endFreq: 520, gain: 0.2 });
        return tone(620, 0.08, { type: 'triangle', gain: 0.16, delay: 0.04 });
      case 'spring':
        return tone(220, 0.22, { type: 'sine', endFreq: 880, gain: 0.26 });
      case 'flag': {
        const notes = [440, 554.37, 659.25, 880, 1108.73];
        let ok = false;
        notes.forEach((f, i) => {
          ok = tone(f, 0.16, { type: 'triangle', gain: 0.24, delay: i * 0.07 }) || ok;
        });
        return ok;
      }
      default:
        return false;
    }
  }

  const api = {
    init,
    setEnabled,
    setVolume,
    play,
    update
  };

  if (typeof window !== 'undefined') {
    window.TetAudio = api;
  }
})();
