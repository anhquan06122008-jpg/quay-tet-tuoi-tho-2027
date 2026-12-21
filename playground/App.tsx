// tslint:disable
/* eslint-disable */
import {
  Clock,
  HelpCircle,
  Home,
  Menu,
  Play,
  RotateCw,
  Shield,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ASSETS_MANIFEST, BACKGROUND_MUSIC_URL, getConfig, THEME} from './constants';
import {
  CharacterSim,
  drawAmbientMotes,
  drawBlossomBranches,
  drawCharacters,
  drawConduit,
  drawExits,
  drawGateHousing,
  drawGems,
  drawGoatMedallion,
  drawHangingLanterns,
  drawLift,
  drawLiftRails,
  drawLotusGate,
  drawParticles,
  drawPlatforms,
  drawPoolsBack,
  drawPoolsFront,
  drawPressurePlate,
  drawSceneFinishOverlay,
  GemSim,
  Particle,
  SpriteRenderers,
} from './gameRenderer';
import {
  ElementType,
  GEM_SPAWNS,
  getExitShrines,
  getLiftDef,
  getLotusGateDef,
  PLAYER_HITBOX,
  PRESSURE_PLATE,
  ROOM_PLATFORMS,
  ROOM_POOLS,
  SPAWN_POINTS,
} from './levelData';
import {SpriteActionConfig, SpriteRenderer} from './SpriteRenderer';
import {
  createTouchState,
  FloatingStick,
  HoldButton,
  shapeAxis,
  TapButton,
  useTouchMode,
  useTouchReset,
} from './TouchControls';
import BackgroundMusic from './utils/BackgroundMusic';
import {
  createFixedStepper,
  drawBackground,
  formatTime,
  gameAudio,
  GameState,
  MenuOverlay,
  Overlay,
  prepareCanvas,
  useAssets,
  useInput,
  usePageVisibility,
} from './utils/helper';
import {
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/usePlayground';

interface CustomWindow extends Window {
  canHandleBackKey?: boolean;
}

const TOTAL_LEVELS = 1;
const TOTAL_GEMS_PER_ELEMENT = 3;

const CANCEL_NEXT_STATUS: Partial<
  Record<GameState['status'], GameState['status']>
> = {
  GAME_OVER: 'START',
  VICTORY: 'START',
  LEVEL_COMPLETE: 'START',
};

function createSpriteRenderers(): SpriteRenderers {
  const emberCfg: Record<string, SpriteActionConfig> = {
    idle: {
      imageUrl: 'assets/images/ember_spirit_idle.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 8,
      loop: true,
      contentBox: {x: 167, y: 40, width: 185, height: 390},
      anchor: 'grounded',
    },
    run: {
      imageUrl: 'assets/images/ember_spirit_run.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 16,
      loop: true,
      contentBox: {x: 109, y: 40, width: 276, height: 414},
      anchor: 'grounded',
    },
    jump: {
      imageUrl: 'assets/images/ember_spirit_jump.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 16,
      loop: false,
      contentBox: {x: 121, y: 40, width: 249, height: 393},
      anchor: 'grounded',
    },
  };

  const rippleCfg: Record<string, SpriteActionConfig> = {
    idle: {
      imageUrl: 'assets/images/ripple_spirit_idle.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 8,
      loop: true,
      contentBox: {x: 60, y: 42, width: 316, height: 430},
      anchor: 'grounded',
    },
    run: {
      imageUrl: 'assets/images/ripple_spirit_run.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 16,
      loop: true,
      contentBox: {x: 46, y: 47, width: 338, height: 425},
      anchor: 'grounded',
    },
    jump: {
      imageUrl: 'assets/images/ripple_spirit_jump.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 16,
      loop: false,
      contentBox: {x: 45, y: 41, width: 363, height: 431},
      anchor: 'grounded',
    },
  };

  const crimsonGemCfg: Record<string, SpriteActionConfig> = {
    idle: {
      imageUrl: 'assets/images/crimson_gem_idle.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 8,
      loop: true,
      contentBox: {x: 118, y: 40, width: 274, height: 424},
      anchor: 'center',
    },
    other: {
      imageUrl: 'assets/images/crimson_gem_other.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 10,
      loop: true,
      contentBox: {x: 118, y: 40, width: 274, height: 424},
      anchor: 'center',
    },
  };

  const cyanGemCfg: Record<string, SpriteActionConfig> = {
    idle: {
      imageUrl: 'assets/images/cyan_gem_idle.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 8,
      loop: true,
      contentBox: {x: 63, y: 40, width: 407, height: 428},
      anchor: 'center',
    },
    other: {
      imageUrl: 'assets/images/cyan_gem_other.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 10,
      loop: true,
      contentBox: {x: 63, y: 40, width: 407, height: 428},
      anchor: 'center',
    },
  };

  const crimsonExitCfg: Record<string, SpriteActionConfig> = {
    idle: {
      imageUrl: 'assets/images/crimson_exit_idle.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 8,
      loop: true,
      contentBox: {x: 93, y: 38, width: 292, height: 431},
      anchor: 'grounded',
    },
    other: {
      imageUrl: 'assets/images/crimson_exit_other.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 10,
      loop: true,
      contentBox: {x: 93, y: 38, width: 292, height: 431},
      anchor: 'grounded',
    },
  };

  const cyanExitCfg: Record<string, SpriteActionConfig> = {
    idle: {
      imageUrl: 'assets/images/cyan_exit_idle.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 8,
      loop: true,
      contentBox: {x: 140, y: 38, width: 200, height: 431},
      anchor: 'grounded',
    },
    other: {
      imageUrl: 'assets/images/cyan_exit_other.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 10,
      loop: true,
      contentBox: {x: 140, y: 38, width: 200, height: 431},
      anchor: 'grounded',
    },
  };

  const lanternCfg: Record<string, SpriteActionConfig> = {
    idle: {
      imageUrl: 'assets/images/tet_lantern_idle.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 8,
      loop: true,
      contentBox: {x: 146, y: 38, width: 220, height: 431},
      anchor: 'center',
    },
    other: {
      imageUrl: 'assets/images/tet_lantern_other.webp',
      frameWidth: 512,
      frameHeight: 512,
      totalFrames: 16,
      fps: 10,
      loop: true,
      contentBox: {x: 146, y: 38, width: 220, height: 431},
      anchor: 'center',
    },
  };

  return {
    ember: new SpriteRenderer(emberCfg),
    ripple: new SpriteRenderer(rippleCfg),
    crimsonGem: new SpriteRenderer(crimsonGemCfg),
    cyanGem: new SpriteRenderer(cyanGemCfg),
    crimsonExit: new SpriteRenderer(crimsonExitCfg),
    cyanExit: new SpriteRenderer(cyanExitCfg),
    lantern: new SpriteRenderer(lanternCfg),
  };
}

function createInitialCharacter(element: ElementType): CharacterSim {
  const spawn = SPAWN_POINTS[element];
  return {
    element,
    x: spawn.x,
    y: spawn.y,
    width: PLAYER_HITBOX.width,
    height: PLAYER_HITBOX.height,
    vx: 0,
    vy: 0,
    facing: 'right',
    isGrounded: true,
    wasGrounded: true,
    onLift: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    squashX: 1,
    squashY: 1,
    inExit: false,
    alive: true,
    animState: {currentAction: 'idle', currentFrame: 0, timer: 0},
  };
}

function createInitialGems(): GemSim[] {
  return GEM_SPAWNS.map((g, i) => ({
    id: g.id,
    element: g.element,
    x: g.x,
    y: g.y,
    collected: false,
    bobPhase: i * 1.1,
    animState: {currentAction: 'other', currentFrame: i % 16, timer: 0},
  }));
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepperRef = useRef<ReturnType<typeof createFixedStepper>>();
  const renderersRef = useRef<SpriteRenderers | null>(null);
  if (!renderersRef.current) {
    renderersRef.current = createSpriteRenderers();
  }

  // --- GLOBAL PAUSE / CANCEL STATE (Do not remove) ---
  const lastCancelRef = useRef(false);

  // --- PLAYGROUND SDK INTEGRATION ---
  const {sdk, isReady} = usePlayground();
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');

  // --- ASSETS ---
  const {assets, isReady: assetsReady} = useAssets(ASSETS_MANIFEST);
  const isPageVisible = usePageVisibility();

  const canvasWidth = getConfig('baseCanvasWidth') as number;
  const canvasHeight = getConfig('baseCanvasHeight') as number;

  // --- TOUCH INPUT ---
  const touchRef = useRef(createTouchState());
  const showTouchControls = useTouchMode(touchRef);

  // --- FONTS INJECTION ---
  useEffect(() => {
    const id = 'tet-lantern-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Fredoka:wght@500;600;700&display=swap';
    document.head.appendChild(link);
  }, []);

  // --- AUDIO PREFS (persisted locally) ---
  const [isMusicMuted, setIsMusicMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tet_cave_music_muted') === '1';
    } catch {
      return false;
    }
  });
  const [isSfxMuted, setIsSfxMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tet_cave_sfx_muted') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    gameAudio.setVolume(getConfig('defaultSfxVolume') as number);
    gameAudio.setMuted(isSfxMuted);
  }, [isSfxMuted]);

  const toggleMusicMute = useCallback(() => {
    setIsMusicMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('tet_cave_music_muted', next ? '1' : '0');
      } catch {}
      return next;
    });
  }, []);

  const toggleSfxMute = useCallback(() => {
    const next = gameAudio.toggleMute();
    setIsSfxMuted(next);
    try {
      localStorage.setItem('tet_cave_sfx_muted', next ? '1' : '0');
    } catch {}
  }, []);

  // --- OVERLAY UI STATE ---
  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [assistOn, setAssistOn] = useState(false);
  const assistOnRef = useRef(assistOn);
  assistOnRef.current = assistOn;

  // --- HUD REACTIVE SNAPSHOT ---
  const [hud, setHud] = useState<{
    active: ElementType;
    emberGems: number;
    rippleGems: number;
    elapsed: number;
    gateOpen: boolean;
    resets: number;
    emberInExit: boolean;
    rippleInExit: boolean;
  }>({
    active: 'ember',
    emberGems: 0,
    rippleGems: 0,
    elapsed: 0,
    gateOpen: false,
    resets: 0,
    emberInExit: false,
    rippleInExit: false,
  });

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      assetsReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const startLevel = Math.min(initialLevel, TOTAL_LEVELS);
  const startScore = initialScore;

  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
    timer: 0,
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  useTouchReset(touchRef, gameState.status, showTouchControls, isGameMenuOpen);

  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  useEffect(() => {
    if (gameState.status === 'VICTORY') {
      runWonRef.current = true;
      gameAudio.playVictoryFanfare();
    }
  }, [gameState.status]);

  useEffect(() => {
    const canHandleBackKey =
      gameState.status !== 'START' || isGameMenuOpen || isHowToPlayOpen;
    (window as CustomWindow).canHandleBackKey = canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY',
          value: canHandleBackKey,
        },
        '*',
      );
    }
  }, [gameState.status, isGameMenuOpen, isHowToPlayOpen]);

  const inputRef = useInput(canvasRef, true, {
    width: canvasWidth,
    height: canvasHeight,
  });

  // Extra keyboard listeners for Switch (Tab/Q/E/Shift), Jump (Space), Quick Restart (R), Menu (Esc)
  const extraKeysRef = useRef({
    spaceHeld: false,
    switchQueued: false,
    restartQueued: false,
  });
  const menuOpenRef = useRef(isGameMenuOpen);
  menuOpenRef.current = isGameMenuOpen;
  const howToOpenRef = useRef(isHowToPlayOpen);
  howToOpenRef.current = isHowToPlayOpen;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'Escape' || e.code === 'Escape') {
        if (e.repeat) return;
        const st = gameStateRef.current.status;
        if (howToOpenRef.current) {
          setIsHowToPlayOpen(false);
          lastCancelRef.current = true;
          return;
        }
        if (st === 'PLAYING') {
          setIsGameMenuOpen((prev) => !prev);
          gameAudio.playCrispClick();
          lastCancelRef.current = true;
          return;
        }
      }

      if (e.code === 'Space' || e.key === ' ') {
        extraKeysRef.current.spaceHeld = true;
        if (gameStateRef.current.status === 'PLAYING' && !menuOpenRef.current) {
          e.preventDefault();
        }
      }
      if (gameStateRef.current.status !== 'PLAYING' || menuOpenRef.current) {
        return;
      }

      if (
        !e.repeat &&
        (e.key === 'Tab' ||
          e.key === 'q' ||
          e.key === 'Q' ||
          e.key === 'e' ||
          e.key === 'E' ||
          e.key === 'Shift')
      ) {
        if (e.key === 'Tab') e.preventDefault();
        extraKeysRef.current.switchQueued = true;
      }

      if (!e.repeat && (e.key === 'r' || e.key === 'R')) {
        extraKeysRef.current.restartQueued = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        extraKeysRef.current.spaceHeld = false;
      }
    };

    const onBlur = () => {
      extraKeysRef.current.spaceHeld = false;
      extraKeysRef.current.switchQueued = false;
      extraKeysRef.current.restartQueued = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // --- HIGH-FREQUENCY SIMULATION REFS ---
  const simRef = useRef({
    time: 0,
    elapsed: 0,
    activeElement: 'ember' as ElementType,
    characters: {
      ember: createInitialCharacter('ember'),
      ripple: createInitialCharacter('ripple'),
    },
    gems: createInitialGems(),
    platePressed: false,
    plateVisualDepress: 0,
    conduitProgress: 0,
    gateOpenProgress: 0,
    liftY: getLiftDef().bottomY,
    liftDir: -1 as -1 | 1,
    liftPauseTimer: 0.6,
    particles: [] as Particle[],
    exitStates: {
      ember: {currentAction: 'other', currentFrame: 0, timer: 0},
      ripple: {currentAction: 'other', currentFrame: 0, timer: 0},
    },
    lanternState: {currentAction: 'other', currentFrame: 0, timer: 0},
    switchFlashTimer: 0,
    respawnTimer: 0,
    roomClearTimer: 0,
    resets: 0,
    lastJumpHeld: false,
    lastJumpTapCount: 0,
    lastSwitchTapCount: 0,
    lastHudSync: 0,
  });

  const spawnBurst = useCallback(
    (
      x: number,
      y: number,
      count: number,
      colors: string[],
      kind: Particle['kind'] = 'circle',
      speedMin = 40,
      speedMax = 190,
      gravity = 220,
      sizeMin = 3,
      sizeMax = 6.5,
      maxLife = 0.6,
    ) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        s.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          size: sizeMin + Math.random() * (sizeMax - sizeMin),
          color: colors[i % colors.length],
          alpha: 0.95,
          life: maxLife * (0.7 + Math.random() * 0.4),
          maxLife,
          gravity,
          kind,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 6,
        });
      }
      if (s.particles.length > 260) {
        s.particles.splice(0, s.particles.length - 260);
      }
    },
    [],
  );

  const resetRoomEntities = useCallback((keepElapsed: boolean) => {
    const s = simRef.current;
    s.activeElement = 'ember';
    s.characters = {
      ember: createInitialCharacter('ember'),
      ripple: createInitialCharacter('ripple'),
    };
    s.gems = createInitialGems();
    s.platePressed = false;
    s.plateVisualDepress = 0;
    s.conduitProgress = 0;
    s.gateOpenProgress = 0;
    s.liftY = getLiftDef().bottomY;
    s.liftDir = -1;
    s.liftPauseTimer = 0.6;
    s.respawnTimer = 0;
    s.roomClearTimer = 0;
    s.switchFlashTimer = 0.25;
    s.lastJumpHeld = false;
    s.lastJumpTapCount = touchRef.current.taps.jump ?? 0;
    s.lastSwitchTapCount = touchRef.current.taps.switch ?? 0;
    extraKeysRef.current.switchQueued = false;
    extraKeysRef.current.restartQueued = false;
    if (!keepElapsed) {
      s.elapsed = 0;
      s.resets = 0;
      s.particles = [];
    }
    setGameState((prev) =>
      prev.status === 'PLAYING' ? {...prev, score: levelStartScoreRef.current} : prev,
    );
    setHud({
      active: 'ember',
      emberGems: 0,
      rippleGems: 0,
      elapsed: s.elapsed,
      gateOpen: false,
      resets: s.resets,
      emberInExit: false,
      rippleInExit: false,
    });
  }, []);

  // Starts a run. Reset per-run entities here.
  const startRun = useCallback(
    (level: number, score: number) => {
      levelStartScoreRef.current = score;
      prevLevelRef.current = level;
      runWonRef.current = false;
      setIsGameMenuOpen(false);
      setIsHowToPlayOpen(false);
      resetRoomEntities(false);
      setGameState((prev) => ({
        ...prev,
        status: 'PLAYING',
        level,
        score,
        timer: 0,
      }));
      if (sdk) {
        sdk.startGame();
      }
    },
    [sdk, resetRoomEntities],
  );

  // START and TRY AGAIN
  const initGame = useCallback(() => {
    if (persistenceEnabled && !runWonRef.current) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current);
    } else {
      startRun(1, 0);
    }
  }, [startRun, persistenceEnabled]);

  // PLAY AGAIN after VICTORY
  const resetGame = useCallback(() => {
    startRun(1, 0);
  }, [startRun]);

  // --- PLAYGROUND SDK SCORE & LIFECYCLE REPORTING ---
  usePlaygroundGameLifecycle(gameState, sdk);

  // Auto-start when ?autoplay is in URL
  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      initGame();
    }
  }, [initGame]);

  const switchCharacter = useCallback((to?: ElementType) => {
    const s = simRef.current;
    const next: ElementType =
      to ?? (s.activeElement === 'ember' ? 'ripple' : 'ember');
    if (next === s.activeElement) return;
    s.activeElement = next;
    s.switchFlashTimer = 0.35;
    s.lastJumpHeld = false;
    gameAudio.playConfirmSelect();
    setHud((prev) => ({...prev, active: next}));
  }, []);

  const syncHudSnapshot = useCallback((force = false) => {
    const s = simRef.current;
    if (!force && s.time - s.lastHudSync < 0.1) return;
    s.lastHudSync = s.time;
    const emberGems = s.gems.filter(
      (g) => g.element === 'ember' && g.collected,
    ).length;
    const rippleGems = s.gems.filter(
      (g) => g.element === 'ripple' && g.collected,
    ).length;
    setHud({
      active: s.activeElement,
      emberGems,
      rippleGems,
      elapsed: s.elapsed,
      gateOpen: s.platePressed,
      resets: s.resets,
      emberInExit: s.characters.ember.inExit,
      rippleInExit: s.characters.ripple.inExit,
    });
  }, []);

  // --- MAIN FIXED-STEP UPDATE ---
  const update = (dt: number) => {
    const s = simRef.current;
    const renderers = renderersRef.current;
    if (!renderers) return;

    s.time += dt;

    // Always animate ambient scene sprites (lanterns, exits, gems) on START / VICTORY too!
    s.lanternState = renderers.lantern.getNextState(s.lanternState, dt);
    s.exitStates.ember = renderers.crimsonExit.getNextState(
      s.exitStates.ember,
      dt,
    );
    s.exitStates.ripple = renderers.cyanExit.getNextState(
      s.exitStates.ripple,
      dt,
    );
    for (const gem of s.gems) {
      if (!gem.collected) {
        const r =
          gem.element === 'ember' ? renderers.crimsonGem : renderers.cyanGem;
        gem.animState = r.getNextState(gem.animState, dt);
      }
    }

    // Update particles (always lively including victory apricot blossom shower!)
    if (gameStateRef.current.status === 'VICTORY') {
      if (Math.random() < dt * 22 && s.particles.length < 180) {
        s.particles.push({
          x: Math.random() * canvasWidth,
          y: -16,
          vx: -28 + Math.random() * 56,
          vy: 55 + Math.random() * 65,
          size: 5 + Math.random() * 5,
          color: Math.random() < 0.7 ? THEME.blossomYellow : THEME.goldBright,
          alpha: 0.95,
          life: 4.5,
          maxLife: 4.5,
          gravity: 14,
          kind: 'petal',
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 4,
        });
      }
    }
    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        s.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rotation += pt.vRot * dt;
    }

    if (s.switchFlashTimer > 0) {
      s.switchFlashTimer = Math.max(0, s.switchFlashTimer - dt);
    }
    if (s.roomClearTimer > 0) {
      s.roomClearTimer = Math.max(0, s.roomClearTimer - dt);
    }

    // Gentle idle animation on title screen
    if (gameStateRef.current.status === 'START') {
      s.characters.ember.animState = renderers.ember.getNextState(
        s.characters.ember.animState,
        dt,
      );
      s.characters.ripple.animState = renderers.ripple.getNextState(
        s.characters.ripple.animState,
        dt,
      );
      return;
    }

    if (gameStateRef.current.status !== 'PLAYING' || menuOpenRef.current) {
      return;
    }

    // Quick Restart (R)
    if (extraKeysRef.current.restartQueued) {
      extraKeysRef.current.restartQueued = false;
      gameAudio.playCrispClick();
      resetRoomEntities(false);
      return;
    }

    // Brief respawn puff delay after hazard hit
    if (s.respawnTimer > 0) {
      s.respawnTimer -= dt;
      if (s.respawnTimer <= 0) {
        resetRoomEntities(true);
      }
      return;
    }

    s.elapsed += dt;

    // --- HANDLE SWITCH INPUT (Keyboard or Touch Tap) ---
    const touch = touchRef.current;
    const switchTapNow = touch.taps.switch ?? 0;
    const touchSwitchPressed = switchTapNow > s.lastSwitchTapCount;
    s.lastSwitchTapCount = switchTapNow;

    if (extraKeysRef.current.switchQueued || touchSwitchPressed) {
      extraKeysRef.current.switchQueued = false;
      switchCharacter();
    }

    // --- UPDATE GILDED TIMBER LIFT ---
    const liftDef = getLiftDef();
    const prevLiftY = s.liftY;
    if (s.liftPauseTimer > 0) {
      s.liftPauseTimer -= dt;
    } else {
      const liftSpeed = getConfig('liftSpeed') as number;
      s.liftY += s.liftDir * liftSpeed * dt;
      if (s.liftY <= liftDef.topY) {
        s.liftY = liftDef.topY;
        s.liftDir = 1;
        s.liftPauseTimer = getConfig('liftPauseSec') as number;
      } else if (s.liftY >= liftDef.bottomY) {
        s.liftY = liftDef.bottomY;
        s.liftDir = -1;
        s.liftPauseTimer = getConfig('liftPauseSec') as number;
      }
    }
    const liftDeltaY = s.liftY - prevLiftY;

    // --- UPDATE BRASS PRESSURE PLATE, CONDUIT & LOTUS GATE ---
    const gateDef = getLotusGateDef();
    const plateActiveNow = (['ember', 'ripple'] as ElementType[]).some((el) => {
      const ch = s.characters[el];
      if (!ch.alive) return false;
      return rectsOverlap(
        ch.x,
        ch.y,
        ch.width,
        ch.height,
        PRESSURE_PLATE.x - PRESSURE_PLATE.width / 2,
        PRESSURE_PLATE.floorY - PRESSURE_PLATE.height - 4,
        PRESSURE_PLATE.width,
        PRESSURE_PLATE.height + 8,
      );
    });

    if (plateActiveNow && !s.platePressed) {
      s.platePressed = true;
      gameAudio.playPowerupChime();
      spawnBurst(
        PRESSURE_PLATE.x,
        PRESSURE_PLATE.floorY - 6,
        16,
        [THEME.goldBright, THEME.goldWarm, '#fff4cc'],
        'spark',
        60,
        180,
        80,
        3,
        6,
        0.55,
      );
      syncHudSnapshot(true);
    }

    const depressTarget = s.platePressed ? 1 : 0;
    s.plateVisualDepress +=
      (depressTarget - s.plateVisualDepress) * Math.min(1, dt * 12);

    if (s.platePressed) {
      if (s.conduitProgress < 1) {
        s.conduitProgress = Math.min(1, s.conduitProgress + dt * 2.2);
      } else if (s.gateOpenProgress < 1) {
        const openRate =
          (getConfig('gateOpenSpeed') as number) /
          Math.max(1, gateDef.openOffsetY);
        s.gateOpenProgress = Math.min(1, s.gateOpenProgress + openRate * dt);
        if (Math.random() < dt * 18) {
          spawnBurst(
            gateDef.x + Math.random() * gateDef.width,
            218,
            1,
            [THEME.goldBright, THEME.cream],
            'spark',
            10,
            60,
            -80,
            2.5,
            4.5,
            0.45,
          );
        }
        if (s.gateOpenProgress >= 1) {
          gameAudio.playLevelUpStinger();
        }
      }
    }

    // --- READ ACTIVE INPUT (Unified Keyboard + Analog Touch Stick) ---
    const input = inputRef.current;
    const kbMove = (input.actions.right ? 1 : 0) - (input.actions.left ? 1 : 0);
    const stickMove = touch.stickActive
      ? shapeAxis(
          touch.stickX,
          getConfig('touchDeadZone') as number,
          getConfig('touchSteerExpo') as number,
        )
      : 0;
    const moveAxis = touch.stickActive ? stickMove : kbMove;

    const jumpTapNow = touch.taps.jump ?? 0;
    const touchJumpEdge = jumpTapNow > s.lastJumpTapCount;
    s.lastJumpTapCount = jumpTapNow;

    const jumpHeldNow =
      input.actions.up ||
      extraKeysRef.current.spaceHeld ||
      Boolean(touch.held.jump);
    const jumpPressedEdge =
      (jumpHeldNow && !s.lastJumpHeld) || touchJumpEdge;
    const jumpReleasedEdge = !jumpHeldNow && s.lastJumpHeld;
    s.lastJumpHeld = jumpHeldNow;

    // Physics parameters + ergonomic/assist forgiveness
    const maxSpeedX = getConfig('playerMaxSpeedX') as number;
    const groundAccel = getConfig('groundAccel') as number;
    const groundDecel = getConfig('groundDecel') as number;
    const airAccel = getConfig('airAccel') as number;
    const airDecel = getConfig('airDecel') as number;
    const skidDecel = getConfig('skidDecel') as number;
    const jumpForce = getConfig('playerJumpForce') as number;
    const jumpCutMult = getConfig('jumpCutMultiplier') as number;
    const gravityRising = getConfig('gravityRising') as number;
    const gravityFalling = getConfig('gravityFalling') as number;
    const gravityApex = getConfig('gravityApex') as number;
    const apexThreshold = getConfig('apexThreshold') as number;
    const maxFallSpeed = getConfig('maxFallSpeed') as number;
    const cornerCorrection = getConfig('cornerCorrectionPx') as number;
    const usingTouch = touch.usingTouch;
    const extraAssist = assistOnRef.current;
    const coyoteWindow =
      (getConfig('coyoteTimeSec') as number) +
      (usingTouch ? 0.05 : 0) +
      (extraAssist ? 0.05 : 0);
    const jumpBufferWindow =
      (getConfig('jumpBufferSec') as number) +
      (usingTouch ? 0.05 : 0) +
      (extraAssist ? 0.05 : 0);

    // Solid lotus gate blocker when not fully clear
    const gateBlocks = s.gateOpenProgress < 0.78;
    const gateBottomY =
      gateDef.closedTopY -
      s.gateOpenProgress * gateDef.openOffsetY +
      gateDef.height;
    const gateSolidRect = gateBlocks
      ? {
          x: gateDef.x,
          y: 26,
          width: gateDef.width,
          height: gateBottomY - 26,
        }
      : null;

    // --- UPDATE BOTH CHARACTERS ---
    const exits = getExitShrines();
    let triggeredHazard = false;

    for (const el of ['ember', 'ripple'] as ElementType[]) {
      const ch = s.characters[el];
      if (!ch.alive) continue;
      const isActive = el === s.activeElement;
      const renderer = el === 'ember' ? renderers.ember : renderers.ripple;

      // Carry character standing on Gilded Timber Lift cleanly before resolving physics
      if (ch.onLift && liftDeltaY !== 0) {
        ch.y += liftDeltaY;
      }

      ch.wasGrounded = ch.isGrounded;

      // Horizontal acceleration/deceleration
      if (isActive && Math.abs(moveAxis) > 0.02) {
        const targetVx = moveAxis * maxSpeedX;
        const accel = ch.isGrounded ? groundAccel : airAccel;
        const reversing = ch.isGrounded && Math.sign(moveAxis) !== Math.sign(ch.vx) && Math.abs(ch.vx) > 40;
        const rate = reversing ? skidDecel : accel;
        if (ch.vx < targetVx) {
          ch.vx = Math.min(targetVx, ch.vx + rate * dt);
        } else {
          ch.vx = Math.max(targetVx, ch.vx - rate * dt);
        }
        ch.facing = moveAxis > 0 ? 'right' : 'left';
      } else {
        const decel = ch.isGrounded ? groundDecel : airDecel;
        if (Math.abs(ch.vx) <= decel * dt) {
          ch.vx = 0;
        } else {
          ch.vx -= Math.sign(ch.vx) * decel * dt;
        }
      }

      // Coyote & Jump Buffer
      if (ch.isGrounded) {
        ch.coyoteTimer = coyoteWindow;
      } else {
        ch.coyoteTimer = Math.max(0, ch.coyoteTimer - dt);
      }

      if (isActive && jumpPressedEdge) {
        ch.jumpBufferTimer = jumpBufferWindow;
      } else {
        ch.jumpBufferTimer = Math.max(0, ch.jumpBufferTimer - dt);
      }

      // Jump execution
      if (ch.jumpBufferTimer > 0 && ch.coyoteTimer > 0) {
        ch.vy = jumpForce;
        ch.isGrounded = false;
        ch.onLift = false;
        ch.coyoteTimer = 0;
        ch.jumpBufferTimer = 0;
        ch.squashX = 0.82;
        ch.squashY = 1.2;
        gameAudio.playRetroJump();
        spawnBurst(
          ch.x + ch.width / 2,
          ch.y + ch.height - 2,
          5,
          el === 'ember'
            ? [THEME.goldWarm, THEME.crimsonGlow]
            : [THEME.cyanGlow, '#d6faff'],
          'circle',
          20,
          90,
          120,
          2,
          4.5,
          0.3,
        );
      }

      // Variable jump cut on early release
      if (isActive && jumpReleasedEdge && ch.vy < -120) {
        ch.vy *= jumpCutMult;
      }

      // Asymmetric gravity & apex hang time
      let g = gravityFalling;
      if (ch.vy < 0) {
        g = Math.abs(ch.vy) < apexThreshold ? gravityApex : gravityRising;
      } else if (Math.abs(ch.vy) < apexThreshold) {
        g = gravityApex;
      }
      ch.vy = Math.min(maxFallSpeed, ch.vy + g * dt);

      // --- X-AXIS MOVE & COLLISION ---
      ch.x += ch.vx * dt;
      for (const p of ROOM_PLATFORMS) {
        if (p.oneWay) continue;
        if (
          rectsOverlap(
            ch.x,
            ch.y,
            ch.width,
            ch.height,
            p.x,
            p.y,
            p.width,
            p.height,
          )
        ) {
          const dx = ch.x + ch.width / 2 - (p.x + p.width / 2);
          if (dx >= 0) {
            ch.x = p.x + p.width;
          } else {
            ch.x = p.x - ch.width;
          }
          ch.vx = 0;
        }
      }
      if (
        gateSolidRect &&
        rectsOverlap(
          ch.x,
          ch.y,
          ch.width,
          ch.height,
          gateSolidRect.x,
          gateSolidRect.y,
          gateSolidRect.width,
          gateSolidRect.height,
        )
      ) {
        const dx = ch.x + ch.width / 2 - (gateSolidRect.x + gateSolidRect.width / 2);
        if (dx >= 0) {
          ch.x = gateSolidRect.x + gateSolidRect.width;
        } else {
          ch.x = gateSolidRect.x - ch.width;
        }
        ch.vx = 0;
      }

      // --- Y-AXIS MOVE & COLLISION ---
      const prevBottom = ch.y + ch.height;
      ch.y += ch.vy * dt;
      ch.isGrounded = false;
      ch.onLift = false;

      // Solid & One-Way Platforms
      for (const p of ROOM_PLATFORMS) {
        if (p.oneWay) {
          if (
            ch.vy >= 0 &&
            prevBottom <= p.y + 12 &&
            ch.x + ch.width > p.x + 2 &&
            ch.x < p.x + p.width - 2 &&
            ch.y + ch.height >= p.y &&
            ch.y + ch.height <= p.y + 24
          ) {
            ch.y = p.y - ch.height;
            ch.vy = 0;
            ch.isGrounded = true;
          }
          continue;
        }
        if (
          rectsOverlap(
            ch.x,
            ch.y,
            ch.width,
            ch.height,
            p.x,
            p.y,
            p.width,
            p.height,
          )
        ) {
          if (ch.vy >= 0) {
            ch.y = p.y - ch.height;
            ch.vy = 0;
            ch.isGrounded = true;
          } else {
            // Corner correction nudging when brushing underside edge
            const overlapLeft = ch.x + ch.width - p.x;
            const overlapRight = p.x + p.width - ch.x;
            if (overlapLeft > 0 && overlapLeft < cornerCorrection) {
              ch.x -= overlapLeft;
            } else if (overlapRight > 0 && overlapRight < cornerCorrection) {
              ch.x += overlapRight;
            } else {
              ch.y = p.y + p.height;
              ch.vy = 0;
            }
          }
        }
      }

      // Gilded Timber Lift (smooth one-way moving platform — zero crushing bugs!)
      const liftSnapTolerance = Math.max(14, Math.abs(liftDeltaY) + 12);
      if (
        ch.vy >= -12 &&
        prevBottom <= prevLiftY + liftSnapTolerance &&
        ch.x + ch.width > liftDef.x + 4 &&
        ch.x < liftDef.x + liftDef.width - 4 &&
        ch.y + ch.height >= s.liftY &&
        ch.y + ch.height <= s.liftY + liftSnapTolerance + 6
      ) {
        ch.y = s.liftY - ch.height;
        ch.vy = 0;
        ch.isGrounded = true;
        ch.onLift = true;
      }

      // Landing juice
      if (ch.isGrounded && !ch.wasGrounded) {
        ch.squashX = 1.18;
        ch.squashY = 0.84;
        if (isActive) {
          gameAudio.playJumpLandingThud();
        }
      }
      // Recover squash-and-stretch smoothly
      ch.squashX += (1 - ch.squashX) * Math.min(1, dt * 14);
      ch.squashY += (1 - ch.squashY) * Math.min(1, dt * 14);

      // Ambient elemental trail while moving
      if (Math.abs(ch.vx) > 60 && Math.random() < dt * 14) {
        s.particles.push({
          x: ch.x + ch.width / 2 + (Math.random() - 0.5) * 14,
          y: ch.y + ch.height - 6 - Math.random() * 18,
          vx: -ch.vx * 0.12 + (Math.random() - 0.5) * 18,
          vy: el === 'ember' ? -38 - Math.random() * 24 : 10 + Math.random() * 20,
          size: 2.5 + Math.random() * 2.5,
          color: el === 'ember' ? THEME.goldWarm : THEME.cyanGlow,
          alpha: 0.72,
          life: 0.35,
          maxLife: 0.35,
          gravity: el === 'ember' ? -40 : 40,
          kind: 'circle',
          rotation: 0,
          vRot: 0,
        });
      }

      // --- UPDATE SPRITE ANIMATION ---
      const desiredAction = !ch.isGrounded
        ? 'jump'
        : Math.abs(ch.vx) > 22
          ? 'run'
          : 'idle';
      if (ch.animState.currentAction !== desiredAction) {
        ch.animState = {currentAction: desiredAction, currentFrame: 0, timer: 0};
      }
      ch.animState = renderer.getNextState(ch.animState, dt);

      // --- CHECK ELEMENTAL POOL & MUD HAZARDS ---
      const assistInset = extraAssist ? 7 : 0;
      for (const pool of ROOM_POOLS) {
        const isLethal =
          pool.kind === 'mud' ||
          (pool.kind === 'lava' && el === 'ripple') ||
          (pool.kind === 'water' && el === 'ember');
        if (!isLethal) continue;

        const hx = pool.x + pool.insetX + assistInset;
        const hw = Math.max(8, pool.width - (pool.insetX + assistInset) * 2);
        const hy = pool.kind === 'mud' ? pool.y - 4 : pool.y - 6;
        if (rectsOverlap(ch.x + 4, ch.y + 8, ch.width - 8, ch.height - 8, hx, hy, hw, pool.depth)) {
          ch.alive = false;
          s.respawnTimer = getConfig('respawnDelaySec') as number;
          s.resets += 1;
          triggeredHazard = true;
          gameAudio.playGeneralDamage();
          spawnBurst(
            ch.x + ch.width / 2,
            ch.y + ch.height / 2,
            22,
            el === 'ember'
              ? ['#ff9838', THEME.crimson, '#f4e0b8']
              : ['#8ff3ff', THEME.cyan, '#e8fbff'],
            'circle',
            60,
            220,
            150,
            4,
            9,
            0.55,
          );
          syncHudSnapshot(true);
          break;
        }
      }
      if (triggeredHazard) break;

      // Safety fallback if somehow falling past canvas bottom
      if (ch.y > canvasHeight + 40) {
        ch.alive = false;
        s.respawnTimer = getConfig('respawnDelaySec') as number;
        s.resets += 1;
        triggeredHazard = true;
        gameAudio.playGeneralDamage();
        syncHudSnapshot(true);
        break;
      }

      // --- CHECK MATCHING GEM PICKUPS ---
      const gemRadius = (extraAssist ? 42 : 30);
      const pcx = ch.x + ch.width / 2;
      const pcy = ch.y + ch.height / 2;
      for (const gem of s.gems) {
        if (gem.collected || gem.element !== el) continue;
        if (Math.hypot(pcx - gem.x, pcy - gem.y) <= gemRadius) {
          gem.collected = true;
          gameAudio.playCoinPickup();
          spawnBurst(
            gem.x,
            gem.y,
            14,
            el === 'ember'
              ? [THEME.crimsonGlow, THEME.goldBright, '#fff6dc']
              : [THEME.cyanGlow, THEME.cyan, '#ffffff'],
            'spark',
            50,
            190,
            100,
            3,
            6.5,
            0.5,
          );
          const totalGems = s.gems.filter((g) => g.collected).length;
          const nextScore = totalGems * (getConfig('scorePerGem') as number);
          setGameState((prev) => ({...prev, score: nextScore}));
          syncHudSnapshot(true);
        }
      }

      // --- CHECK MATCHING EXIT SHRINE ---
      const exit = exits.find((ex) => ex.element === el);
      if (exit) {
        const wasIn = ch.inExit;
        ch.inExit =
          Math.abs(pcx - exit.x) < 34 &&
          Math.abs(ch.y + ch.height - exit.floorY) < 20;
        if (ch.inExit && !wasIn) {
          gameAudio.playPowerupChime();
          spawnBurst(
            exit.x,
            exit.floorY - exit.height * 0.45,
            16,
            el === 'ember'
              ? [THEME.goldBright, THEME.crimsonGlow]
              : [THEME.cyanGlow, '#d6fbff'],
            'spark',
            40,
            160,
            40,
            3,
            6,
            0.55,
          );
          if (
            getConfig('autoSwitchOnExit') &&
            isActive &&
            !s.characters[el === 'ember' ? 'ripple' : 'ember'].inExit
          ) {
            switchCharacter(el === 'ember' ? 'ripple' : 'ember');
          }
          syncHudSnapshot(true);
        }
      }
    }

    // --- CHECK VICTORY ---
    if (
      !triggeredHazard &&
      s.characters.ember.inExit &&
      s.characters.ripple.inExit
    ) {
      const gemsCount = s.gems.filter((g) => g.collected).length;
      const gemPoints = gemsCount * (getConfig('scorePerGem') as number);
      const clearBonus = getConfig('completionBonus') as number;
      const maxSpeedBonus = getConfig('speedBonusMax') as number;
      const speedBonus = Math.max(0, Math.round(maxSpeedBonus - s.elapsed * 4));
      const finalScore = gemPoints + clearBonus + speedBonus;
      s.roomClearTimer = 1.4;
      runWonRef.current = true;
      // Celebratory golden blossom shower
      spawnBurst(
        210,
        150,
        36,
        [THEME.blossomYellow, THEME.goldBright, THEME.cream],
        'petal',
        40,
        240,
        90,
        5,
        9,
        1.9,
      );
      syncHudSnapshot(true);
      setGameState((prev) => ({
        ...prev,
        status: 'VICTORY',
        score: finalScore,
        timer: s.elapsed,
      }));
      return;
    }

    syncHudSnapshot(false);
  };

  // --- MAIN RENDER ---
  const draw = (ctx: CanvasRenderingContext2D) => {
    const s = simRef.current;
    const renderers = renderersRef.current;
    if (!renderers) return;

    prepareCanvas(ctx, canvasWidth, canvasHeight);
    ctx.imageSmoothingEnabled = true;

    // 1. Background cave artwork
    drawBackground(
      ctx,
      assets['lantern_cave_bg'],
      canvasWidth,
      canvasHeight,
      THEME.indigoDeep,
      0,
      0,
    );

    // 2. Ambient warm dust motes & distant decorative framing
    drawAmbientMotes(ctx, s.time);
    drawGoatMedallion(ctx, assets, s.time);
    drawBlossomBranches(ctx, assets);

    // 3. Recessed gate housing, conduit trace & brass lift rails
    const gateDef = getLotusGateDef();
    const liftDef = getLiftDef();
    const exits = getExitShrines();
    drawGateHousing(ctx, gateDef);
    drawConduit(ctx, s.conduitProgress, s.platePressed, s.time);
    drawLiftRails(ctx, liftDef);

    // 4. Hanging animated Tet lanterns
    drawHangingLanterns(ctx, renderers, assets, s.lanternState, s.time);

    // 5. Solid brick platforms & one-way steps
    drawPlatforms(ctx, assets);

    // 6. Pool basins (back glow + bubbling body)
    drawPoolsBack(ctx, s.time);

    // 7. Interactive props: pressure plate, lotus gate, gilded lift, exit archways
    drawPressurePlate(ctx, s.platePressed, s.plateVisualDepress, s.time);
    drawExits(ctx, renderers, assets, exits, s.exitStates, s.characters, s.time);
    drawLotusGate(ctx, assets, gateDef, s.gateOpenProgress);
    drawLift(ctx, assets, liftDef, s.liftY);

    // 8. Collectible gems
    drawGems(ctx, renderers, assets, s.gems, s.time);

    // 9. Characters (Ember & Ripple)
    drawCharacters(
      ctx,
      renderers,
      assets,
      s.characters,
      s.activeElement,
      s.time,
      s.switchFlashTimer,
    );

    // 10. Front liquid wave crests (wading depth!)
    drawPoolsFront(ctx, s.time);

    // 11. Particles & celebratory finish sheen
    drawParticles(ctx, s.particles);
    drawSceneFinishOverlay(ctx, s.roomClearTimer);
  };

  // --- GAME LOOP (Ref-Cached) ---
  const updateRef = useRef(update);
  const drawRef = useRef(draw);
  updateRef.current = update;
  drawRef.current = draw;

  const drawCanvasFrame = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawRef.current(ctx);
  }, []);

  const handleCancelInput = useCallback(() => {
    const input = inputRef.current;
    if (!input) return;
    const cancelPressed = input.actions.cancel;
    if (cancelPressed && !lastCancelRef.current) {
      const currentStatus = gameStateRef.current.status;
      if (currentStatus === 'START') {
        exitChat({}).catch(() => {});
      } else if (currentStatus !== 'PLAYING') {
        const nextStatus = CANCEL_NEXT_STATUS[currentStatus];
        if (nextStatus) {
          setGameState((prev) => ({...prev, status: nextStatus}));
        }
      }
    }
    lastCancelRef.current = cancelPressed;
  }, [exitChat, inputRef]);

  useEffect(() => {
    if (!isPageVisible) return;

    stepperRef.current = createFixedStepper(
      getConfig('stepMs') as number,
      getConfig('maxSubSteps') as number,
    );
    let raf = 0;
    const loop = (time: number) => {
      handleCancelInput();
      stepperRef.current?.(time, (dt) => updateRef.current(dt));
      drawCanvasFrame();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [assetsReady, drawCanvasFrame, handleCancelInput, isPageVisible]);

  const isMusicPlaying =
    !['START', 'GAME_OVER'].includes(gameState.status) && !isGameMenuOpen;

  const totalCollected = hud.emberGems + hud.rippleGems;
  const activeIsEmber = hud.active === 'ember';

  return (
    <div
      className="fixed inset-0 w-screen h-screen overflow-hidden touch-none flex flex-col select-none"
      style={{
        backgroundColor: THEME.indigoDeep,
        color: THEME.cream,
        fontFamily: getConfig('fontFamily') as string,
      }}>
      {!assetsReady && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0d1328] text-amber-200 gap-3">
          <div className="w-12 h-12 rounded-full border-4 border-amber-400/30 border-t-amber-300 animate-spin" />
          <div className="text-lg font-bold tracking-wide">
            Lighting the Tet Lanterns...
          </div>
        </div>
      )}

      <BackgroundMusic
        url={BACKGROUND_MUSIC_URL}
        isPlaying={isMusicPlaying}
        isMuted={isMusicMuted}
        volume={getConfig('defaultMusicVolume') as number}
      />

      {/* COMPACT DEDICATED TOP HUD HEADER (<= 56px landscape, 360px portrait safe, top-right exclusively Menu) */}
      <header className="w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 px-2 sm:px-3 py-1.5 bg-[#0f162e]/95 border-b border-amber-500/35 z-20 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {/* Active Spirit Pill */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              if (gameState.status === 'PLAYING' && !isGameMenuOpen) {
                switchCharacter();
              }
            }}
            className="flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] sm:text-xs font-bold whitespace-nowrap transition-colors shrink-0"
            style={{
              backgroundColor: activeIsEmber
                ? 'rgba(240, 76, 62, 0.25)'
                : 'rgba(50, 216, 240, 0.22)',
              borderColor: activeIsEmber ? THEME.goldWarm : THEME.cyan,
              color: activeIsEmber ? THEME.goldBright : THEME.cyanGlow,
            }}
            title="Switch Spirit (Tab / Q / E / Shift)">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full"
              style={{
                backgroundColor: activeIsEmber ? THEME.crimson : THEME.cyan,
                boxShadow: activeIsEmber
                  ? `0 0 8px ${THEME.crimsonGlow}`
                  : `0 0 8px ${THEME.cyanGlow}`,
              }}
            />
            <span>{activeIsEmber ? 'Ember' : 'Ripple'}</span>
            {!showTouchControls && (
              <span className="max-[480px]:hidden text-[10px] opacity-75">
                [Tab]
              </span>
            )}
          </button>

          {/* Gems */}
          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-red-950/70 border border-red-400/50 text-[10px] sm:text-xs font-bold text-amber-100 whitespace-nowrap">
            <span
              className="w-2 h-2 rounded-sm rotate-45 inline-block"
              style={{backgroundColor: THEME.crimson}}
            />
            <span>
              {hud.emberGems}/{TOTAL_GEMS_PER_ELEMENT}
            </span>
          </div>

          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-cyan-950/70 border border-cyan-400/50 text-[10px] sm:text-xs font-bold text-cyan-100 whitespace-nowrap">
            <span
              className="w-2 h-2 rounded-full inline-block"
              style={{backgroundColor: THEME.cyan}}
            />
            <span>
              {hud.rippleGems}/{TOTAL_GEMS_PER_ELEMENT}
            </span>
          </div>

          {/* Timer */}
          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-indigo-950/80 border border-amber-400/35 text-[10px] sm:text-xs font-semibold text-amber-100 whitespace-nowrap">
            <Clock size={12} className="text-amber-300 shrink-0" />
            <span>{formatTime(hud.elapsed)}</span>
          </div>

          {/* Gate status pill */}
          {hud.gateOpen && (
            <div className="max-[400px]:hidden flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-300/60 text-[10px] sm:text-xs font-bold text-amber-200 whitespace-nowrap">
              <Sparkles size={11} className="shrink-0" />
              <span>Gate Open</span>
            </div>
          )}
        </div>

        {/* TOP RIGHT RESERVED EXCLUSIVELY FOR GAME MENU BUTTON */}
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            if (gameState.status === 'PLAYING') {
              setIsGameMenuOpen((prev) => !prev);
              gameAudio.playCrispClick();
            }
          }}
          aria-label="Game Menu"
          className="shrink-0 flex items-center gap-1 px-2.5 py-1 min-h-[34px] rounded-lg border border-amber-300/65 bg-amber-500/20 hover:bg-amber-400/35 text-amber-100 text-xs font-bold transition-colors">
          <Menu size={16} />
          <span className="max-[400px]:hidden">Menu</span>
        </button>
      </header>

      {/* MAIN RESPONSIVE CANVAS AREA (No object-fit: contain, exact calc sizing) */}
      <div className="flex-1 w-full min-h-0 relative flex items-center justify-center bg-[#0b1022]">
        <canvas
          ref={canvasRef}
          width={canvasWidth}
          height={canvasHeight}
          style={{
            aspectRatio: `${canvasWidth} / ${canvasHeight}`,
            width: `min(100%, calc(100vh * ${canvasWidth} / ${canvasHeight}))`,
          }}
          className="h-auto max-w-full max-h-full shadow-2xl"
        />

        {/* TOUCH CONTROLS (Rendered OUTSIDE canvas as sibling DOM overlay, only on coarse/touch input) */}
        {showTouchControls &&
          gameState.status === 'PLAYING' &&
          !isGameMenuOpen &&
          !isHowToPlayOpen && (
            <div className="absolute inset-0 z-30 pointer-events-none">
              <FloatingStick
                touch={touchRef}
                radius={getConfig('stickRadiusPx') as number}
                axis="x"
                className="left-8 w-[calc(50%-40px)] max-w-[220px] h-[45%] max-h-[190px] min-h-[120px]"
                style={{
                  bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))',
                }}
              />
              <div
                className="absolute right-8 flex flex-wrap justify-end items-end gap-3 max-w-[calc(50%-40px)]"
                style={{
                  bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))',
                }}>
                <TapButton
                  touch={touchRef}
                  name="switch"
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 text-xs font-extrabold shadow-lg shrink-0"
                  >
                  <span
                    className="flex flex-col items-center justify-center w-full h-full rounded-full leading-none"
                    style={{
                      backgroundColor: activeIsEmber
                        ? 'rgba(30, 185, 220, 0.78)'
                        : 'rgba(240, 76, 62, 0.78)',
                      border: '2px solid rgba(255,244,210,0.85)',
                      color: '#fff',
                    }}>
                    <span>{activeIsEmber ? 'WATER' : 'FIRE'}</span>
                  </span>
                </TapButton>
                <HoldButton
                  touch={touchRef}
                  name="jump"
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-amber-100 bg-amber-500/80 text-[#121830] text-xs sm:text-sm font-black shadow-xl shrink-0">
                  JUMP
                </HoldButton>
              </div>
            </div>
          )}
      </div>

      {/* START TITLE OVERLAY (Festive Tet Lacquer Card, live cave behind, short-landscape safe) */}
      {gameState.status === 'START' && !autoStartPending && assetsReady && (
        <MenuOverlay
          tone="neutral"
          zIndex={40}
          backdropClassName="bg-[#090e20]/62 backdrop-blur-[2px]">
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center rounded-2xl border-2 border-amber-400/80 bg-[#141b36] p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-[0_0_45px_rgba(240,177,59,0.28)]">
            <img
              src="assets/images/goat_medallion.webp"
              alt=""
              className="w-20 h-20 [@media(max-height:450px)]:hidden object-contain drop-shadow-[0_0_16px_rgba(255,210,85,0.45)]"
            />
            <h1 className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-extrabold text-amber-300 text-center leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
              Lua Nuoc Dai Nao Nam De
            </h1>
            <p className="text-sm sm:text-base text-amber-50/90 text-center line-clamp-2">
              Guide fire and water home
            </p>

            {/* Primary CTA placed above secondary info so it NEVER falls below fold */}
            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={initGame}
                autoFocus
                data-testid="start-button"
                className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-[#121830] font-black text-base sm:text-lg [@media(max-height:450px)]:text-sm shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2">
                <Play size={20} fill="currentColor" />
                PLAY
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(true);
                }}
                className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl border border-amber-300/60 bg-indigo-950/90 hover:bg-indigo-900 text-amber-100 font-bold text-base sm:text-lg [@media(max-height:450px)]:text-sm flex items-center justify-center gap-2 transition-colors">
                <HelpCircle size={18} />
                How to Play
              </button>
            </div>

            <div className="[@media(max-height:450px)]:hidden w-full flex items-center justify-around pt-1 text-[11px] text-amber-100/80 border-t border-amber-400/20">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f04c3e]" />
                Ember: Lava safe
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#32d8f0]" />
                Ripple: Water safe
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#6b6532]" />
                Mud: Both hazard
              </span>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* GAME MENU / PAUSE OVERLAY (Only Resume is full-width; all others in 2-col grid) */}
      {isGameMenuOpen && gameState.status === 'PLAYING' && (
        <MenuOverlay
          tone="neutral"
          zIndex={50}
          backdropClassName="bg-black/80">
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#141b36] border-2 border-amber-400/80 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <h2 className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-extrabold text-amber-300 leading-tight">
              Game Menu
            </h2>

            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsGameMenuOpen(false);
              }}
              className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-[#121830] font-black text-base sm:text-lg [@media(max-height:450px)]:text-sm flex items-center justify-center gap-2 shadow-md">
              <Play size={20} fill="currentColor" />
              Resume
            </button>

            <div className="w-full grid grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen(false);
                  startRun(
                    gameStateRef.current.level,
                    levelStartScoreRef.current,
                  );
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl border border-amber-300/45 bg-indigo-950 hover:bg-indigo-900 text-amber-50 font-bold text-sm flex items-center justify-center gap-1.5">
                <RotateCw size={16} />
                Try Level Again
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(true);
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl border border-amber-300/45 bg-indigo-950 hover:bg-indigo-900 text-amber-50 font-bold text-sm flex items-center justify-center gap-1.5">
                <HelpCircle size={16} />
                How to Play
              </button>

              <button
                type="button"
                onClick={toggleSfxMute}
                className="min-h-[48px] px-3 py-2 rounded-xl border border-amber-300/45 bg-indigo-950 hover:bg-indigo-900 text-amber-50 font-bold text-sm flex items-center justify-center gap-1.5">
                {isSfxMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                SFX: {isSfxMuted ? 'Off' : 'On'}
              </button>

              <button
                type="button"
                onClick={toggleMusicMute}
                className="min-h-[48px] px-3 py-2 rounded-xl border border-amber-300/45 bg-indigo-950 hover:bg-indigo-900 text-amber-50 font-bold text-sm flex items-center justify-center gap-1.5">
                {isMusicMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                Music: {isMusicMuted ? 'Off' : 'On'}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setAssistOn((prev) => !prev);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl border font-bold text-sm flex items-center justify-center gap-1.5 ${
                  assistOn
                    ? 'border-emerald-300 bg-emerald-900/70 text-emerald-100'
                    : 'border-amber-300/45 bg-indigo-950 hover:bg-indigo-900 text-amber-50'
                }`}>
                <Shield size={16} />
                Assist: {assistOn ? 'On' : 'Off'}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen(false);
                  setIsHowToPlayOpen(false);
                  resetRoomEntities(false);
                  setGameState((prev) => ({
                    ...prev,
                    status: 'START',
                    score: 0,
                  }));
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl border border-red-400/50 bg-red-950/75 hover:bg-red-900/80 text-red-100 font-bold text-sm flex items-center justify-center gap-1.5">
                <Home size={16} />
                Quit to Menu
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* HOW TO PLAY MODAL (High zIndex above Game Menu, heavily dimmed backdrop) */}
      {isHowToPlayOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={60}
          backdropClassName="bg-black/90">
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#141b36] border-2 border-amber-400 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-2 shadow-2xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-amber-300">
              How to Play
            </h2>
            <ul className="w-full space-y-2 text-xs sm:text-sm text-amber-50 bg-[#0d1328] border border-amber-400/30 rounded-xl p-3">
              <li>
                <strong className="text-amber-300">Move:</strong> A / D or Left /
                Right Arrow (Touch: left stick).
              </li>
              <li>
                <strong className="text-amber-300">Jump:</strong> W / Up Arrow /
                Spacebar (Touch: Jump button).
              </li>
              <li>
                <strong className="text-amber-300">Switch Spirit:</strong> Tab /
                Q / E / Shift (Touch: Switch button).
              </li>
              <li>
                <strong className="text-red-300">Ember (Fire):</strong> Walks
                safely through glowing lava pools and collects Crimson Gems.
              </li>
              <li>
                <strong className="text-cyan-300">Ripple (Water):</strong> Walks
                safely through cyan water pools and collects Cyan Gems.
              </li>
              <li>
                <strong className="text-lime-200">Mud Pits:</strong> Lethal to
                both spirits — leap cleanly across!
              </li>
              <li>
                <strong className="text-amber-200">Goal:</strong> Step on the
                Brass Pressure Plate to open the Lotus Gate permanently, ride
                the Gilded Lift up, and bring both spirits into their matching
                shrine exits.
              </li>
            </ul>
            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsHowToPlayOpen(false);
              }}
              className="w-full min-h-[48px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#121830] font-black text-base flex items-center justify-center gap-2">
              <X size={18} />
              Close
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* VICTORY OVERLAY (Uses <Overlay> top-layer modal) */}
      {gameState.status === 'VICTORY' && (
        <Overlay
          title="Tet Homecoming!"
          description={`Both spirits reached their shrines!`}
          actionLabel="PLAY AGAIN"
          onAction={resetGame}
          icon={<RotateCw size={22} />}
          tone="victory">
          <div className="mt-4 w-full max-w-xs bg-[#141b36]/95 border border-amber-300/70 rounded-2xl p-4 grid grid-cols-2 gap-2 text-center text-sm">
            <div className="flex flex-col items-center">
              <span className="text-amber-200/80 text-xs">Time</span>
              <span className="font-black text-lg text-white">
                {formatTime(hud.elapsed)}
              </span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-amber-200/80 text-xs">Gems</span>
              <span className="font-black text-lg text-amber-300">
                {totalCollected}/6
              </span>
            </div>
            <div className="col-span-2 pt-2 border-t border-amber-300/25 flex items-center justify-center gap-2 text-amber-300 font-black text-xl">
              <Trophy size={20} />
              <span>Score: {gameState.score}</span>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  );
}
