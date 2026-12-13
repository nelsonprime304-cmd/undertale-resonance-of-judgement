import type {
  BattlePerspectiveMode,
  BattleRunMode,
  BoneKind,
  Direction4,
  LiveHandTool,
  PatternCardDef,
  Rect,
  SandboxSettings,
  Vec2,
} from '../core/types';
import type { DialogueEntry } from '../lore/dialogues.es';

export type BattlePhase =
  | 'intro'
  | 'player_attack'
  | 'frisk_menu'
  | 'frisk_lunge'
  | 'dunked_on'
  | 'special_sleep'
  | 'last_breath_cutscene'
  | 'frisk_resetting'
  | 'victory_breach'
  | 'sans_defeated';

export type HandPose =
  | 'pocket'
  | 'idle_float'
  | 'slam_up'
  | 'slam_down'
  | 'slam_left'
  | 'slam_right'
  | 'summon_blaster'
  | 'box_morph'
  | 'shortcut_snap'
  | 'tired_droop'
  | 'bone_parry';

export interface SansHandState {
  pose: HandPose;
  flame: 'none' | 'cyan' | 'yellow' | 'void';
  poseTimer: number;
}

export interface SoulState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  mode: 'red' | 'blue';
  gravityDir: Direction4;
  grounded: boolean;
  hitFlashTimer: number;
}

export interface BoneHazard {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  kind: BoneKind;
  ttl: number;
  warmupTimer: number;
}

export interface MovingPlatform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  ttl: number;
}

export interface GasterBlaster {
  id: string;
  x: number;
  y: number;
  angleRad: number;
  scale: number;
  state: 'charge' | 'fire' | 'fade';
  timer: number;
  chargeDuration: number;
  fireDuration: number;
  beamWidth: number;
}

export type FriskMenuSlot = 0 | 1 | 2 | 3; // FIGHT, ACT, ITEM, MERCY

export interface MenuBoneTrap {
  slot: FriskMenuSlot;
  ttl: number;
}

export interface FloatingPopup {
  id: string;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  ttl: number;
}

export interface FriskFirstPersonVisual {
  /** 0.0 (al fondo entre columnas) .. 1.0 (pegado a la cámara lanzando el tajo) */
  corridorDepth: number;
  lateralOffset: number;
  mentalTier: number; // 0 (Frisk) .. 5 (Chara)
  stanceTell: 'neutral' | 'pre_jump' | 'tracking_blaster' | 'pocket_heal' | 'chara_grin';
  slashState: 'none' | 'telegraph_left' | 'telegraph_right' | 'telegraph_center' | 'feint_swap' | 'strike' | 'double_strike';
  requiredDodge: 'left' | 'right' | 'back';
  hurtShakeTimer: number;
}

export interface LungeAttackState {
  timer: number;
  strikeWindowStart: number;
  strikeWindowEnd: number;
  hasFeint: boolean;
  feintTriggered: boolean;
  initialDir: 'left' | 'right' | 'center';
  finalDir: 'left' | 'right' | 'center';
  playerDodgeDir: 'none' | 'left' | 'right' | 'back' | 'blink';
  playerDodgeTime: number;
  resolved: boolean;
  isDoubleSlashSequence: boolean;
}

export interface ActiveCardPlayback {
  card: PatternCardDef;
  elapsed: number;
  firedEventIds: Set<string>;
  improvisedThisTurn: boolean;
}

export interface BattleState {
  perspectiveMode: BattlePerspectiveMode;
  runMode: BattleRunMode;
  sandbox: SandboxSettings;
  phase: BattlePhase;
  phaseTimer: number;

  resetCount: number;
  turnCount: number;
  turnTimeLeft: number;
  turnDuration: number;
  temporalTension: number; // 0..100

  box: Rect;
  targetBox: Rect;
  defaultBox: Rect;
  soul: SoulState;

  friskHp: number;
  friskMaxHp: number;
  friskLv: number;
  friskKr: number;
  krTickAccum: number;
  friskVisual: FriskFirstPersonVisual;

  sansHpDisplay: string; // '1 / 1' o '0.0001 / 1'
  sansStamina: number;
  sansMaxStamina: number;
  sansSleepFatigue: number; // 0 .. 100 (al llegar a 100 habilita/fuerza el Ataque Especial -> Último Aliento)
  isLastBreathActive: boolean;
  lastBreathTurnsRemaining: number;

  leftHand: SansHandState;
  rightHand: SansHandState;
  cameraDodgeShiftX: number;
  cameraDodgeZoom: number;
  screenShakeTimer: number;
  screenShakePower: number;
  blackoutCutTimer: number;
  slashTrailFlashTimer: number;
  slashTrailAngle: number;

  activeTool: LiveHandTool;
  toolCooldowns: Record<string, number>;
  blasterAimPreview: { spawn: Vec2; target: Vec2 } | null;

  activeCardPlayback: ActiveCardPlayback | null;
  lastPlayedCardId: string | null;

  bones: BoneHazard[];
  platforms: MovingPlatform[];
  blasters: GasterBlaster[];
  menuTraps: MenuBoneTrap[];
  popups: FloatingPopup[];

  friskMenuCursor: FriskMenuSlot;
  friskMenuDecisionTimer: number;
  fakeMercyOffered: boolean;

  lunge: LungeAttackState | null;
  dialogue: (DialogueEntry & { visibleChars: number; elapsed: number }) | null;
  sansEyeNote: string;
}
