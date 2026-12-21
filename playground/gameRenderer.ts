import {getConfig, THEME} from './constants';
import {
  BLOSSOM_BRANCHES,
  CONDUIT_PATH,
  ElementalPool,
  ElementType,
  ExitShrine,
  GOAT_MEDALLION_POS,
  HANGING_LANTERNS,
  LiftDef,
  LotusGateDef,
  PlatformRect,
  PRESSURE_PLATE,
  ROOM_HEIGHT,
  ROOM_PLATFORMS,
  ROOM_POOLS,
  ROOM_WIDTH,
} from './levelData';
import {SpriteAnimationState, SpriteRenderer} from './SpriteRenderer';
import {drawAsset} from './utils/helper';

export interface CharacterSim {
  element: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  facing: 'right' | 'left';
  isGrounded: boolean;
  wasGrounded: boolean;
  onLift: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  squashX: number;
  squashY: number;
  inExit: boolean;
  alive: boolean;
  animState: SpriteAnimationState;
}

export interface GemSim {
  id: string;
  element: ElementType;
  x: number;
  y: number;
  collected: boolean;
  bobPhase: number;
  animState: SpriteAnimationState;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'circle' | 'spark' | 'petal' | 'ring';
  rotation: number;
  vRot: number;
}

export interface RenderState {
  time: number;
  activeElement: ElementType;
  platePressed: boolean;
  plateVisualDepress: number; // 0..1
  conduitProgress: number; // 0..1 glow pulse travelling along conduit
  gateOpenProgress: number; // 0..1
  gateDef: LotusGateDef;
  liftDef: LiftDef;
  liftY: number;
  exits: ExitShrine[];
  characters: Record<ElementType, CharacterSim>;
  gems: GemSim[];
  particles: Particle[];
  exitStates: Record<ElementType, SpriteAnimationState>;
  lanternState: SpriteAnimationState;
  switchFlashTimer: number;
  roomClearTimer: number;
}

export interface SpriteRenderers {
  ember: SpriteRenderer;
  ripple: SpriteRenderer;
  crimsonGem: SpriteRenderer;
  cyanGem: SpriteRenderer;
  crimsonExit: SpriteRenderer;
  cyanExit: SpriteRenderer;
  lantern: SpriteRenderer;
}

/** Draw the serene Golden Goat Medallion in the upper-center gallery. */
export function drawGoatMedallion(
  ctx: CanvasRenderingContext2D,
  assets: Record<string, HTMLImageElement | null>,
  time: number,
) {
  const w = getConfig('assetGoatMedallionWidth') as number;
  const h = getConfig('assetGoatMedallionHeight') as number;
  const {cx, cy} = GOAT_MEDALLION_POS;
  const glow = 0.22 + 0.08 * Math.sin(time * 1.4);

  ctx.save();
  // Soft warm ambient halo behind medallion
  const r = Math.max(w * 0.85, 10);
  const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
  grad.addColorStop(0, `rgba(255, 206, 86, ${glow})`);
  grad.addColorStop(0.6, `rgba(232, 146, 36, ${glow * 0.35})`);
  grad.addColorStop(1, 'rgba(232, 146, 36, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  drawAsset(
    ctx,
    assets['goat_medallion'],
    cx - w / 2,
    cy - h / 2,
    w,
    h,
    (c) => {
      c.fillStyle = THEME.goldWarm;
      c.beginPath();
      c.arc(cx, cy, w * 0.44, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = THEME.goldBright;
      c.lineWidth = 4;
      c.stroke();
    },
  );
  ctx.restore();
}

/** Draw subtle arched masonry recess behind the Lotus Gate housing on Tier 3. */
export function drawGateHousing(
  ctx: CanvasRenderingContext2D,
  gateDef: LotusGateDef,
) {
  ctx.save();
  const frameX = gateDef.x - 10;
  const frameW = gateDef.width + 20;
  ctx.fillStyle = 'rgba(13, 18, 38, 0.72)';
  ctx.fillRect(frameX, 26, frameW, 220 - 26);
  ctx.strokeStyle = THEME.goldDark;
  ctx.lineWidth = 3;
  ctx.strokeRect(frameX + 1.5, 27.5, frameW - 3, 220 - 28.5);
  // Subtle recessed slot shadow
  ctx.fillStyle = 'rgba(6, 9, 22, 0.85)';
  ctx.fillRect(gateDef.x + 4, 26, gateDef.width - 8, 46);
  ctx.restore();
}

/** Draw recessed golden conduit line linking the Brass Pressure Plate -> Lotus Gate. */
export function drawConduit(
  ctx: CanvasRenderingContext2D,
  conduitProgress: number,
  platePressed: boolean,
  time: number,
) {
  if (CONDUIT_PATH.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer carved recess
  ctx.beginPath();
  ctx.moveTo(CONDUIT_PATH[0].x, CONDUIT_PATH[0].y);
  for (let i = 1; i < CONDUIT_PATH.length; i++) {
    ctx.lineTo(CONDUIT_PATH[i].x, CONDUIT_PATH[i].y);
  }
  ctx.strokeStyle = '#0c1124';
  ctx.lineWidth = 14;
  ctx.stroke();

  // Dim brass inlay track
  ctx.strokeStyle = platePressed ? '#7a5a18' : '#3a3852';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Compute total path length for smooth progressive illumination
  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 1; i < CONDUIT_PATH.length; i++) {
    const dx = CONDUIT_PATH[i].x - CONDUIT_PATH[i - 1].x;
    const dy = CONDUIT_PATH[i].y - CONDUIT_PATH[i - 1].y;
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    totalLen += len;
  }

  // Subtle unpressed directional amber hint dots
  if (!platePressed) {
    const phase = (time * 0.45) % 1;
    let targetDist = phase * totalLen;
    for (let i = 0; i < segLengths.length; i++) {
      if (targetDist <= segLengths[i]) {
        const t = segLengths[i] > 0 ? targetDist / segLengths[i] : 0;
        const px =
          CONDUIT_PATH[i].x +
          (CONDUIT_PATH[i + 1].x - CONDUIT_PATH[i].x) * t;
        const py =
          CONDUIT_PATH[i].y +
          (CONDUIT_PATH[i + 1].y - CONDUIT_PATH[i].y) * t;
        ctx.fillStyle = 'rgba(244, 185, 66, 0.55)';
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      targetDist -= segLengths[i];
    }
  }

  // Glowing golden energy beam once activated
  if (conduitProgress > 0.001) {
    let remaining = conduitProgress * totalLen;
    ctx.beginPath();
    ctx.moveTo(CONDUIT_PATH[0].x, CONDUIT_PATH[0].y);
    for (let i = 0; i < segLengths.length && remaining > 0; i++) {
      const seg = segLengths[i];
      if (remaining >= seg) {
        ctx.lineTo(CONDUIT_PATH[i + 1].x, CONDUIT_PATH[i + 1].y);
        remaining -= seg;
      } else {
        const t = seg > 0 ? remaining / seg : 0;
        ctx.lineTo(
          CONDUIT_PATH[i].x +
            (CONDUIT_PATH[i + 1].x - CONDUIT_PATH[i].x) * t,
          CONDUIT_PATH[i].y +
            (CONDUIT_PATH[i + 1].y - CONDUIT_PATH[i].y) * t,
        );
        remaining = 0;
      }
    }
    const pulse = 0.8 + 0.2 * Math.sin(time * 8);
    ctx.strokeStyle = `rgba(255, 214, 90, ${0.42 * pulse})`;
    ctx.lineWidth = 13;
    ctx.stroke();

    ctx.strokeStyle = THEME.goldBright;
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  // Small brass corner joints
  for (const pt of CONDUIT_PATH) {
    ctx.fillStyle = platePressed ? THEME.goldBright : THEME.goldDark;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0c1124';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

/** Draw brass elevator rails running vertically between Tier 2 and Tier 3. */
export function drawLiftRails(ctx: CanvasRenderingContext2D, liftDef: LiftDef) {
  ctx.save();
  const railXs = [liftDef.x + 14, liftDef.x + liftDef.width - 14];
  const topY = liftDef.topY - 24;
  const botY = liftDef.bottomY + 38;
  for (const rx of railXs) {
    ctx.fillStyle = '#0e1428';
    ctx.fillRect(rx - 5, topY, 10, botY - topY);
    ctx.fillStyle = '#a97926';
    ctx.fillRect(rx - 2, topY, 4, botY - topY);
    ctx.fillStyle = THEME.goldBright;
    ctx.fillRect(rx - 1, topY, 1.5, botY - topY);
    // Horizontal cross rivets
    for (let y = topY + 20; y < botY - 8; y += 36) {
      ctx.fillStyle = '#5c4014';
      ctx.fillRect(rx - 6, y, 12, 4);
    }
    // Dock caps
    ctx.fillStyle = THEME.goldWarm;
    ctx.beginPath();
    ctx.arc(rx, topY, 6, 0, Math.PI * 2);
    ctx.arc(rx, botY, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw decorative apricot blossom branches. */
export function drawBlossomBranches(
  ctx: CanvasRenderingContext2D,
  assets: Record<string, HTMLImageElement | null>,
) {
  const baseW = getConfig('assetApricotBranchWidth') as number;
  const baseH = getConfig('assetApricotBranchHeight') as number;
  for (const br of BLOSSOM_BRANCHES) {
    const s = br.scale ?? 1;
    const w = baseW * s;
    const h = baseH * s;
    ctx.save();
    ctx.translate(br.x + w / 2, br.y + h / 2);
    if (br.rotation) ctx.rotate(br.rotation);
    if (br.flipX) ctx.scale(-1, 1);
    drawAsset(ctx, assets['apricot_blossom_branch'], -w / 2, -h / 2, w, h, (c) => {
      c.fillStyle = '#3b2618';
      c.fillRect(-w * 0.4, -3, w * 0.8, 6);
      c.fillStyle = THEME.blossomYellow;
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.arc(i * 18, (i % 2) * 8, 7, 0, Math.PI * 2);
        c.fill();
      }
    });
    ctx.restore();
  }
}

/** Draw animated hanging red silk Tet lanterns. */
export function drawHangingLanterns(
  ctx: CanvasRenderingContext2D,
  renderers: SpriteRenderers,
  assets: Record<string, HTMLImageElement | null>,
  lanternState: SpriteAnimationState,
  time: number,
) {
  const baseW = getConfig('assetTetLanternWidth') as number;
  const baseH = getConfig('assetTetLanternHeight') as number;

  for (const l of HANGING_LANTERNS) {
    const sway = Math.sin(time * 1.45 + l.phase) * 0.065;
    const w = baseW * l.scale;
    const h = baseH * l.scale;

    ctx.save();
    ctx.translate(l.x, l.anchorY);
    ctx.rotate(sway);

    // Gold hanging cord
    ctx.strokeStyle = THEME.goldWarm;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, l.cordLength);
    ctx.stroke();

    // Soft warm glow halo behind lantern
    const glowY = l.cordLength + h * 0.44;
    const glowR = Math.max(w * 1.4, 8);
    const g = ctx.createRadialGradient(0, glowY, 4, 0, glowY, glowR);
    g.addColorStop(0, 'rgba(255, 166, 66, 0.32)');
    g.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, glowY, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Draw sliced animated lantern frame
    renderers.lantern.draw(
      ctx,
      lanternState,
      -w / 2,
      l.cordLength - 6,
      w,
      h,
      assets,
    );
    ctx.restore();
  }
}

/** Draw modular gold-bordered indigo brick platforms and sleek one-way step ledges. */
export function drawPlatforms(
  ctx: CanvasRenderingContext2D,
  assets: Record<string, HTMLImageElement | null>,
) {
  const tileSize = getConfig('assetIndigoBrickSize') as number;
  const tileImg = assets['indigo_brick_tile'];

  for (const p of ROOM_PLATFORMS) {
    if (p.oneWay) {
      drawOneWayStep(ctx, p);
      continue;
    }

    // Solid indigo brick fill tiled neatly with zero distortion
    ctx.save();
    ctx.beginPath();
    ctx.rect(p.x, p.y, p.width, p.height);
    ctx.clip();

    if (tileImg && tileImg.complete && tileImg.naturalWidth > 0) {
      for (let ty = p.y; ty < p.y + p.height; ty += tileSize) {
        for (let tx = p.x; tx < p.x + p.width; tx += tileSize) {
          ctx.drawImage(tileImg, tx, ty, tileSize, tileSize);
        }
      }
    } else {
      ctx.fillStyle = THEME.indigoMid;
      ctx.fillRect(p.x, p.y, p.width, p.height);
      ctx.strokeStyle = THEME.indigoBorder;
      ctx.lineWidth = 2;
      for (let ty = p.y; ty < p.y + p.height; ty += tileSize) {
        for (let tx = p.x; tx < p.x + p.width; tx += tileSize) {
          ctx.strokeRect(tx, ty, tileSize, tileSize);
        }
      }
    }
    ctx.restore();

    // Crisp outer gold bevel trim for unmistakable readability
    if (!p.isBorder) {
      ctx.save();
      ctx.strokeStyle = THEME.goldWarm;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(p.x + 1, p.y + 1, p.width - 2, p.height - 2);
      // Top warm edge highlight
      ctx.fillStyle = 'rgba(255, 224, 118, 0.45)';
      ctx.fillRect(p.x + 2, p.y + 1, p.width - 4, 3);
      ctx.restore();
    }
  }
}

function drawOneWayStep(ctx: CanvasRenderingContext2D, p: PlatformRect) {
  ctx.save();
  // Carved dark walnut wood step bound in burnished brass (visually readable as jump-through ledge)
  const r = 6;
  ctx.fillStyle = '#3c2419';
  ctx.beginPath();
  ctx.roundRect(p.x, p.y, p.width, p.height, r);
  ctx.fill();

  // Upper bright gold walking bar
  ctx.fillStyle = THEME.goldWarm;
  ctx.beginPath();
  ctx.roundRect(p.x, p.y, p.width, 7, [r, r, 0, 0]);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 240, 175, 0.5)';
  ctx.fillRect(p.x + 6, p.y + 1, p.width - 12, 2);

  // Brass border & end brackets
  ctx.strokeStyle = THEME.goldDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(p.x + 1, p.y + 1, p.width - 2, p.height - 2, r);
  ctx.stroke();

  // Corner brass rivets
  ctx.fillStyle = THEME.goldBright;
  for (const rx of [p.x + 10, p.x + p.width - 10]) {
    ctx.beginPath();
    ctx.arc(rx, p.y + p.height * 0.62, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Back layer of elemental pools (glowing recessed cavity + base liquid body). */
export function drawPoolsBack(ctx: CanvasRenderingContext2D, time: number) {
  for (const pool of ROOM_POOLS) {
    drawSinglePool(ctx, pool, time, 'back');
  }
}

/** Front wading ripple lip drawn slightly AFTER characters so feet visibly dip inside. */
export function drawPoolsFront(ctx: CanvasRenderingContext2D, time: number) {
  for (const pool of ROOM_POOLS) {
    drawSinglePool(ctx, pool, time, 'front');
  }
}

function drawSinglePool(
  ctx: CanvasRenderingContext2D,
  pool: ElementalPool,
  time: number,
  layer: 'back' | 'front',
) {
  const {x, y, width, depth, kind} = pool;
  ctx.save();

  if (layer === 'back') {
    // Soft ambient elemental glow radiating up from Lava & Water pools
    if (kind === 'lava' || kind === 'water') {
      const glowH = 38;
      const g = ctx.createLinearGradient(x, y - glowH, x, y + 6);
      if (kind === 'lava') {
        g.addColorStop(0, 'rgba(255, 118, 30, 0)');
        g.addColorStop(1, 'rgba(255, 130, 35, 0.35)');
      } else {
        g.addColorStop(0, 'rgba(52, 220, 245, 0)');
        g.addColorStop(1, 'rgba(52, 220, 245, 0.32)');
      }
      ctx.fillStyle = g;
      ctx.fillRect(x, y - glowH, width, glowH + 6);
    }

    // Recessed basin interior
    const bodyGrad = ctx.createLinearGradient(x, y - 4, x, y + depth);
    if (kind === 'lava') {
      bodyGrad.addColorStop(0, THEME.lavaTop);
      bodyGrad.addColorStop(0.35, THEME.lavaMid);
      bodyGrad.addColorStop(1, THEME.lavaDeep);
    } else if (kind === 'water') {
      bodyGrad.addColorStop(0, THEME.waterTop);
      bodyGrad.addColorStop(0.35, THEME.waterMid);
      bodyGrad.addColorStop(1, THEME.waterDeep);
    } else {
      bodyGrad.addColorStop(0, THEME.mudTop);
      bodyGrad.addColorStop(0.45, THEME.mudMid);
      bodyGrad.addColorStop(1, THEME.mudDeep);
    }

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(x, y + depth);
    const waveCount = Math.max(8, Math.floor(width / 16));
    const amp = kind === 'lava' ? 3.5 : kind === 'water' ? 3 : 2.5;
    const speed = kind === 'lava' ? 3.2 : kind === 'water' ? 4.0 : 1.7;
    const topBase = kind === 'mud' ? y - 2 : y - 4;
    for (let i = 0; i <= waveCount; i++) {
      const t = i / waveCount;
      const wx = x + t * width;
      const wy =
        topBase +
        Math.sin(t * Math.PI * 6 + time * speed) * amp +
        (kind === 'lava' ? Math.cos(t * Math.PI * 10 - time * 2.2) * 1.5 : 0);
      ctx.lineTo(wx, wy);
    }
    ctx.lineTo(x + width, y + depth);
    ctx.closePath();
    ctx.fill();

    // Brass-and-stone warning side curbs so pool boundaries read crisply
    const curbColor =
      kind === 'lava'
        ? THEME.crimsonGlow
        : kind === 'water'
          ? THEME.cyanGlow
          : '#8a8248';
    ctx.fillStyle = curbColor;
    ctx.fillRect(x - 3, y - 5, 5, 18);
    ctx.fillRect(x + width - 2, y - 5, 5, 18);

    // Mud skull/cross warning diamond marker inside basin bottom? Clean subtle ripple rings + dark bubbles!
    if (kind === 'mud') {
      // Heavy olive-dark bubbles & danger rim strokes
      for (let i = 0; i < 4; i++) {
        const bx = x + 18 + ((i * 29 + 11) % Math.max(20, width - 36));
        const cycle = (time * 0.7 + i * 0.37) % 1;
        const br = Math.max(0, 3 + Math.sin(cycle * Math.PI) * 5.5);
        const by = y + 8 - cycle * 10;
        ctx.fillStyle = 'rgba(130, 126, 62, 0.85)';
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1f1c0d';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      // Subtle warning chevron strip along bottom edge
      ctx.strokeStyle = 'rgba(176, 166, 86, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + depth - 5);
      ctx.lineTo(x + width - 8, y + depth - 5);
      ctx.stroke();
    } else {
      // Elemental rising sparks / bubbles
      for (let i = 0; i < 5; i++) {
        const cycle = (time * (kind === 'lava' ? 0.9 : 0.65) + i * 0.21) % 1;
        const px = x + 22 + ((i * 41) % Math.max(24, width - 44));
        const py = y - 2 - cycle * 20;
        const pr = Math.max(0, (1 - cycle) * (kind === 'lava' ? 4 : 3.2));
        ctx.fillStyle =
          kind === 'lava'
            ? `rgba(255, 224, 102, ${(1 - cycle) * 0.85})`
            : `rgba(180, 250, 255, ${(1 - cycle) * 0.8})`;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (kind !== 'mud') {
    // Translucent bright crest lip drawn in front of character boots for wading feel
    const crestGrad = ctx.createLinearGradient(x, y - 5, x, y + 10);
    if (kind === 'lava') {
      crestGrad.addColorStop(0, 'rgba(255, 232, 128, 0.82)');
      crestGrad.addColorStop(1, 'rgba(240, 76, 24, 0.08)');
    } else {
      crestGrad.addColorStop(0, 'rgba(204, 252, 255, 0.8)');
      crestGrad.addColorStop(1, 'rgba(30, 185, 220, 0.08)');
    }
    ctx.strokeStyle = crestGrad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    const waveCount = Math.max(8, Math.floor(width / 16));
    const speed = kind === 'lava' ? 3.2 : 4.0;
    for (let i = 0; i <= waveCount; i++) {
      const t = i / waveCount;
      const wx = x + t * width;
      const wy = y - 3 + Math.sin(t * Math.PI * 6 + time * speed) * 2.8;
      if (i === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();
  }

  ctx.restore();
}

/** Draw the Brass Pressure Plate on Tier 2 Center Ledge. */
export function drawPressurePlate(
  ctx: CanvasRenderingContext2D,
  pressed: boolean,
  visualDepress: number,
  time: number,
) {
  const {x, floorY, width, height} = PRESSURE_PLATE;
  const sink = visualDepress * 7;
  const plateH = Math.max(4, height - sink);
  const topY = floorY - plateH;

  ctx.save();
  // Glow halo when pressed or inviting pulse when unpressed
  const pulse = pressed ? 0.45 : 0.2 + 0.14 * Math.sin(time * 3.5);
  const r = Math.max(38, 1);
  const g = ctx.createRadialGradient(x, floorY - 6, 4, x, floorY - 6, r);
  g.addColorStop(0, `rgba(255, 214, 90, ${pulse})`);
  g.addColorStop(1, 'rgba(255, 190, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, floorY - 6, r, 0, Math.PI * 2);
  ctx.fill();

  // Base brass socket
  ctx.fillStyle = '#4e3510';
  ctx.fillRect(x - width / 2 - 4, floorY - 4, width + 8, 5);

  // Depressible brass cap
  ctx.fillStyle = pressed ? THEME.goldBright : THEME.goldWarm;
  ctx.beginPath();
  ctx.roundRect(x - width / 2, topY, width, plateH, [5, 5, 0, 0]);
  ctx.fill();
  ctx.strokeStyle = '#3b2609';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Center lotus diamond indicator
  ctx.fillStyle = pressed ? '#fff9d6' : '#855613';
  ctx.fillRect(x - 10, topY + 2, 20, Math.max(2, plateH * 0.45));
  ctx.restore();
}

/** Draw the Ornate Lotus Gate sliding smoothly upward. */
export function drawLotusGate(
  ctx: CanvasRenderingContext2D,
  assets: Record<string, HTMLImageElement | null>,
  gateDef: LotusGateDef,
  openProgress: number,
) {
  const currentY = gateDef.closedTopY - openProgress * gateDef.openOffsetY;
  ctx.save();
  // Clip gate cleanly below the top ceiling border so it recesses into the archway
  ctx.beginPath();
  ctx.rect(gateDef.x - 12, 26, gateDef.width + 24, 220 - 26);
  ctx.clip();

  drawAsset(
    ctx,
    assets['lotus_gate'],
    gateDef.x,
    currentY,
    gateDef.width,
    gateDef.height,
    (c) => {
      c.fillStyle = THEME.indigoDeep;
      c.fillRect(gateDef.x, currentY, gateDef.width, gateDef.height);
      c.strokeStyle = THEME.goldWarm;
      c.lineWidth = 4;
      c.strokeRect(gateDef.x, currentY, gateDef.width, gateDef.height);
      c.fillStyle = THEME.goldBright;
      c.beginPath();
      c.arc(
        gateDef.x + gateDef.width / 2,
        currentY + gateDef.height / 2,
        14,
        0,
        Math.PI * 2,
      );
      c.fill();
    },
  );
  ctx.restore();
}

/** Draw the Gilded Timber Lift riding smoothly between Tier 2 and Tier 3. */
export function drawLift(
  ctx: CanvasRenderingContext2D,
  assets: Record<string, HTMLImageElement | null>,
  liftDef: LiftDef,
  liftY: number,
) {
  ctx.save();
  drawAsset(
    ctx,
    assets['gilded_lift'],
    liftDef.x,
    liftY,
    liftDef.width,
    liftDef.height,
    (c) => {
      c.fillStyle = '#4a2a16';
      c.fillRect(liftDef.x, liftY, liftDef.width, liftDef.height);
      c.strokeStyle = THEME.goldWarm;
      c.lineWidth = 3;
      c.strokeRect(liftDef.x, liftY, liftDef.width, liftDef.height);
    },
  );
  ctx.restore();
}

/** Draw matching Crimson & Cyan Shrine Exit archways with glowing elemental emblems. */
export function drawExits(
  ctx: CanvasRenderingContext2D,
  renderers: SpriteRenderers,
  assets: Record<string, HTMLImageElement | null>,
  exits: ExitShrine[],
  exitStates: Record<ElementType, SpriteAnimationState>,
  characters: Record<ElementType, CharacterSim>,
  time: number,
) {
  for (const ex of exits) {
    const isEmber = ex.element === 'ember';
    const occupied = characters[ex.element].inExit;
    const drawW = Math.max(ex.width, 72);
    const drawX = ex.x - drawW / 2;
    const drawY = ex.floorY - ex.height;

    ctx.save();
    // Soft glowing aura around doorway
    const glowR = Math.max(occupied ? 82 : 60, 10);
    const g = ctx.createRadialGradient(
      ex.x,
      ex.floorY - ex.height * 0.45,
      8,
      ex.x,
      ex.floorY - ex.height * 0.45,
      glowR,
    );
    const alpha = occupied ? 0.55 + 0.15 * Math.sin(time * 8) : 0.28;
    if (isEmber) {
      g.addColorStop(0, `rgba(255, 110, 62, ${alpha})`);
      g.addColorStop(1, 'rgba(255, 90, 40, 0)');
    } else {
      g.addColorStop(0, `rgba(60, 228, 255, ${alpha})`);
      g.addColorStop(1, 'rgba(40, 200, 240, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ex.x, ex.floorY - ex.height * 0.45, glowR, 0, Math.PI * 2);
    ctx.fill();

    const renderer = isEmber ? renderers.crimsonExit : renderers.cyanExit;
    renderer.draw(
      ctx,
      exitStates[ex.element],
      drawX,
      drawY,
      drawW,
      ex.height,
      assets,
    );

    // Clear color + shape elemental icon badge floating above lintel
    const badgeY = drawY - 12 + Math.sin(time * 2.5 + (isEmber ? 0 : 1.5)) * 3;
    ctx.fillStyle = isEmber ? THEME.crimson : THEME.cyan;
    ctx.strokeStyle = THEME.cream;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex.x, badgeY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Flame vs Water-Drop micro silhouette
    ctx.fillStyle = THEME.cream;
    if (occupied) {
      // Crisp checkmark when matching spirit stands inside
      ctx.strokeStyle = THEME.cream;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ex.x - 4.5, badgeY);
      ctx.lineTo(ex.x - 1, badgeY + 3.5);
      ctx.lineTo(ex.x + 5, badgeY - 3.5);
      ctx.stroke();
    } else if (isEmber) {
      ctx.beginPath();
      ctx.moveTo(ex.x, badgeY - 5);
      ctx.quadraticCurveTo(ex.x + 5, badgeY + 1, ex.x, badgeY + 5);
      ctx.quadraticCurveTo(ex.x - 5, badgeY + 1, ex.x, badgeY - 5);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(ex.x, badgeY - 5);
      ctx.quadraticCurveTo(ex.x + 5, badgeY + 2, ex.x, badgeY + 5);
      ctx.quadraticCurveTo(ex.x - 5, badgeY + 2, ex.x, badgeY - 5);
      ctx.fill();
    }

    ctx.restore();
  }
}

/** Draw floating Crimson Lantern Gems and Cyan Dew Gems. */
export function drawGems(
  ctx: CanvasRenderingContext2D,
  renderers: SpriteRenderers,
  assets: Record<string, HTMLImageElement | null>,
  gems: GemSim[],
  time: number,
) {
  const crimsonSize = getConfig('assetCrimsonGemSize') as number;
  const cyanSize = getConfig('assetCyanGemSize') as number;

  for (const gem of gems) {
    if (gem.collected) continue;
    const isEmber = gem.element === 'ember';
    const size = isEmber ? crimsonSize : cyanSize;
    const bob = Math.sin(time * 3.1 + gem.bobPhase) * 5;
    const gx = gem.x;
    const gy = gem.y + bob;

    ctx.save();
    // Subtle gem glow halo
    const r = Math.max(size * 0.72, 6);
    const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, r);
    if (isEmber) {
      g.addColorStop(0, 'rgba(255, 118, 72, 0.52)');
      g.addColorStop(1, 'rgba(255, 80, 40, 0)');
    } else {
      g.addColorStop(0, 'rgba(72, 232, 255, 0.52)');
      g.addColorStop(1, 'rgba(40, 195, 240, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fill();

    const renderer = isEmber ? renderers.crimsonGem : renderers.cyanGem;
    renderer.draw(
      ctx,
      gem.animState,
      gx - size / 2,
      gy - size / 2,
      size,
      size,
      assets,
    );
    ctx.restore();
  }
}

/** Draw Ember & Ripple with grounded sprites, squash-and-stretch, and active halo signifier. */
export function drawCharacters(
  ctx: CanvasRenderingContext2D,
  renderers: SpriteRenderers,
  assets: Record<string, HTMLImageElement | null>,
  characters: Record<ElementType, CharacterSim>,
  activeElement: ElementType,
  time: number,
  switchFlashTimer: number,
) {
  // Draw inactive character behind active character so active spirit pops cleanly
  const order: ElementType[] =
    activeElement === 'ember' ? ['ripple', 'ember'] : ['ember', 'ripple'];

  for (const el of order) {
    const ch = characters[el];
    if (!ch.alive) continue;
    const isActive = el === activeElement;
    const isEmber = el === 'ember';
    const cx = ch.x + ch.width / 2;
    const footY = ch.y + ch.height;

    ctx.save();
    // Soft ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(cx, footY + 1, isActive ? 19 : 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Active spirit ring on floor + gentle floating downward triangle pointer above head
    if (isActive) {
      const ringPulse = 1 + 0.08 * Math.sin(time * 5.2);
      ctx.strokeStyle = isEmber ? THEME.goldBright : THEME.cyanGlow;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(cx, footY + 1, 22 * ringPulse, 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Switch ripple flash ring
      if (switchFlashTimer > 0) {
        const p = 1 - switchFlashTimer / 0.35;
        ctx.strokeStyle = isEmber
          ? `rgba(255, 220, 100, ${1 - p})`
          : `rgba(128, 245, 255, ${1 - p})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, ch.y + ch.height * 0.45, Math.max(0, 18 + p * 38), 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Subtle soft aura behind character
    const auraR = Math.max(isActive ? 42 : 30, 8);
    const aura = ctx.createRadialGradient(
      cx,
      ch.y + ch.height * 0.5,
      4,
      cx,
      ch.y + ch.height * 0.5,
      auraR,
    );
    if (isEmber) {
      aura.addColorStop(0, isActive ? 'rgba(255, 130, 50, 0.34)' : 'rgba(255, 110, 40, 0.16)');
      aura.addColorStop(1, 'rgba(255, 90, 30, 0)');
    } else {
      aura.addColorStop(0, isActive ? 'rgba(65, 228, 255, 0.32)' : 'rgba(65, 210, 245, 0.14)');
      aura.addColorStop(1, 'rgba(40, 180, 240, 0)');
    }
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, ch.y + ch.height * 0.5, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Squash-and-stretch pivoted around boots (cx, footY)
    ctx.translate(cx, footY);
    ctx.scale(ch.squashX, ch.squashY);

    const drawW = isEmber ? 56 : 66;
    const drawH = 74;
    const flipX = ch.facing === 'left'; // Both spritesheets visually face RIGHT (3 o'clock)
    const renderer = isEmber ? renderers.ember : renderers.ripple;

    if (!isActive) {
      ctx.globalAlpha = 0.88;
    }
    renderer.draw(
      ctx,
      ch.animState,
      -drawW / 2,
      -drawH + 2,
      drawW,
      drawH,
      assets,
      flipX,
    );
    ctx.globalAlpha = 1;
    ctx.restore();

    // Floating active indicator chevron above active spirit
    if (isActive) {
      const py = ch.y - 24 + Math.sin(time * 5.5) * 3.5;
      ctx.save();
      ctx.fillStyle = isEmber ? THEME.goldBright : THEME.cyanGlow;
      ctx.strokeStyle = '#10152a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, py + 9);
      ctx.lineTo(cx - 7, py);
      ctx.lineTo(cx + 7, py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}

/** Draw transient particles (ember motes, dew sparkles, golden conduit bursts, victory petals). */
export function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
) {
  for (const pt of particles) {
    const t = pt.maxLife > 0 ? Math.max(0, pt.life / pt.maxLife) : 0;
    const alpha = Math.max(0, Math.min(1, pt.alpha * t));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rotation);

    if (pt.kind === 'petal') {
      // Golden Vietnamese apricot blossom petal (hoa mai)
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(0, pt.size * 1.1), Math.max(0, pt.size * 0.65), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = THEME.blossomAmber;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0, pt.size * 0.24), 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'spark') {
      ctx.fillStyle = pt.color;
      const s = Math.max(0, pt.size);
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.4);
      ctx.lineTo(s * 0.45, 0);
      ctx.lineTo(0, s * 1.4);
      ctx.lineTo(-s * 0.45, 0);
      ctx.closePath();
      ctx.fill();
    } else if (pt.kind === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0, pt.size * (1.8 - t)), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0, pt.size), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** Draw subtle atmospheric dust motes drifting across the warm lantern cave. */
export function drawAmbientMotes(ctx: CanvasRenderingContext2D, time: number) {
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const px = ((i * 97 + time * (8 + (i % 4) * 3)) % (ROOM_WIDTH - 80)) + 40;
    const py =
      ((i * 73 + Math.sin(time * 0.7 + i * 1.3) * 26) % (ROOM_HEIGHT - 100)) + 40;
    const a = 0.14 + 0.12 * Math.sin(time * 1.8 + i * 2.1);
    ctx.fillStyle = i % 3 === 0 ? `rgba(255, 224, 120, ${a})` : `rgba(255, 196, 110, ${a * 0.8})`;
    ctx.beginPath();
    ctx.arc(px, py, 1.5 + (i % 3) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw brief soft elemental veil when room clears or resets. */
export function drawSceneFinishOverlay(
  ctx: CanvasRenderingContext2D,
  roomClearTimer: number,
) {
  if (roomClearTimer > 0) {
    const a = Math.min(0.28, roomClearTimer * 0.18);
    ctx.save();
    ctx.fillStyle = `rgba(255, 222, 115, ${a})`;
    ctx.fillRect(0, 0, ROOM_WIDTH, ROOM_HEIGHT);
    ctx.restore();
  }
}
