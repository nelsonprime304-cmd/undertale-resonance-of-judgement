import type { BoneKind, Direction4, VisualStyleMode } from '../core/types';
import type { FriskFirstPersonVisual, SansHandState } from '../battle/types';

type PixelCanvas = OffscreenCanvas | HTMLCanvasElement;
const spriteCache = new Map<string, PixelCanvas | null>();

function makeSurface(w: number, h: number): PixelCanvas | null {
  if (typeof OffscreenCanvas !== 'undefined') {
    try {
      return new OffscreenCanvas(w, h);
    } catch {
      // fallback
    }
  }
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

export function drawPixelMatrix(
  ctx: CanvasRenderingContext2D,
  cacheKey: string,
  rows: readonly string[],
  palette: Record<string, string>,
  x: number,
  y: number,
  scale = 1,
  flipX = false,
): void {
  let surf = spriteCache.get(cacheKey);
  if (surf === undefined) {
    const h = rows.length;
    const w = Math.max(...rows.map((r) => r.length));
    surf = makeSurface(w, h);
    if (surf) {
      const sctx = surf.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
      if (sctx) {
        sctx.imageSmoothingEnabled = false;
        for (let py = 0; py < h; py++) {
          const row = rows[py];
          for (let px = 0; px < row.length; px++) {
            const ch = row[px];
            if (ch === '.' || ch === ' ') continue;
            const col = palette[ch];
            if (!col) continue;
            sctx.fillStyle = col;
            sctx.fillRect(px, py, 1, 1);
          }
        }
      }
    }
    spriteCache.set(cacheKey, surf ?? null);
  }

  const rx = Math.round(x);
  const ry = Math.round(y);
  ctx.imageSmoothingEnabled = false;

  if (surf) {
    const dw = Math.max(1, Math.round(surf.width * scale));
    const dh = Math.max(1, Math.round(surf.height * scale));
    if (flipX) {
      ctx.save();
      ctx.translate(rx + dw, ry);
      ctx.scale(-1, 1);
      ctx.drawImage(surf, 0, 0, dw, dh);
      ctx.restore();
    } else {
      ctx.drawImage(surf, rx, ry, dw, dh);
    }
  }
}

const FRISK_MATRIX: readonly string[] = [
  '........KKKKKKKK........',
  '......KKHHHHHHHHKK......',
  '.....KHHHHHHHHHHHHK.....',
  '....KHHHHHHHHHHHHHHK....',
  '....KHHHSSSSSSSSHHHK....',
  '....KHHSSSeeSSeeSHHK....',
  '....KHHSSSSSSSSSSHHK....',
  '.....KHSSSSmmSSSSHK.....',
  '......KKSSSSSSSSKK......',
  '.....KKBBBBBBBBBBKK.....',
  '....KBBBBBBBBBBBBBBK....',
  '...KBBPPPPPPPPPPPPBBK...',
  '...KBBBBBBBBBBBBBBBBK...',
  '...KBBPPPPPPPPPPPPBBK...',
  '...KSSBBBBBBBBBBBBSSK...',
  '...KSSBBBBBBBBBBBBSSK...',
  '....KKTTTTTTTTTTTTKK....',
  '.....KTTTTKKKKTTTTK.....',
  '.....KTTTTK..KTTTTK.....',
  '.....KDDDDK..KDDDDK.....',
  '.....KKKKKK..KKKKKK.....',
];

const SANS_OVERWORLD_MATRIX: readonly string[] = [
  '......KKKKKKKK......',
  '....KKWWWWWWWWKK....',
  '...KWWWWWWWWWWWWK...',
  '..KWWWKKWWWWKKWWWK..',
  '..KWWWKKWWWWKKWWWK..',
  '..KWWWWWWKKWWWWWWK..',
  '...KWWKKKKKKKKWWK...',
  '....KKWWWWWWWWKK....',
  '...KKFJJJJJJJJFKK...',
  '..KFFJJJWWWWJJJFFK..',
  '..KJJJJJWWWWJJJJJK..',
  '..KJJJJJWWWWJJJJJK..',
  '..KJJJJJWWWWJJJJJK..',
  '...KKJJJJJJJJJJKK...',
  '....KSSSWKKWSSSK....',
  '....KSSSWKKWSSSK....',
  '....KPPPPKKPPPPK....',
  '....KKKKK..KKKKK....',
];

const SOUL_HEART_MATRIX: readonly string[] = [
  '.RR..RR.',
  'RRRRRRRR',
  'RRRRRRRR',
  'RRRRRRRR',
  '.RRRRRR.',
  '..RRRR..',
  '...RR...',
];

/**
 * Renderiza a Frisk/Chara en perspectiva de primera persona (escalando según su profundidad en el Corredor
 * y dibujando el Cuchillo Real y sus micro-gestos diegéticos para el *Ojo de Sans*).
 */
export function drawFirstPersonFrisk(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  vis: FriskFirstPersonVisual,
  style: VisualStyleMode,
  timeSec: number,
): void {
  const bw = style === 'classic-monochrome';
  const scale = 1.65 + vis.corridorDepth * 2.15;
  const isChara = vis.mentalTier >= 3;
  const bob = Math.sin(timeSec * 3.5) * 1.5;
  const hurtX = vis.hurtShakeTimer > 0 ? (Math.floor(timeSec * 60) % 2 === 0 ? -3 : 3) : 0;
  const crouchY = vis.stanceTell === 'pre_jump' ? 3 : 0;

  const pal: Record<string, string> = {
    K: '#09070a',
    H: bw ? '#242424' : '#4b2d1f',
    S: bw ? '#dedede' : isChara ? '#f2d3be' : '#e6b86e',
    e: isChara ? '#ff1e34' : '#181112',
    m: isChara ? '#ff1e34' : '#3a241c',
    B: bw ? '#b8b8b8' : isChara ? '#49b85e' : '#3d68d8',
    P: bw ? '#efefef' : isChara ? '#e8df74' : '#c94ac7',
    T: bw ? '#4a4a4a' : '#30283b',
    D: bw ? '#dadada' : '#573828',
  };

  const w = 24 * scale;
  const h = 21 * scale;
  const left = cx - w * 0.5 + hurtX + vis.lateralOffset;
  const top = footY - h + bob + crouchY;

  // Sombra proyectada en el suelo del corredor
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.fillRect(Math.round(cx - w * 0.34), Math.round(footY - 3), Math.round(w * 0.68), Math.max(3, Math.round(3 * scale * 0.5)));

  drawPixelMatrix(
    ctx,
    `frisk-${style}-${isChara ? 'c' : 'f'}`,
    FRISK_MATRIX,
    pal,
    left,
    top,
    scale,
  );

  // Destello de ojos rojos Chara y sonrisa más ancha en tiers altos
  if (vis.mentalTier >= 2) {
    ctx.fillStyle = '#ff2238';
    const eyeY = Math.round(top + 5.2 * scale);
    ctx.fillRect(Math.round(cx - 2.6 * scale + hurtX), eyeY, Math.max(2, Math.round(scale * 1.1)), Math.max(2, Math.round(scale)));
    ctx.fillRect(Math.round(cx + 1.5 * scale + hurtX), eyeY, Math.max(2, Math.round(scale * 1.1)), Math.max(2, Math.round(scale)));
  }

  // Dibujar el Cuchillo Real según postura / telegrafía del tajo hacia la pantalla
  ctx.save();
  let knifeX = cx + 6.5 * scale + hurtX;
  let knifeY = top + 11 * scale;
  let angle = -0.35;

  if (vis.slashState === 'telegraph_left') {
    knifeX = cx - 9 * scale;
    knifeY = top + 7 * scale;
    angle = -1.15;
  } else if (vis.slashState === 'telegraph_right') {
    knifeX = cx + 9 * scale;
    knifeY = top + 7 * scale;
    angle = 1.15;
  } else if (vis.slashState === 'telegraph_center') {
    knifeX = cx;
    knifeY = top + 3 * scale;
    angle = 0;
  } else if (vis.slashState === 'strike' || vis.slashState === 'double_strike') {
    knifeX = cx;
    knifeY = top + 12 * scale;
    angle = 0.78;
  }

  ctx.translate(Math.round(knifeX), Math.round(knifeY));
  ctx.rotate(angle);
  // Empuñadura
  ctx.fillStyle = '#5c2828';
  ctx.fillRect(-2, 0, Math.max(3, Math.round(2 * scale)), Math.max(4, Math.round(3.5 * scale)));
  // Hoja del Cuchillo Real con filo rojo Determinación
  ctx.fillStyle = '#f5f0e6';
  ctx.fillRect(
    -2,
    -Math.round(8.5 * scale),
    Math.max(3, Math.round(2.4 * scale)),
    Math.round(8.5 * scale),
  );
  ctx.fillStyle = '#ff2238';
  ctx.fillRect(
    -2,
    -Math.round(8.5 * scale),
    Math.max(1, Math.round(0.9 * scale)),
    Math.round(8.5 * scale),
  );
  ctx.restore();
}

/**
 * Dibuja las manos esqueléticas de Sans en PRIMERA PERSONA en los bordes inferiores de la cámara.
 * Responde en vivo a cada gesto táctil: Azote 4D, invocación de Gaster Blaster, compresión de Caja,
 * agotamiento y el bloqueo con hueso agrietado en Último Aliento (0.0001 HP).
 */
export function drawFirstPersonSansHands(
  ctx: CanvasRenderingContext2D,
  leftHand: SansHandState,
  rightHand: SansHandState,
  style: VisualStyleMode,
  timeSec: number,
  cameraShiftX: number,
): void {
  drawSingleForegroundHand(ctx, 'left', leftHand, style, timeSec, cameraShiftX);
  drawSingleForegroundHand(ctx, 'right', rightHand, style, timeSec, cameraShiftX);
}

function drawSingleForegroundHand(
  ctx: CanvasRenderingContext2D,
  side: 'left' | 'right',
  hand: SansHandState,
  style: VisualStyleMode,
  timeSec: number,
  cameraShiftX: number,
): void {
  const isLeft = side === 'left';
  const bw = style === 'classic-monochrome';
  const breath = Math.sin(timeSec * (hand.pose === 'tired_droop' ? 5.2 : 2.3) + (isLeft ? 0 : 1.4)) * 3;

  let baseX = isLeft ? 64 : 576;
  let baseY = 304 + breath;
  let palmOffsetX = 0;
  let palmOffsetY = 0;

  switch (hand.pose) {
    case 'pocket':
      baseY = 324 + breath * 0.5;
      break;
    case 'idle_float':
      baseY = 292 + breath;
      break;
    case 'slam_down':
      baseY = 302;
      palmOffsetY = 12;
      break;
    case 'slam_up':
      baseY = 268;
      palmOffsetY = -16;
      break;
    case 'slam_left':
      baseY = 284;
      palmOffsetX = -22;
      break;
    case 'slam_right':
      baseY = 284;
      palmOffsetX = 22;
      break;
    case 'summon_blaster':
      baseY = 276;
      palmOffsetX = isLeft ? 16 : -16;
      palmOffsetY = -10;
      break;
    case 'box_morph':
      baseY = 280;
      palmOffsetX = isLeft ? 32 : -32;
      break;
    case 'shortcut_snap':
      baseY = 276;
      palmOffsetY = -10;
      break;
    case 'tired_droop':
      baseY = 312 + Math.sin(timeSec * 14) * 1.5;
      break;
    case 'bone_parry':
      baseX = isLeft ? 96 : 532;
      baseY = 274;
      palmOffsetX = isLeft ? 18 : -24;
      palmOffsetY = -10;
      break;
  }

  const hx = Math.round(baseX + palmOffsetX + cameraShiftX * 0.45);
  const hy = Math.round(baseY + palmOffsetY);

  ctx.save();

  // Aura mágica de la mano (cian, amarilla o grieta del Vacío)
  if (hand.flame !== 'none') {
    const flameColor =
      hand.flame === 'yellow' ? '#ffd54a' : hand.flame === 'void' ? '#d8f6ff' : '#3ee6ff';
    ctx.fillStyle =
      hand.flame === 'yellow'
        ? 'rgba(255, 213, 74, 0.22)'
        : hand.flame === 'void'
          ? 'rgba(180, 240, 255, 0.28)'
          : 'rgba(62, 230, 255, 0.22)';
    const pulse = 22 + Math.round(Math.sin(timeSec * 16) * 4);
    ctx.fillRect(hx - pulse, hy - 42 - pulse * 0.4, pulse * 2, pulse * 1.7);

    // Chispas pixeladas ascendentes
    ctx.fillStyle = flameColor;
    for (let i = 0; i < 5; i++) {
      const sx = hx + ((i - 2) * 11) + Math.round(Math.sin(timeSec * 12 + i) * 4);
      const sy = hy - 38 - ((Math.floor(timeSec * 28) + i * 7) % 24);
      ctx.fillRect(sx, sy, 3, 3);
    }
  }

  // Manga de la chaqueta azul de Sans + ribete gris/blanco
  ctx.fillStyle = '#07080d';
  ctx.fillRect(hx - 28, hy - 6, 56, 74);
  ctx.fillStyle = bw ? '#363636' : '#24589c';
  ctx.fillRect(hx - 26, hy - 4, 52, 70);
  ctx.fillStyle = bw ? '#606060' : '#3574c4';
  ctx.fillRect(hx - 22, hy - 2, 16, 66);
  // Puño acolchado de la manga
  ctx.fillStyle = '#d9d6ce';
  ctx.fillRect(hx - 27, hy - 10, 54, 9);

  if (hand.pose !== 'pocket') {
    // Carpo y metacarpos esqueléticos detallados en pixel art
    const dirSign = isLeft ? 1 : -1;
    ctx.fillStyle = '#090a0f';
    ctx.fillRect(hx - 17, hy - 34, 34, 26);
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(hx - 15, hy - 32, 30, 22);
    ctx.fillStyle = '#c4beb2';
    ctx.fillRect(hx - 13, hy - 16, 26, 5);
    // Huecos anatómicos entre metacarpos
    ctx.fillStyle = '#090a0f';
    ctx.fillRect(hx - 8, hy - 28, 2, 11);
    ctx.fillRect(hx - 1, hy - 29, 2, 12);
    ctx.fillRect(hx + 6, hy - 28, 2, 11);

    // 4 falanges articuladas + pulgar oponible
    const fingerSpread = hand.pose === 'box_morph' || hand.pose === 'slam_up' ? 9 : 7;
    for (let f = 0; f < 4; f++) {
      const fx = hx - 13 + f * fingerSpread;
      const fingerLen = f === 1 || f === 2 ? 18 : 14;
      const curl = hand.pose === 'bone_parry' ? 6 : 0;
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(fx - 1, hy - 32 - fingerLen + curl, 7, fingerLen + 2);
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(fx, hy - 31 - fingerLen + curl, 5, fingerLen);
      // Junta de falange
      ctx.fillStyle = '#181a24';
      ctx.fillRect(fx, hy - 31 - Math.floor(fingerLen * 0.5) + curl, 5, 2);
    }

    // Pulgar esquelético hacia adentro
    const tx = hx + dirSign * 16;
    ctx.fillStyle = '#090a0f';
    ctx.fillRect(tx - 4, hy - 28, 9, 14);
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(tx - 3, hy - 27, 7, 12);

    // En Último Aliento (bone_parry): Sans sostiene un hueso largo agrietado cruzado frente a sí para bloquear tajos
    if (hand.pose === 'bone_parry') {
      ctx.save();
      ctx.translate(hx - 6, hy - 28);
      ctx.rotate(-0.42);
      drawRoundedPixelBone(ctx, -68, -6, 136, 12, 'white', style, true);
      // Grieta carmesí/vacío en el hueso bloqueador
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-4, -6, 3, 7);
      ctx.fillRect(-1, -2, 3, 8);
      ctx.fillStyle = '#3ee6ff';
      ctx.fillRect(-3, -5, 1, 5);
      ctx.restore();
    }
  }

  ctx.restore();
}

export function drawRoundedPixelBone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: BoneKind,
  style: VisualStyleMode,
  horizontal = false,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.max(4, Math.round(w));
  const rh = Math.max(4, Math.round(h));

  let color = '#f5f0e6';
  let shade = '#c8c2b6';
  if (kind === 'blue') {
    color = '#38d9ff';
    shade = '#1a9ec4';
  } else if (kind === 'orange') {
    color = '#ff9224';
    shade = '#c9640c';
  } else if (style === 'classic-monochrome') {
    color = '#ffffff';
    shade = '#cccccc';
  }

  ctx.fillStyle = color;
  if (horizontal || rw > rh * 1.8) {
    ctx.fillRect(rx + 2, ry + 2, Math.max(2, rw - 4), Math.max(2, rh - 4));
    ctx.fillRect(rx, ry, 4, 4);
    ctx.fillRect(rx, ry + rh - 4, 4, 4);
    ctx.fillRect(rx + rw - 4, ry, 4, 4);
    ctx.fillRect(rx + rw - 4, ry + rh - 4, 4, 4);
  } else {
    ctx.fillRect(rx + 1, ry + 2, Math.max(2, rw - 2), Math.max(2, rh - 4));
    ctx.fillRect(rx - 1, ry, 3, 3);
    ctx.fillRect(rx + rw - 2, ry, 3, 3);
    ctx.fillRect(rx - 1, ry + rh - 3, 3, 3);
    ctx.fillRect(rx + rw - 2, ry + rh - 3, 3, 3);
    ctx.fillStyle = shade;
    ctx.fillRect(rx + rw - 2, ry + 3, 1, Math.max(1, rh - 6));
  }
}

export function drawGasterBlasterPixel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number,
  scale: number,
  firing: boolean,
  chargeRatio: number,
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angleRad);

  const s = Math.max(0.75, scale);
  const jawSpread = firing ? Math.round(6 * s) : Math.round(chargeRatio * 2 * s);

  // Cráneo dracónico del Gaster Blaster apuntando hacia +X
  ctx.fillStyle = '#08090e';
  ctx.fillRect(Math.round(-16 * s), Math.round(-13 * s - jawSpread), Math.round(30 * s), Math.round(26 * s + jawSpread * 2));

  ctx.fillStyle = '#f5f0e6';
  // Mandíbula superior y cuernos traseros
  ctx.fillRect(Math.round(-14 * s), Math.round(-11 * s - jawSpread * 0.5), Math.round(26 * s), Math.round(10 * s));
  ctx.fillRect(Math.round(-18 * s), Math.round(-13 * s), Math.round(6 * s), Math.round(6 * s));
  // Mandíbula inferior separada al disparar
  ctx.fillRect(Math.round(-14 * s), Math.round(1 * s + jawSpread * 0.5), Math.round(24 * s), Math.round(9 * s));
  ctx.fillRect(Math.round(-18 * s), Math.round(7 * s), Math.round(6 * s), Math.round(6 * s));

  // Ojos encendidos (cian/amarillo al cargar y disparar)
  ctx.fillStyle = '#090a0f';
  ctx.fillRect(Math.round(-2 * s), Math.round(-8 * s - jawSpread * 0.4), Math.round(6 * s), Math.round(5 * s));
  ctx.fillRect(Math.round(-2 * s), Math.round(3 * s + jawSpread * 0.4), Math.round(6 * s), Math.round(5 * s));

  ctx.fillStyle = firing ? '#3ee6ff' : chargeRatio > 0.6 ? '#ffd54a' : '#3ee6ff';
  ctx.fillRect(Math.round(0), Math.round(-7 * s - jawSpread * 0.4), Math.round(3 * s), Math.round(3 * s));
  ctx.fillRect(Math.round(0), Math.round(4 * s + jawSpread * 0.4), Math.round(3 * s), Math.round(3 * s));

  ctx.restore();
}

export function drawSoulPixelHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  mode: 'red' | 'blue',
  gravityDir: Direction4,
  flashing: boolean,
): void {
  const color = flashing ? '#ffffff' : mode === 'blue' ? '#256eff' : '#ff2238';
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (mode === 'blue') {
    const rot =
      gravityDir === 'down'
        ? 0
        : gravityDir === 'up'
          ? Math.PI
          : gravityDir === 'left'
            ? Math.PI * 0.5
            : -Math.PI * 0.5;
    ctx.rotate(rot);
  }
  drawPixelMatrix(
    ctx,
    `soul-${color}`,
    SOUL_HEART_MATRIX,
    { R: color },
    -4,
    -4,
    1.25,
  );
  ctx.restore();
}

export function drawOverworldSansSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: Direction4,
  walkPhase: number,
  inShadow: boolean,
  style: VisualStyleMode,
): void {
  const bw = style === 'classic-monochrome';
  const stepBob = Math.abs(Math.sin(walkPhase)) * 2;
  const pal: Record<string, string> = inShadow
    ? {
        K: '#030305',
        W: '#3a342a',
        F: '#2b2824',
        J: '#162133',
        S: '#111217',
        P: '#2e242a',
      }
    : {
        K: '#08090e',
        W: '#f5f0e6',
        F: '#cfcac0',
        J: bw ? '#4a4a4a' : '#2b66b3',
        S: '#171922',
        P: bw ? '#9e9e9e' : '#e882ad',
      };

  // Sombra de pies
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(Math.round(x - 13), Math.round(y - 3), 26, 6);

  drawPixelMatrix(
    ctx,
    `ow-sans-${inShadow ? 'sh' : style}`,
    SANS_OVERWORLD_MATRIX,
    pal,
    x - 20,
    y - 38 - stepBob,
    2,
    facing === 'left',
  );
}
