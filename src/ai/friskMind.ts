import type { Direction4, Rect, Vec2 } from '../core/types';
import type {
  BoneHazard,
  FriskMenuSlot,
  GasterBlaster,
  MenuBoneTrap,
  MovingPlatform,
  SoulState,
} from '../battle/types';

export interface FriskInventoryItem {
  id: string;
  name: string;
  healAmount: number;
  count: number;
}

const BUCKET_STEP_SEC = 0.25;
const GRID_COLS = 7;
const GRID_ROWS = 5;

interface PatternTimelineMemory {
  cardId: string;
  exposures: number;
  /** Por cada bucket temporal (0, 1, 2...), mapa de peligro acumulado 7x5 */
  bucketDanger: Map<number, Float32Array>;
  improvisedSurprises: number;
}

export interface FriskMenuChoice {
  slot: FriskMenuSlot;
  usedItemName?: string;
  healAmount?: number;
}

/**
 * Cerebro adaptativo `FriskMind`:
 * 1. Memoriza la línea temporal real (buckets de 0.25s sobre rejilla 7x5) de TUS Cartas de Patrón creadas o presets.
 * 2. Al siguiente Reset contra una Carta conocida, pre-posiciona el Alma 0.45s ANTES de que aparezcan los huesos/rayos.
 * 3. Perfila tus hábitos en vivo (abuso de Gravedad, Blasters, Huesos en Menú) y jamás cae dos veces en Falso PERDONAR.
 * 4. Gestiona el inventario canónico de Ruta Genocida calculando `HP - KR`.
 */
export class FriskMind {
  public resetsExperienced = 0;
  public fakeMercyBurned = false;
  public patternMemories = new Map<string, PatternTimelineMemory>();

  public gravityHitsTaken = 0;
  public blasterObservations = 0;
  public menuTrapHits = 0;

  private inventory: FriskInventoryItem[] = [];
  private reactionBufferVec: Vec2 = { x: 0, y: 0 };
  private reactionTimer = 0;

  constructor(startingTier = 0) {
    this.resetsExperienced = Math.max(0, startingTier);
    if (startingTier >= 2) {
      this.fakeMercyBurned = true;
    }
    this.resetInventoryForTimeline();
  }

  public resetInventoryForTimeline(): void {
    this.inventory = [
      { id: 'pie', name: 'Tarta Caramelo-Canela', healAmount: 99, count: 1 },
      { id: 'noodles', name: 'Fideos Instantáneos', healAmount: 90, count: 1 },
      { id: 'steak', name: 'Filete con Cara', healAmount: 60, count: 1 },
      { id: 'hero', name: 'Héroe Legendario', healAmount: 40, count: 3 },
      { id: 'snowman', name: 'Trozo Muñeco de Nieve', healAmount: 45, count: 2 },
    ];
  }

  public onFriskKilledAndReset(): void {
    this.resetsExperienced++;
    this.resetInventoryForTimeline();
  }

  public getMentalTier(): number {
    return Math.min(5, Math.floor(this.resetsExperienced * 0.85));
  }

  public getRemainingItemCount(): number {
    return this.inventory.reduce((acc, it) => acc + it.count, 0);
  }

  public hasMemorizedCard(cardId: string | null): boolean {
    if (!cardId) return false;
    const mem = this.patternMemories.get(cardId);
    return Boolean(mem && mem.exposures >= 1);
  }

  public getCardMasteryLevel(cardId: string | null): number {
    if (!cardId) return 0;
    const mem = this.patternMemories.get(cardId);
    if (!mem) return 0;
    return Math.min(1, mem.exposures * 0.48);
  }

  public getTopPlayerHabit(): 'gravity' | 'blaster' | 'menu' | 'balanced' {
    const max = Math.max(this.gravityHitsTaken, this.blasterObservations * 0.5, this.menuTrapHits * 1.5);
    if (max < 3) return 'balanced';
    if (this.menuTrapHits * 1.5 >= max) return 'menu';
    if (this.gravityHitsTaken >= max) return 'gravity';
    return 'blaster';
  }

  public recordGravitySlam(): void {
    this.gravityHitsTaken++;
  }

  public recordBlasterSpawn(): void {
    this.blasterObservations++;
  }

  public recordMenuTrapHit(): void {
    this.menuTrapHits++;
  }

  public recordDunkedOn(): void {
    this.fakeMercyBurned = true;
    this.resetsExperienced++;
    this.resetInventoryForTimeline();
  }

  /**
   * Registra en tiempo real dónde estuvieron los peligros durante una Carta de Patrón
   * para que en el próximo turno/Reset Frisk recuerde los huecos exactos antes de que aparezcan.
   */
  public observeCardFrame(
    cardId: string,
    cardElapsedSec: number,
    box: Rect,
    bones: readonly BoneHazard[],
    blasters: readonly GasterBlaster[],
  ): void {
    let mem = this.patternMemories.get(cardId);
    if (!mem) {
      mem = {
        cardId,
        exposures: 0,
        bucketDanger: new Map(),
        improvisedSurprises: 0,
      };
      this.patternMemories.set(cardId, mem);
    }

    const bucket = Math.floor(cardElapsedSec / BUCKET_STEP_SEC);
    let grid = mem.bucketDanger.get(bucket);
    if (!grid) {
      grid = new Float32Array(GRID_COLS * GRID_ROWS);
      mem.bucketDanger.set(bucket, grid);
    }

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const px = box.x + ((c + 0.5) / GRID_COLS) * box.w;
        const py = box.y + ((r + 0.5) / GRID_ROWS) * box.h;
        const danger = this.evaluatePointDanger(px, py, bones, blasters, true);
        if (danger > 0) {
          const idx = r * GRID_COLS + c;
          grid[idx] = Math.min(25, grid[idx] + danger * 0.25);
        }
      }
    }
  }

  public finalizeCardExposure(cardId: string | null): void {
    if (!cardId) return;
    let mem = this.patternMemories.get(cardId);
    if (!mem) {
      mem = {
        cardId,
        exposures: 1,
        bucketDanger: new Map(),
        improvisedSurprises: 0,
      };
      this.patternMemories.set(cardId, mem);
    } else {
      mem.exposures++;
    }
  }

  /**
   * Calcula la intención de movimiento 2D/4D del Alma humana en este frame (`-1..1` X/Y y salto).
   */
  public computeSoulIntent(params: {
    dt: number;
    box: Rect;
    soul: SoulState;
    bones: readonly BoneHazard[];
    platforms: readonly MovingPlatform[];
    blasters: readonly GasterBlaster[];
    activeCardId: string | null;
    cardElapsedSec: number;
    improvisedThisTurn: boolean;
  }): { moveX: number; moveY: number; wantJump: boolean } {
    const {
      dt,
      box,
      soul,
      bones,
      platforms,
      blasters,
      activeCardId,
      cardElapsedSec,
      improvisedThisTurn,
    } = params;

    // Latencia humana que se reduce con cada Reset
    const reactionInterval = Math.max(0.03, 0.17 - this.resetsExperienced * 0.022);
    this.reactionTimer -= dt;

    // Si hay hueso AZUL tocando o inminentemente encima, quedarse completamente quieto evita el daño
    for (const b of bones) {
      if (b.kind !== 'blue' || b.warmupTimer > 0.12) continue;
      const futureX = b.x + b.vx * 0.12;
      const futureY = b.y + b.vy * 0.12;
      if (
        soul.x + soul.radius + 7 >= futureX &&
        soul.x - soul.radius - 7 <= futureX + b.w &&
        soul.y + soul.radius + 7 >= futureY &&
        soul.y - soul.radius - 7 <= futureY + b.h
      ) {
        // Si ya sabe la regla del hueso azul (mejora tras primeros golpes/Resets)
        if (this.resetsExperienced >= 1 || Math.abs(b.vx) > 60) {
          return { moveX: 0, moveY: 0, wantJump: false };
        }
      }
    }

    // Si hay hueso NARANJA encima, DEBE moverse a máxima velocidad
    let forceMoveOrange = false;
    for (const b of bones) {
      if (b.kind !== 'orange') continue;
      if (
        soul.x + 26 >= b.x &&
        soul.x - 26 <= b.x + b.w &&
        soul.y + 26 >= b.y &&
        soul.y - 26 <= b.y + b.h
      ) {
        forceMoveOrange = true;
        break;
      }
    }

    if (this.reactionTimer <= 0 || forceMoveOrange) {
      this.reactionTimer = reactionInterval;
      this.reactionBufferVec = this.pickSafestTargetPoint({
        box,
        soul,
        bones,
        platforms,
        blasters,
        activeCardId,
        cardElapsedSec,
        improvisedThisTurn,
      });
    }

    const target = this.reactionBufferVec;
    const dx = target.x - soul.x;
    const dy = target.y - soul.y;

    if (soul.mode === 'red') {
      const dist = Math.hypot(dx, dy);
      if (dist < 3 && !forceMoveOrange) {
        return { moveX: 0, moveY: 0, wantJump: false };
      }
      if (forceMoveOrange && dist < 4) {
        const dir = soul.x < box.x + box.w * 0.5 ? 1 : -1;
        return { moveX: dir, moveY: 0, wantJump: false };
      }
      return {
        moveX: Math.max(-1, Math.min(1, dx / 14)),
        moveY: Math.max(-1, Math.min(1, dy / 14)),
        wantJump: false,
      };
    }

    // Alma AZUL (Gravedad 4D): mover en eje tangencial + decidir salto contra la gravedad
    const g: Direction4 = soul.gravityDir;
    let moveX = 0;
    let moveY = 0;
    let wantJump = false;

    if (g === 'down' || g === 'up') {
      moveX = Math.abs(dx) > 3 ? Math.max(-1, Math.min(1, dx / 12)) : forceMoveOrange ? (soul.x < box.x + box.w * 0.5 ? 1 : -1) : 0;
      const jumpGain = g === 'down' ? soul.y - target.y : target.y - soul.y;
      wantJump = jumpGain > 14;
    } else {
      moveY = Math.abs(dy) > 3 ? Math.max(-1, Math.min(1, dy / 12)) : forceMoveOrange ? 1 : 0;
      const jumpGain = g === 'right' ? soul.x - target.x : target.x - soul.x;
      wantJump = jumpGain > 14;
    }

    return { moveX, moveY, wantJump };
  }

  private pickSafestTargetPoint(params: {
    box: Rect;
    soul: SoulState;
    bones: readonly BoneHazard[];
    platforms: readonly MovingPlatform[];
    blasters: readonly GasterBlaster[];
    activeCardId: string | null;
    cardElapsedSec: number;
    improvisedThisTurn: boolean;
  }): Vec2 {
    const { box, soul, bones, platforms, blasters, activeCardId, cardElapsedSec, improvisedThisTurn } = params;
    const mem = activeCardId ? this.patternMemories.get(activeCardId) : undefined;
    const mastery = mem && !improvisedThisTurn ? Math.min(1, mem.exposures * 0.55) : mem ? Math.min(0.45, mem.exposures * 0.25) : 0;
    const futureBucket = Math.floor((cardElapsedSec + 0.45) / BUCKET_STEP_SEC);
    const futureGrid = mem?.bucketDanger.get(futureBucket);
    const nextBucketGrid = mem?.bucketDanger.get(futureBucket + 1);

    let bestPoint: Vec2 = { x: soul.x, y: soul.y };
    let bestScore = Number.POSITIVE_INFINITY;

    const lookaheadSec = 0.16 + Math.min(0.22, this.resetsExperienced * 0.035);

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const px = box.x + 10 + (c / (GRID_COLS - 1)) * Math.max(8, box.w - 20);
        const py = box.y + 10 + (r / (GRID_ROWS - 1)) * Math.max(8, box.h - 20);

        let danger = this.evaluatePointDanger(px, py, bones, blasters, false, lookaheadSec);

        // Memoria real del patrón del jugador: anticipa dónde habrá peligro dentro de 0.45s-0.70s
        if (mastery > 0) {
          const idx = r * GRID_COLS + c;
          const memDanger1 = futureGrid ? futureGrid[idx] : 0;
          const memDanger2 = nextBucketGrid ? nextBucketGrid[idx] * 0.7 : 0;
          danger += (memDanger1 + memDanger2) * mastery * 3.5;
        }

        // Bonificación por plataformas seguras cuando hay suelo cubierto de huesos en Alma Azul
        if (soul.mode === 'blue' && soul.gravityDir === 'down') {
          for (const plat of platforms) {
            if (Math.abs(px - (plat.x + plat.w * 0.5)) < plat.w * 0.55 && Math.abs(py - (plat.y - 8)) < 14) {
              danger -= 4.5;
            }
          }
        }

        // Ligera preferencia por el centro y cercanía alcanzable
        const centerBias =
          (Math.abs(px - (box.x + box.w * 0.5)) / box.w + Math.abs(py - (box.y + box.h * 0.5)) / box.h) * 1.4;
        const travelCost = Math.hypot(px - soul.x, py - soul.y) * 0.018;

        const score = danger + centerBias + travelCost;
        if (score < bestScore) {
          bestScore = score;
          bestPoint = { x: px, y: py };
        }
      }
    }

    return bestPoint;
  }

  private evaluatePointDanger(
    px: number,
    py: number,
    bones: readonly BoneHazard[],
    blasters: readonly GasterBlaster[],
    onlyActiveNow: boolean,
    lookaheadSec = 0.2,
  ): number {
    let danger = 0;
    const pad = 9;

    for (const b of bones) {
      if (b.kind === 'blue') continue;
      // Comprobar posición actual y proyectada
      const steps = onlyActiveNow ? 1 : 3;
      for (let s = 0; s < steps; s++) {
        const t = onlyActiveNow ? 0 : (s / 2) * lookaheadSec;
        const bx = b.x + b.vx * t;
        const by = b.y + b.vy * t;
        if (px >= bx - pad && px <= bx + b.w + pad && py >= by - pad && py <= by + b.h + pad) {
          danger += s === 0 ? 18 : 11;
        }
      }
    }

    for (const gb of blasters) {
      if (onlyActiveNow && gb.state !== 'fire') continue;
      const cos = Math.cos(gb.angleRad);
      const sin = Math.sin(gb.angleRad);
      const relX = px - gb.x;
      const relY = py - gb.y;
      const along = relX * cos + relY * sin;
      if (along > -12) {
        const perp = Math.abs(-relX * sin + relY * cos);
        const halfBeam = gb.beamWidth * 0.5 + 9;
        if (perp <= halfBeam) {
          danger += gb.state === 'fire' ? 28 : 16 * (1 + Math.min(0.6, this.blasterObservations * 0.05));
        }
      }
    }

    return danger;
  }

  /**
   * Decide acción en el menú de Frisk (`FIGHT / ACT / ITEM / MERCY`) teniendo en cuenta
   * veneno KR, trampas de huesos en el menú y si Sans ofreció Falso PERDONAR.
   */
  public chooseMenuAction(params: {
    hp: number;
    maxHp: number;
    kr: number;
    fakeMercyOffered: boolean;
    menuTraps: readonly MenuBoneTrap[];
  }): FriskMenuChoice {
    const { hp, maxHp, kr, fakeMercyOffered, menuTraps } = params;
    const trappedSlots = new Set(menuTraps.map((t) => t.slot));
    const effectiveHp = Math.max(1, hp - Math.round(kr * 0.75));

    // 1. ¿Cae en la trampa de Falso PERDONAR? Solo posible antes de quemarse y con Resets bajos
    if (fakeMercyOffered && !this.fakeMercyBurned && this.resetsExperienced <= 1) {
      return { slot: 3 };
    }

    // 2. ¿Necesita curarse de urgencia considerando el drenaje KR?
    const needHealThreshold = this.resetsExperienced >= 2 ? 34 : 26;
    if (effectiveHp <= needHealThreshold && this.getRemainingItemCount() > 0) {
      // Si el slot ITEM (2) tiene trampa de hueso y Frisk aún tiene >18 HP y es muy veterano, a veces arriesga FIGHT
      const itemTrapped = trappedSlots.has(2);
      if (!itemTrapped || effectiveHp <= 18 || this.menuTrapHits < 2) {
        const missing = maxHp - effectiveHp;
        // Elegir el ítem que mejor cubra la falta sin malgastar Tarta en heridas medianas
        const available = this.inventory.filter((i) => i.count > 0);
        available.sort((a, b) => a.healAmount - b.healAmount);
        let chosen = available.find((i) => i.healAmount >= missing - 8) ?? available[available.length - 1];
        if (chosen) {
          chosen.count--;
          return {
            slot: 2,
            usedItemName: chosen.name,
            healAmount: chosen.healAmount,
          };
        }
      }
    }

    // 3. Por defecto: atacar a Sans (`FIGHT` = slot 0)
    return { slot: 0 };
  }

  /**
   * Diseña el ataque de cuchillo en primera persona hacia la pantalla de Sans:
   * A mayor nivel mental (`Frisk -> Chara`), acelera la embestida y añade fintas engañosas.
   */
  public planFirstPersonKnifeLunge(): {
    initialDir: 'left' | 'right' | 'center';
    finalDir: 'left' | 'right' | 'center';
    hasFeint: boolean;
    windupDuration: number;
  } {
    const dirs: Array<'left' | 'right' | 'center'> = ['left', 'right', 'center'];
    const initialDir = dirs[(this.resetsExperienced * 3 + this.gravityHitsTaken) % dirs.length];
    const tier = this.getMentalTier();
    const hasFeint = tier >= 2 && (this.resetsExperienced + this.blasterObservations) % 2 === 1;
    let finalDir = initialDir;
    if (hasFeint) {
      finalDir = initialDir === 'left' ? 'right' : initialDir === 'right' ? 'center' : 'left';
    }
    const windupDuration = Math.max(0.46, 0.78 - tier * 0.055);
    return { initialDir, finalDir, hasFeint, windupDuration };
  }
}
