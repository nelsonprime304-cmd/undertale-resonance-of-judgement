export const STAGE_W = 640;
export const STAGE_H = 360;
export const FIXED_DT = 1 / 60;

/**
 * Contrato dual del motor de combate:
 * - 'monster-pov': Jugamos en 1ra persona como el monstruo juez (Sans en Fase 1, Last Breath en Fase 2).
 * - 'classic-soul': Jugamos controlando directamente el Alma humana estilo Undertale original (Disbelief, Storyshift, Underfell en Fases 3-4).
 */
export type BattlePerspectiveMode = 'monster-pov' | 'classic-soul';

export type VisualStyleMode = 'golden-corridor' | 'classic-monochrome';

export type AppScene = 'title' | 'overworld' | 'battle';

export type BattleRunMode = 'judgement' | 'endless' | 'sandbox' | 'studio-test';

export type Direction4 = 'up' | 'down' | 'left' | 'right';

export type BoneKind = 'white' | 'blue' | 'orange';

export type LiveHandTool = 'gravity_brush' | 'bone_white' | 'bone_blue' | 'bone_orange' | 'platform' | 'blaster';

export type AUId =
  | 'lt-000'
  | 'last-breath'
  | 'disbelief'
  | 'storyshift'
  | 'underswap'
  | 'dusttale'
  | 'underfell'
  | 'horrortale'
  | 'xtale-underverse';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface SandboxSettings {
  friskLv: number;
  friskMaxHp: number;
  startingAiTier: number; // 0 (Frisk Reset 0) .. 5 (Chara Desatada)
  infiniteStamina: boolean;
  startingFatigueMode: 'fresh' | 'tired' | 'last-breath';
  turnDurationSec: number;
  unlockAllDoors: boolean;
}

export interface PatternEventDef {
  id: string;
  timeSec: number; // 0.0 .. 8.0
  kind:
    | 'bone_wall'
    | 'bone_gap_wave'
    | 'platform'
    | 'blaster'
    | 'blaster_wheel'
    | 'gravity_slam'
    | 'box_morph'
    | 'black_cut';
  /** Coordenada normalizada X respecto a la Caja (0..1) o escenario */
  nx: number;
  /** Coordenada normalizada Y respecto a la Caja (0..1) */
  ny: number;
  boneKind?: BoneKind;
  direction?: Direction4;
  angleDeg?: number;
  size?: number; // alto/ancho relativo o conteo de rueda
  speed?: number;
  gapCenter?: number; // 0.15 .. 0.85
  boxWidthScale?: number; // 0.55 .. 1.65
  boxHeightScale?: number; // 0.55 .. 1.35
}

export interface PatternCardDef {
  id: string;
  name: string;
  description: string;
  durationSec: number;
  staminaCost: number;
  builtIn?: boolean;
  events: PatternEventDef[];
}

export interface PersistentSaveData {
  version: number;
  totalKillsOnFrisk: number;
  highestResetReached: number;
  temporalTension: number; // 0 .. 100
  survivedLastBreath: boolean;
  endlessUnlocked: boolean;
  unlockedDoors: AUId[];
  visualStyle: VisualStyleMode;
  audioMuted: boolean;
  equippedBeltIds: string[]; // 4 slots
  customCards: PatternCardDef[];
  sandbox: SandboxSettings;
}
