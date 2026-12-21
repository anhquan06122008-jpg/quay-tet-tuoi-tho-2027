import {getConfig} from './constants';

export type ElementType = 'ember' | 'ripple';
export type PoolKind = 'lava' | 'water' | 'mud';

export interface PlatformRect {
  x: number;
  y: number;
  width: number;
  height: number;
  oneWay?: boolean;
  /** Decorative tile sizing override */
  isBorder?: boolean;
}

export interface ElementalPool {
  id: string;
  kind: PoolKind;
  x: number;
  y: number; // Surface floor line (where characters walk / wade)
  width: number;
  depth: number;
  /** Hazard hitbox inset from left/right brick edges for fair grazing */
  insetX: number;
}

export interface GemSpawn {
  id: string;
  element: ElementType;
  x: number; // Center X
  y: number; // Center Y
}

export interface ExitShrine {
  id: string;
  element: ElementType;
  x: number; // Center X
  floorY: number; // Grounded Y
  width: number;
  height: number;
}

export interface PressurePlate {
  x: number; // Center X
  floorY: number;
  width: number;
  height: number;
}

export interface LotusGateDef {
  x: number; // Left X
  closedTopY: number; // Top Y when closed
  openOffsetY: number; // How many px it slides upward
  width: number;
  height: number;
}

export interface LiftDef {
  x: number;
  width: number;
  height: number;
  bottomY: number; // Tier 2 dock
  topY: number; // Tier 3 dock
}

export interface HangingLanternDef {
  x: number;
  anchorY: number;
  cordLength: number;
  phase: number;
  scale: number;
}

export interface BlossomBranchDef {
  x: number;
  y: number;
  flipX?: boolean;
  rotation?: number;
  scale?: number;
}

// ============================================================================
// SINGLE-SOURCE-OF-TRUTH 1280x720 THREE-TIER TET LANTERN CAVE ROOM
// ============================================================================
export const ROOM_WIDTH = 1280;
export const ROOM_HEIGHT = 720;

export const SPAWN_POINTS: Record<ElementType, {x: number; y: number}> = {
  ember: {x: 158, y: 640 - 56},
  ripple: {x: 214, y: 640 - 56},
};

export const PLAYER_HITBOX = {
  width: 30,
  height: 56,
};

/**
 * Solid platforms and one-way step ledges.
 * Floors across Lava/Water pools remain flat at tier Y so characters wade
 * seamlessly with zero 8px snags; mud pits leave gaps between brick decks!
 */
export const ROOM_PLATFORMS: PlatformRect[] = [
  // Perimeter walls & subtle crown ceiling
  {x: 0, y: 0, width: 40, height: 720, isBorder: true},
  {x: 1240, y: 0, width: 40, height: 720, isBorder: true},
  {x: 0, y: 0, width: 1280, height: 26, isBorder: true},

  // --- TIER 1 (Floor y=640, thick base down to y=720) ---
  // Left terrace + continuous support under lava pool (x=280..500) + stone island (x=500..660)
  {x: 40, y: 640, width: 620, height: 80},
  // Lower bed beneath Tier 1 Mud Pit (x=660..780) so pit looks carved into indigo masonry
  {x: 660, y: 676, width: 120, height: 44},
  // Right terrace (x=780..1240)
  {x: 780, y: 640, width: 460, height: 80},

  // One-way climb steps between Tier 1 (640) and Tier 2 (460) — 90px vertical each!
  // Left step: Ripple jumps up-left from x=160..240 -> steps on x=40..136 -> jumps up-right onto Tier 2 Left (x=156..260)
  {x: 40, y: 550, width: 96, height: 26, oneWay: true},
  // Right step: Ember jumps up-right from x=980..1120 -> steps on x=1112..1240 -> jumps up-left onto Tier 2 Right Deck (x=760..1040)
  {x: 1112, y: 550, width: 128, height: 26, oneWay: true},

  // --- TIER 2 (Floor y=460, slab height 40) ---
  // Left deck (x=156..260) + continuous support under Water Pool (x=260..480) + Center Ledge (x=480..640)
  {x: 156, y: 460, width: 484, height: 40},
  // Recessed trough floor under Tier 2 Mud Pit (x=640..760)
  {x: 640, y: 488, width: 120, height: 12},
  // Right deck (x=760..1040) — meets Gilded Timber Lift at x=1056
  {x: 760, y: 460, width: 280, height: 40},

  // --- TIER 3 (Floor y=220, slab height 40) ---
  // Left Shrine Terrace (x=40..630)
  {x: 40, y: 220, width: 590, height: 40},
  // Recessed trough floor under Tier 3 Mud Pit (x=630..740)
  {x: 630, y: 248, width: 110, height: 12},
  // Right Landing Deck (x=740..1044) — meets Gilded Timber Lift at x=1056
  {x: 740, y: 220, width: 304, height: 40},
];

/**
 * Shared visual & collision definitions for elemental pools and mud pits.
 */
export const ROOM_POOLS: ElementalPool[] = [
  // Tier 1 Lava Pool: Ember wades safely, Ripple harmed
  {id: 'lava_t1', kind: 'lava', x: 280, y: 640, width: 220, depth: 36, insetX: 8},
  // Tier 1 Mud Pit: harms BOTH spirits
  {id: 'mud_t1', kind: 'mud', x: 660, y: 648, width: 120, depth: 32, insetX: 6},
  // Tier 2 Water Pool: Ripple wades safely, Ember harmed
  {id: 'water_t2', kind: 'water', x: 260, y: 460, width: 220, depth: 28, insetX: 8},
  // Tier 2 Mud Pit: harms BOTH spirits
  {id: 'mud_t2', kind: 'mud', x: 640, y: 468, width: 120, depth: 24, insetX: 6},
  // Tier 3 Mud Pit: harms BOTH spirits
  {id: 'mud_t3', kind: 'mud', x: 630, y: 228, width: 110, depth: 24, insetX: 6},
];

/**
 * 6 Collectible Gems: 3 Crimson Lantern Gems (Ember only), 3 Cyan Dew Gems (Ripple only).
 */
export const GEM_SPAWNS: GemSpawn[] = [
  // Tier 1 Lava Pool
  {id: 'crimson_1', element: 'ember', x: 390, y: 604},
  // Tier 2 Right Deck
  {id: 'crimson_2', element: 'ember', x: 905, y: 422},
  // Tier 3 Past Lotus Gate
  {id: 'crimson_3', element: 'ember', x: 382, y: 184},
  // Tier 2 Water Pool
  {id: 'cyan_1', element: 'ripple', x: 370, y: 424},
  // Tier 2 Center Ledge
  {id: 'cyan_2', element: 'ripple', x: 520, y: 424},
  // Tier 3 Past Lotus Gate
  {id: 'cyan_3', element: 'ripple', x: 214, y: 184},
];

/**
 * Brass Pressure Plate on Tier 2 Center Ledge — opens & latches Tier 3 Lotus Gate permanently.
 */
export const PRESSURE_PLATE: PressurePlate = {
  x: 586,
  floorY: 460,
  width: 58,
  height: 12,
};

/**
 * Path points for the recessed Golden Conduit carved along the indigo wall
 * from Brass Pressure Plate -> Lotus Gate.
 */
export const CONDUIT_PATH: Array<{x: number; y: number}> = [
  {x: 586, y: 458},
  {x: 586, y: 384},
  {x: 504, y: 384},
  {x: 504, y: 220},
];

/**
 * Ornate Lotus Gate on Tier 3 (x=475..533, height 152 -> fits aspect 0.378 cleanly).
 */
export function getLotusGateDef(): LotusGateDef {
  const width = getConfig('assetLotusGateWidth') as number;
  const height = getConfig('assetLotusGateHeight') as number;
  return {
    x: 475,
    closedTopY: 220 - height, // 68
    openOffsetY: 112, // Slides up to top -44, bottom at 108 -> 112px clear gap!
    width,
    height,
  };
}

/**
 * Gilded Timber Lift traveling on brass rails between Tier 2 (y=460) and Tier 3 (y=220).
 */
export function getLiftDef(): LiftDef {
  const width = getConfig('assetGildedLiftWidth') as number;
  const height = getConfig('assetGildedLiftHeight') as number;
  return {
    x: 1058,
    width,
    height,
    bottomY: 460,
    topY: 220,
  };
}

/**
 * Top-tier matching Shrine Exit Archways.
 */
export function getExitShrines(): ExitShrine[] {
  const exitH = getConfig('assetExitHeight') as number;
  const crimsonW = Math.round(
    exitH * (getConfig('assetCrimsonExitAspectRatio') as number),
  );
  const cyanW = Math.round(
    exitH * (getConfig('assetCyanExitAspectRatio') as number),
  );
  return [
    {
      id: 'exit_ember',
      element: 'ember',
      x: 296,
      floorY: 220,
      width: crimsonW,
      height: exitH,
    },
    {
      id: 'exit_ripple',
      element: 'ripple',
      x: 126,
      floorY: 220,
      width: cyanW,
      height: exitH,
    },
  ];
}

/**
 * Festive hanging red silk Tet lanterns positioned in calm non-obstructive upper margins.
 */
export const HANGING_LANTERNS: HangingLanternDef[] = [
  {x: 104, anchorY: 24, cordLength: 22, phase: 0.2, scale: 0.92},
  {x: 432, anchorY: 24, cordLength: 18, phase: 1.4, scale: 0.85},
  {x: 840, anchorY: 24, cordLength: 24, phase: 2.5, scale: 0.92},
  {x: 228, anchorY: 260, cordLength: 20, phase: 0.8, scale: 0.82},
  {x: 940, anchorY: 260, cordLength: 18, phase: 2.1, scale: 0.82},
  {x: 120, anchorY: 500, cordLength: 10, phase: 1.7, scale: 0.72},
  {x: 904, anchorY: 500, cordLength: 18, phase: 3.0, scale: 0.78},
];

/**
 * Decorative yellow apricot blossom (hoa mai) branches tucked cleanly in margins.
 */
export const BLOSSOM_BRANCHES: BlossomBranchDef[] = [
  {x: 34, y: 20, flipX: false, rotation: 0.14, scale: 0.86},
  {x: 1126, y: 20, flipX: true, rotation: -0.14, scale: 0.86},
  {x: 946, y: 254, flipX: true, rotation: 0.08, scale: 0.68},
  {x: 36, y: 492, flipX: false, rotation: 0.22, scale: 0.64},
];

/**
 * Golden Goat Medallion focal ornament centered in the serene cavern gallery.
 */
export const GOAT_MEDALLION_POS = {
  cx: 816,
  cy: 344,
};
