const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const audioSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'puzzle-audio.js'), 'utf8');

function createHarness(audioContextImpl) {
  let nextTimerId = 1;
  const intervals = new Map();
  const clearedIntervals = [];
  const windowObj = {};

  if (audioContextImpl) {
    windowObj.AudioContext = audioContextImpl;
  }

  const sandbox = {
    window: windowObj,
    setInterval(fn, ms) {
      const id = nextTimerId++;
      intervals.set(id, { fn, ms });
      return id;
    },
    clearInterval(id) {
      clearedIntervals.push(id);
      intervals.delete(id);
    },
    Math,
    Number,
    Boolean,
    Set,
    console
  };

  vm.createContext(sandbox);
  vm.runInContext(audioSrc, sandbox);

  return {
    audio: windowObj.TetAudio,
    intervals,
    clearedIntervals
  };
}

function createMockAudioContextClass() {
  const instances = [];

  class MockParam {
    constructor(val = 0) {
      this.value = val;
      this.events = [];
    }
    setValueAtTime(v, t) {
      this.value = v;
      this.events.push(['set', v, t]);
    }
    linearRampToValueAtTime(v, t) {
      this.value = v;
      this.events.push(['lin', v, t]);
    }
    exponentialRampToValueAtTime(v, t) {
      this.value = v;
      this.events.push(['exp', v, t]);
    }
  }

  class MockAudioContext {
    constructor() {
      this.state = 'suspended';
      this.currentTime = 0;
      this.destination = { kind: 'destination' };
      this.resumes = 0;
      this.gains = [];
      this.oscillators = [];
      instances.push(this);
    }
    resume() {
      this.resumes++;
      this.state = 'running';
      return Promise.resolve();
    }
    createGain() {
      const node = {
        gain: new MockParam(1),
        connections: [],
        connect(target) {
          this.connections.push(target);
        }
      };
      this.gains.push(node);
      return node;
    }
    createOscillator() {
      const osc = {
        type: 'sine',
        frequency: new MockParam(440),
        connections: [],
        startedAt: null,
        stoppedAt: null,
        connect(target) {
          this.connections.push(target);
        },
        start(t) {
          this.startedAt = t;
        },
        stop(t) {
          this.stoppedAt = t;
        }
      };
      this.oscillators.push(osc);
      return osc;
    }
  }

  return { MockAudioContext, instances };
}

// 1. Unsupported browser (no AudioContext)
{
  const { audio, intervals } = createHarness(null);
  assert.ok(audio, 'window.TetAudio must be defined');
  assert.equal(audio.init(), false);
  assert.equal(audio.play('jump'), false);
  audio.setVolume(0.8);
  audio.setEnabled(false);
  audio.update(true);
  assert.equal(intervals.size, 0, 'No timer should start without AudioContext');
}

// 2. AudioContext constructor throws
{
  const { audio, intervals } = createHarness(function ThrowingAudioContext() {
    throw new Error('Blocked by browser');
  });
  assert.equal(audio.init(), false);
  assert.equal(audio.play('gem'), false);
  audio.update(true);
  assert.equal(intervals.size, 0);
}

// 3. Normal lifecycle with mock Web Audio
{
  const { MockAudioContext, instances } = createMockAudioContextClass();
  const { audio, intervals, clearedIntervals } = createHarness(MockAudioContext);

  // Must NOT play or start timer before user gesture init()
  audio.update(true);
  assert.equal(intervals.size, 0, 'BGM timer must not start before init()');
  assert.equal(audio.play('jump'), false, 'SFX must not play before init()');
  assert.equal(instances.length, 0, 'AudioContext must not be created before init()');

  // First user gesture init()
  assert.equal(audio.init(), true);
  assert.equal(instances.length, 1);
  const ctx = instances[0];
  assert.equal(ctx.resumes, 1, 'Suspended AudioContext should be resumed on init()');
  assert.equal(intervals.size, 1, 'BGM timer should start after init() when already playing');

  // Prevent duplicate timers on repeated update(true) / init()
  audio.update(true);
  audio.update(true);
  audio.init();
  assert.equal(intervals.size, 1, 'BGM timer must never duplicate');
  assert.equal(instances.length, 1, 'AudioContext must be reused');

  // Tick BGM step -> emits oscillators
  const oscBeforeTick = ctx.oscillators.length;
  const activeTimer = [...intervals.values()][0];
  activeTimer.fn();
  assert.ok(ctx.oscillators.length > oscBeforeTick, 'BGM tick should emit notes');

  // Test all required SFX names
  const sfxList = ['jump', 'gem', 'switch', 'gate', 'death', 'win', 'level', 'interact'];
  for (const name of sfxList) {
    const before = ctx.oscillators.length;
    assert.equal(audio.play(name), true, `SFX "${name}" should return true`);
    assert.ok(ctx.oscillators.length > before, `SFX "${name}" should emit oscillator(s)`);
  }

  // Unknown SFX returns false without emitting oscillators
  const beforeUnknown = ctx.oscillators.length;
  assert.equal(audio.play('unknown_sfx'), false);
  assert.equal(ctx.oscillators.length, beforeUnknown);

  // Volume clamping
  const masterGain = ctx.gains[0];
  audio.setVolume(-0.5);
  assert.equal(masterGain.gain.value, 0);
  audio.setVolume(1.8);
  assert.equal(masterGain.gain.value, 1);
  audio.setVolume(0.4);
  assert.equal(masterGain.gain.value, 0.4);
  audio.setVolume(Number.NaN);
  assert.equal(masterGain.gain.value, 0.4);

  // Disable mutes gain, stops timer, and blocks SFX
  audio.setEnabled(false);
  assert.equal(masterGain.gain.value, 0);
  assert.equal(intervals.size, 0, 'Disabling audio must stop BGM timer');
  assert.ok(clearedIntervals.length >= 1);
  const beforeMutedPlay = ctx.oscillators.length;
  assert.equal(audio.play('jump'), false);
  assert.equal(ctx.oscillators.length, beforeMutedPlay);

  // Re-enable restores gain and restarts BGM when playing=true
  audio.setEnabled(true);
  assert.equal(masterGain.gain.value, 0.4);
  assert.equal(intervals.size, 1);

  // update(false) stops BGM timer cleanly
  audio.update(false);
  assert.equal(intervals.size, 0);
}

console.log('PASS: TetAudio API, gesture gate, no duplicate timers, mute/volume clamp, 8 SFX, unsupported fallback');
