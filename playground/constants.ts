import {SpriteConfig} from './utils/helper';

/**
 * Configuration for Lua Nuoc Dai Nao Nam De (Tet Lantern Cave Platformer).
 */
export const CONFIG = {
  playerSprite: {
    value: undefined as SpriteConfig | undefined,
    type: 'sprite',
    label: 'Player Sprite',
    group: 'Visuals',
  },

  // --- GAME ---
  title: {
    value: 'Lua Nuoc Dai Nao Nam De',
    type: 'string',
    label: 'Game Title',
    group: 'GAME',
  },
  baseCanvasWidth: {
    value: 1280,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'GAME',
  },
  baseCanvasHeight: {
    value: 720,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'GAME',
  },

  // --- SYSTEM ---
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'SYSTEM',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'SYSTEM',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'SYSTEM',
  },

  // --- THEME ---
  backgroundColor: {
    value: '#121830',
    type: 'color',
    label: 'Background Color',
    group: 'THEME',
  },
  primaryColor: {
    value: '#f4b942',
    type: 'color',
    label: 'Primary Gold Color',
    group: 'THEME',
  },
  fontFamily: {
    value: '"Baloo 2", "Fredoka", system-ui, sans-serif',
    type: 'string',
    label: 'Font Family',
    group: 'THEME',
  },

  // --- AUDIO ---
  defaultMusicVolume: {
    value: 0.28,
    type: 'number',
    label: 'Default Music Volume',
    group: 'AUDIO',
  },
  defaultSfxVolume: {
    value: 0.6,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'AUDIO',
  },

  // --- PHYSICS (tuned for 1280x720 three-tier Z-path, max jump ~142px, span ~250px) ---
  gravityRising: {
    value: 1180,
    type: 'number',
    label: 'Gravity Rising',
    group: 'Physics',
  },
  gravityFalling: {
    value: 1920,
    type: 'number',
    label: 'Gravity Falling',
    group: 'Physics',
  },
  gravityApex: {
    value: 760,
    type: 'number',
    label: 'Gravity Apex',
    group: 'Physics',
  },
  apexThreshold: {
    value: 95,
    type: 'number',
    label: 'Apex Threshold',
    group: 'Physics',
  },
  playerMaxSpeedX: {
    value: 285,
    type: 'number',
    label: 'Player Move Speed',
    group: 'Physics',
  },
  groundAccel: {
    value: 2400,
    type: 'number',
    label: 'Ground Acceleration',
    group: 'Physics',
  },
  groundDecel: {
    value: 2600,
    type: 'number',
    label: 'Ground Deceleration',
    group: 'Physics',
  },
  airAccel: {
    value: 1500,
    type: 'number',
    label: 'Air Acceleration',
    group: 'Physics',
  },
  airDecel: {
    value: 520,
    type: 'number',
    label: 'Air Deceleration',
    group: 'Physics',
  },
  skidDecel: {
    value: 3400,
    type: 'number',
    label: 'Skid Deceleration',
    group: 'Physics',
  },
  playerJumpForce: {
    value: -580,
    type: 'number',
    label: 'Jump Force',
    group: 'Physics',
  },
  jumpCutMultiplier: {
    value: 0.52,
    type: 'number',
    label: 'Jump Cut Multiplier',
    group: 'Physics',
  },
  maxFallSpeed: {
    value: 780,
    type: 'number',
    label: 'Max Fall Speed',
    group: 'Physics',
  },
  coyoteTimeSec: {
    value: 0.1,
    type: 'number',
    label: 'Coyote Time (s)',
    group: 'Physics',
  },
  jumpBufferSec: {
    value: 0.1,
    type: 'number',
    label: 'Jump Buffer (s)',
    group: 'Physics',
  },
  cornerCorrectionPx: {
    value: 12,
    type: 'number',
    label: 'Corner Correction (px)',
    group: 'Physics',
  },
  liftSpeed: {
    value: 112,
    type: 'number',
    label: 'Lift Speed',
    group: 'Physics',
  },
  liftPauseSec: {
    value: 1.15,
    type: 'number',
    label: 'Lift Dock Pause (s)',
    group: 'Physics',
  },
  gateOpenSpeed: {
    value: 170,
    type: 'number',
    label: 'Lotus Gate Speed',
    group: 'Physics',
  },

  // --- RULES ---
  scorePerGem: {
    value: 200,
    type: 'number',
    label: 'Score Per Gem',
    group: 'Rules',
  },
  completionBonus: {
    value: 500,
    type: 'number',
    label: 'Room Clear Bonus',
    group: 'Rules',
  },
  speedBonusMax: {
    value: 600,
    type: 'number',
    label: 'Speed Bonus Max',
    group: 'Rules',
  },
  respawnDelaySec: {
    value: 0.5,
    type: 'number',
    label: 'Respawn Delay (s)',
    group: 'Rules',
  },
  autoSwitchOnExit: {
    value: false,
    type: 'boolean',
    label: 'Auto-Switch on Exit',
    group: 'Rules',
  },

  // --- CONTROLS (Touch Analog Shaping) ---
  touchDeadZone: {
    value: 0.14,
    type: 'number',
    label: 'Touch Dead Zone',
    group: 'CONTROLS',
  },
  touchSteerExpo: {
    value: 1.45,
    type: 'number',
    label: 'Touch Curve Expo',
    group: 'CONTROLS',
  },
  stickRadiusPx: {
    value: 56,
    type: 'number',
    label: 'Stick Radius (px)',
    group: 'CONTROLS',
  },

  // --- ASSETS (derived from read_assets_metadata) ---
  assetLanternCaveBgAspectRatio: {
    value: 1.792, // 1376 / 768
    type: 'number',
    label: 'Cave BG Aspect Ratio',
    group: 'ASSETS',
  },
  assetLanternCaveBgWidth: {
    value: 1280,
    type: 'number',
    label: 'Cave BG Width',
    group: 'ASSETS',
  },
  assetLanternCaveBgHeight: {
    value: 720,
    type: 'number',
    label: 'Cave BG Height',
    group: 'ASSETS',
  },
  assetIndigoBrickAspectRatio: {
    value: 1.0, // 560 / 560
    type: 'number',
    label: 'Indigo Brick Aspect Ratio',
    group: 'ASSETS',
  },
  assetIndigoBrickSize: {
    value: 40,
    type: 'number',
    label: 'Indigo Brick Tile Size',
    group: 'ASSETS',
  },
  assetGildedLiftAspectRatio: {
    value: 5.509, // content 876 / 159
    type: 'number',
    label: 'Gilded Lift Aspect Ratio',
    group: 'ASSETS',
  },
  assetGildedLiftWidth: {
    value: 160,
    type: 'number',
    label: 'Gilded Lift Width',
    group: 'ASSETS',
  },
  assetGildedLiftHeight: {
    value: 29, // 160 / 5.509
    type: 'number',
    label: 'Gilded Lift Height',
    group: 'ASSETS',
  },
  assetLotusGateAspectRatio: {
    value: 0.378, // content 299 / 790
    type: 'number',
    label: 'Lotus Gate Aspect Ratio',
    group: 'ASSETS',
  },
  assetLotusGateWidth: {
    value: 58,
    type: 'number',
    label: 'Lotus Gate Width',
    group: 'ASSETS',
  },
  assetLotusGateHeight: {
    value: 152, // ~58 / 0.378
    type: 'number',
    label: 'Lotus Gate Height',
    group: 'ASSETS',
  },
  assetGoatMedallionAspectRatio: {
    value: 1.005, // content 818 / 814
    type: 'number',
    label: 'Goat Medallion Aspect Ratio',
    group: 'ASSETS',
  },
  assetGoatMedallionWidth: {
    value: 120,
    type: 'number',
    label: 'Goat Medallion Width',
    group: 'ASSETS',
  },
  assetGoatMedallionHeight: {
    value: 119,
    type: 'number',
    label: 'Goat Medallion Height',
    group: 'ASSETS',
  },
  assetApricotBranchAspectRatio: {
    value: 1.416, // content 780 / 551
    type: 'number',
    label: 'Apricot Branch Aspect Ratio',
    group: 'ASSETS',
  },
  assetApricotBranchWidth: {
    value: 128,
    type: 'number',
    label: 'Apricot Branch Width',
    group: 'ASSETS',
  },
  assetApricotBranchHeight: {
    value: 90,
    type: 'number',
    label: 'Apricot Branch Height',
    group: 'ASSETS',
  },
  assetTetLanternAspectRatio: {
    value: 0.51, // content 220 / 431
    type: 'number',
    label: 'Tet Lantern Aspect Ratio',
    group: 'ASSETS',
  },
  assetTetLanternWidth: {
    value: 44,
    type: 'number',
    label: 'Tet Lantern Width',
    group: 'ASSETS',
  },
  assetTetLanternHeight: {
    value: 86,
    type: 'number',
    label: 'Tet Lantern Height',
    group: 'ASSETS',
  },
  assetCrimsonExitAspectRatio: {
    value: 0.677, // content 292 / 431
    type: 'number',
    label: 'Crimson Exit Aspect Ratio',
    group: 'ASSETS',
  },
  assetCyanExitAspectRatio: {
    value: 0.464, // content 200 / 431
    type: 'number',
    label: 'Cyan Exit Aspect Ratio',
    group: 'ASSETS',
  },
  assetExitHeight: {
    value: 124,
    type: 'number',
    label: 'Shrine Exit Height',
    group: 'ASSETS',
  },
  assetCrimsonGemSize: {
    value: 44,
    type: 'number',
    label: 'Crimson Gem Draw Size',
    group: 'ASSETS',
  },
  assetCyanGemSize: {
    value: 42,
    type: 'number',
    label: 'Cyan Gem Draw Size',
    group: 'ASSETS',
  },
};

// Merge customized config values if present (injected by Playground)
const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

/**
 * Type helper for reading values in game code
 */
export type ConfigKey = keyof typeof CONFIG;

/**
 * Gets a configuration value by key.
 */
export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

/**
 * Visual theme tokens shared between Canvas and React UI.
 */
export const THEME = {
  indigoDeep: '#0d1328',
  indigoMid: '#182140',
  indigoCard: '#171f3b',
  indigoBorder: '#3c4a7a',
  goldBright: '#ffd65a',
  goldWarm: '#f0b13b',
  goldDark: '#9e6916',
  crimson: '#f04c3e',
  crimsonGlow: '#ff8a4d',
  crimsonDark: '#8f1f1b',
  cyan: '#32d8f0',
  cyanGlow: '#9ef2ff',
  cyanDark: '#12647d',
  lavaTop: '#ff9e2c',
  lavaMid: '#f04c18',
  lavaDeep: '#8c1a0f',
  waterTop: '#7ef3ff',
  waterMid: '#1eb9dc',
  waterDeep: '#0c5a7a',
  mudTop: '#6b6532',
  mudMid: '#453e1f',
  mudDeep: '#24200f',
  blossomYellow: '#ffe04b',
  blossomAmber: '#e59a1e',
  cream: '#fff5df',
  creamMuted: '#cfd6ea',
} as const;

export const ASSETS_MANIFEST: Record<string, string> = {
  lantern_cave_bg: 'assets/images/lantern_cave_bg.webp',
  indigo_brick_tile: 'assets/images/indigo_brick_tile.webp',
  gilded_lift: 'assets/images/gilded_lift.webp',
  lotus_gate: 'assets/images/lotus_gate.webp',
  goat_medallion: 'assets/images/goat_medallion.webp',
  apricot_blossom_branch: 'assets/images/apricot_blossom_branch.webp',
  ember_spirit_idle: 'assets/images/ember_spirit_idle.webp',
  ember_spirit_run: 'assets/images/ember_spirit_run.webp',
  ember_spirit_jump: 'assets/images/ember_spirit_jump.webp',
  ripple_spirit_idle: 'assets/images/ripple_spirit_idle.webp',
  ripple_spirit_run: 'assets/images/ripple_spirit_run.webp',
  ripple_spirit_jump: 'assets/images/ripple_spirit_jump.webp',
  crimson_exit_idle: 'assets/images/crimson_exit_idle.webp',
  crimson_exit_other: 'assets/images/crimson_exit_other.webp',
  cyan_exit_idle: 'assets/images/cyan_exit_idle.webp',
  cyan_exit_other: 'assets/images/cyan_exit_other.webp',
  crimson_gem_idle: 'assets/images/crimson_gem_idle.webp',
  crimson_gem_other: 'assets/images/crimson_gem_other.webp',
  cyan_gem_idle: 'assets/images/cyan_gem_idle.webp',
  cyan_gem_other: 'assets/images/cyan_gem_other.webp',
  tet_lantern_idle: 'assets/images/tet_lantern_idle.webp',
  tet_lantern_other: 'assets/images/tet_lantern_other.webp',
};

export const BACKGROUND_MUSIC_URL = 'assets/audio/bgm_tet_cave.mp3';
