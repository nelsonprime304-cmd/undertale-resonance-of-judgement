import {
  STAGE_H,
  STAGE_W,
  type BattlePerspectiveMode,
  type BattleRunMode,
  type BoneKind,
  type Direction4,
  type LiveHandTool,
  type PatternCardDef,
  type PatternEventDef,
  type Rect,
  type SandboxSettings,
  type Vec2,
} from '../core/types';
import { DEFAULT_SANDBOX_SETTINGS } from '../core/storage';
import {
  getIntroDialogueForReset,
  getKillQuip,
  getSansEyeObservation,
  type DialogueEntry,
} from '../lore/dialogues.es';
import { FriskMind } from '../ai/friskMind';
import type {
  BattleState,
  FriskMenuSlot,
  LungeAttackState,
} from './types';

let uidSeq = 1;
function nextUid(prefix: string): string {
  uidSeq += 1;
  return `${prefix}-${uidSeq}`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export interface BattleCallbacks {
  onSfx: (
    id:
      | 'slam'
      | 'bone'
      | 'blaster_charge'
      | 'blaster_fire'
      | 'kr_hit'
      | 'heal'
      | 'slash'
      | 'dodge'
      | 'shortcut'
      | 'shatter'
      | 'last_breath'
      | 'voice_sans'
      | 'voice_chara'
      | 'voice_gaster',
  ) => void;
  onFriskKilled?: (totalKillsInRun: number, newTension: number) => void;
  onLastBreathTriggered?: () => void;
  onLastBreathSurvived?: () => void;
}

export interface BattleInitOptions {
  perspectiveMode?: BattlePerspectiveMode;
  runMode?: BattleRunMode;
  sandbox?: Partial<SandboxSettings>;
  initialResetCount?: number;
  initialTension?: number;
  mind?: FriskMind;
  autoPlayCard?: PatternCardDef;
}

export class FirstPersonBattleEngine {
  public state: BattleState;
  public mind: FriskMind;
  private readonly callbacks: BattleCallbacks;
  private killsThisRun = 0;

  constructor(callbacks: BattleCallbacks, opts: BattleInitOptions = {}) {
    this.callbacks = callbacks;
    const runMode: BattleRunMode = opts.runMode ?? 'judgement';
    const sandbox: SandboxSettings = {
      ...DEFAULT_SANDBOX_SETTINGS,
      ...(opts.sandbox ?? {}),
    };
    const resetCount =
      runMode === 'sandbox' ? sandbox.startingAiTier : Math.max(0, opts.initialResetCount ?? 0);
    this.mind = opts.mind ?? new FriskMind(resetCount);

    const defaultBox: Rect = {
      x: Math.round(STAGE_W * 0.5 - 88),
      y: 158,
      w: 176,
      h: 122,
    };

    const friskMaxHp = runMode === 'sandbox' ? clamp(sandbox.friskMaxHp, 20, 999) : 92;
    const friskLv = runMode === 'sandbox' ? clamp(sandbox.friskLv, 1, 20) : 19;
    const turnDuration = runMode === 'sandbox' ? clamp(sandbox.turnDurationSec, 3.5, 14) : 6.6;

    const startLastBreath = runMode === 'sandbox' && sandbox.startingFatigueMode === 'last-breath';
    const startTired = runMode === 'sandbox' && sandbox.startingFatigueMode === 'tired';

    this.state = {
      perspectiveMode: opts.perspectiveMode ?? 'monster-pov',
      runMode,
      sandbox,
      phase: opts.autoPlayCard ? 'player_attack' : 'intro',
      phaseTimer: 0,

      resetCount,
      turnCount: 1,
      turnTimeLeft: opts.autoPlayCard ? opts.autoPlayCard.durationSec : turnDuration,
      turnDuration,
      temporalTension: clamp(opts.initialTension ?? resetCount * 16, 0, 100),

      box: { ...defaultBox },
      targetBox: { ...defaultBox },
      defaultBox: { ...defaultBox },
      soul: {
        x: defaultBox.x + defaultBox.w * 0.5,
        y: defaultBox.y + defaultBox.h * 0.5,
        vx: 0,
        vy: 0,
        radius: 5,
        mode: 'red',
        gravityDir: 'down',
        grounded: false,
        hitFlashTimer: 0,
      },

      friskHp: friskMaxHp,
      friskMaxHp,
      friskLv,
      friskKr: 0,
      krTickAccum: 0,
      friskVisual: {
        corridorDepth: Math.min(0.45, resetCount * 0.06),
        lateralOffset: 0,
        mentalTier: this.mind.getMentalTier(),
        stanceTell: 'neutral',
        slashState: 'none',
        requiredDodge: 'left',
        hurtShakeTimer: 0,
      },

      sansHpDisplay: startLastBreath ? '0.0001 / 1' : '1 / 1',
      sansStamina: 100,
      sansMaxStamina: 100,
      sansSleepFatigue: startLastBreath ? 100 : startTired ? 76 : 0,
      isLastBreathActive: startLastBreath,
      lastBreathTurnsRemaining: startLastBreath ? 3 : 0,

      leftHand: {
        pose: startLastBreath ? 'idle_float' : 'pocket',
        flame: startLastBreath ? 'void' : 'none',
        poseTimer: 0,
      },
      rightHand: {
        pose: startLastBreath ? 'bone_parry' : 'pocket',
        flame: startLastBreath ? 'cyan' : 'none',
        poseTimer: 0,
      },
      cameraDodgeShiftX: 0,
      cameraDodgeZoom: 1,
      screenShakeTimer: 0,
      screenShakePower: 0,
      blackoutCutTimer: 0,
      slashTrailFlashTimer: 0,
      slashTrailAngle: -0.45,

      activeTool: 'gravity_brush',
      toolCooldowns: {},
      blasterAimPreview: null,

      activeCardPlayback: null,
      lastPlayedCardId: null,

      bones: [],
      platforms: [],
      blasters: [],
      menuTraps: [],
      popups: [],

      friskMenuCursor: 0,
      friskMenuDecisionTimer: 0,
      fakeMercyOffered: false,

      lunge: null,
      dialogue: null,
      sansEyeNote: '',
    };

    if (opts.autoPlayCard) {
      this.playPatternCard(opts.autoPlayCard, true);
    } else {
      this.pushDialogue(getIntroDialogueForReset(resetCount));
    }
    this.refreshSansEye();
  }

  public setActiveTool(tool: LiveHandTool): void {
    this.state.activeTool = tool;
  }

  public setBlasterAimPreview(preview: { spawn: Vec2; target: Vec2 } | null): void {
    this.state.blasterAimPreview = preview;
  }

  public skipIntroIfActive(): void {
    if (this.state.phase === 'intro') {
      this.beginPlayerAttackTurn();
    }
  }

  public playPatternCard(card: PatternCardDef, freeCost = false): boolean {
    if (this.state.phase === 'intro') {
      this.beginPlayerAttackTurn();
    }
    if (this.state.phase !== 'player_attack') return false;
    const cost = freeCost ? 0 : this.effectiveCost(card.staminaCost * 0.55);
    if (!this.spendStamina(cost)) return false;

    this.state.activeCardPlayback = {
      card,
      elapsed: 0,
      firedEventIds: new Set(),
      improvisedThisTurn: false,
    };
    this.state.lastPlayedCardId = card.id;
    this.state.turnTimeLeft = Math.max(this.state.turnTimeLeft, card.durationSec);
    this.setLeftHand('idle_float', this.state.isLastBreathActive ? 'void' : 'cyan', 0.65);
    this.refreshSansEye();
    return true;
  }

  public castGravitySlam(dir: Direction4, fromCard = false): boolean {
    if (this.state.phase !== 'player_attack') return false;
    if (!fromCard) {
      if (this.isOnCooldown('gravity')) return false;
      if (!this.spendStamina(this.effectiveCost(8))) return false;
      this.state.toolCooldowns['gravity'] = 0.28;
      this.markImprovised();
    }

    this.state.soul.mode = 'blue';
    this.state.soul.gravityDir = dir;
    this.state.soul.grounded = false;
    const slamSpeed = this.state.isLastBreathActive ? 390 : 330;
    this.state.soul.vx = dir === 'left' ? -slamSpeed : dir === 'right' ? slamSpeed : 0;
    this.state.soul.vy = dir === 'up' ? -slamSpeed : dir === 'down' ? slamSpeed : 0;

    const poseMap = {
      up: 'slam_up',
      down: 'slam_down',
      left: 'slam_left',
      right: 'slam_right',
    } as const;
    this.setLeftHand(poseMap[dir], dir === 'up' || dir === 'right' ? 'yellow' : 'cyan', 0.45);
    this.shakeScreen(0.16, 4);
    this.mind.recordGravitySlam();
    this.callbacks.onSfx('slam');
    return true;
  }

  public castLiveBlaster(spawn: Vec2, target: Vec2, scale = 1.0, fromCard = false): boolean {
    if (this.state.phase !== 'player_attack') return false;
    if (!fromCard) {
      if (this.isOnCooldown('blaster')) return false;
      if (!this.spendStamina(this.effectiveCost(11))) return false;
      this.state.toolCooldowns['blaster'] = 0.34;
      this.markImprovised();
    }

    const sx = clamp(spawn.x, 36, STAGE_W - 36);
    const sy = clamp(spawn.y, 34, STAGE_H - 42);
    const angleRad = Math.atan2(target.y - sy, target.x - sx);

    this.state.blasters.push({
      id: nextUid('gb'),
      x: sx,
      y: sy,
      angleRad,
      scale,
      state: 'charge',
      timer: 0,
      chargeDuration: this.state.isLastBreathActive ? 0.42 : 0.52,
      fireDuration: 0.38,
      beamWidth: Math.round(16 * scale),
    });

    this.setRightHand('summon_blaster', this.state.isLastBreathActive ? 'void' : 'cyan', 0.44);
    this.mind.recordBlasterSpawn();
    this.callbacks.onSfx('blaster_charge');
    return true;
  }

  public castBlasterWheel(count = 6, fromCard = false): boolean {
    if (this.state.phase !== 'player_attack') return false;
    if (!fromCard) {
      if (this.isOnCooldown('wheel')) return false;
      if (!this.spendStamina(this.effectiveCost(22))) return false;
      this.state.toolCooldowns['wheel'] = 1.6;
      this.markImprovised();
    }

    const cx = this.state.box.x + this.state.box.w * 0.5;
    const cy = this.state.box.y + this.state.box.h * 0.5;
    const radius = Math.max(this.state.box.w, this.state.box.h) * 0.78 + 26;

    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2;
      const sx = cx + Math.cos(theta) * radius;
      const sy = cy + Math.sin(theta) * radius;
      const delayCharge = 0.42 + i * 0.14;
      this.state.blasters.push({
        id: nextUid('gbw'),
        x: sx,
        y: sy,
        angleRad: Math.atan2(cy - sy, cx - sx),
        scale: 0.95,
        state: 'charge',
        timer: 0,
        chargeDuration: delayCharge,
        fireDuration: 0.32,
        beamWidth: 14,
      });
    }
    this.setRightHand('summon_blaster', 'yellow', 0.6);
    this.callbacks.onSfx('blaster_charge');
    return true;
  }

  public castBoxTapAction(normX: number, normY: number): boolean {
    // Durante el menú de Frisk, tocar permite sabotear uno de los 4 botones del menú
    if (this.state.phase === 'frisk_menu') {
      const slot = clamp(Math.floor(normX * 4), 0, 3) as FriskMenuSlot;
      return this.castMenuSabotage(slot);
    }
    if (this.state.phase !== 'player_attack') return false;

    const tool = this.state.activeTool;
    const box = this.state.box;

    if (tool === 'platform') {
      if (!this.spendStamina(this.effectiveCost(5))) return false;
      this.markImprovised();
      this.state.platforms.push({
        id: nextUid('plat'),
        x: box.x + normX * (box.w - 44),
        y: box.y + clamp(normY, 0.25, 0.86) * box.h,
        w: 44,
        h: 6,
        vx: normX < 0.5 ? 58 : -58,
        ttl: 3.6,
      });
      this.callbacks.onSfx('bone');
      return true;
    }

    const kind: BoneKind =
      tool === 'bone_blue' ? 'blue' : tool === 'bone_orange' ? 'orange' : 'white';
    if (this.isOnCooldown('bone')) return false;
    if (!this.spendStamina(this.effectiveCost(4.5))) return false;
    this.state.toolCooldowns['bone'] = 0.16;
    this.markImprovised();

    const fromLeft = normX < 0.5;
    const tallBar = kind !== 'white';
    const h = tallBar ? box.h - 8 : clamp((1 - normY) * box.h, 22, box.h - 26);
    this.state.bones.push({
      id: nextUid('bn'),
      x: fromLeft ? box.x + 2 : box.x + box.w - 10,
      y: tallBar ? box.y + 4 : box.y + box.h - h,
      w: 8,
      h,
      vx: fromLeft ? 132 : -132,
      vy: 0,
      kind,
      ttl: 2.8,
      warmupTimer: 0.14,
    });
    this.setRightHand('idle_float', kind === 'orange' ? 'yellow' : 'cyan', 0.25);
    this.callbacks.onSfx('bone');
    return true;
  }

  public morphBoxEdge(edge: 'left' | 'right' | 'top' | 'bottom', targetPos: Vec2): void {
    if (this.state.phase !== 'player_attack') return;
    const tb = { ...this.state.targetBox };
    const right = tb.x + tb.w;
    const bottom = tb.y + tb.h;

    if (edge === 'left') {
      const newLeft = clamp(targetPos.x, 90, right - 92);
      tb.w = right - newLeft;
      tb.x = newLeft;
    } else if (edge === 'right') {
      const newRight = clamp(targetPos.x, tb.x + 92, STAGE_W - 90);
      tb.w = newRight - tb.x;
    } else if (edge === 'top') {
      const newTop = clamp(targetPos.y, 96, bottom - 76);
      tb.h = bottom - newTop;
      tb.y = newTop;
    } else if (edge === 'bottom') {
      const newBottom = clamp(targetPos.y, tb.y + 76, 304);
      tb.h = newBottom - tb.y;
    }

    this.state.targetBox = tb;
    this.markImprovised();
    this.setLeftHand('box_morph', 'cyan', 0.2);
    this.setRightHand('box_morph', 'cyan', 0.2);
  }

  public triggerBlackoutShortcutTrap(): boolean {
    if (this.state.phase !== 'player_attack') return false;
    if (this.isOnCooldown('shortcut')) return false;
    if (!this.spendStamina(this.effectiveCost(13))) return false;
    this.state.toolCooldowns['shortcut'] = 1.5;
    this.markImprovised();

    this.state.blackoutCutTimer = 0.22;
    const box = this.state.box;
    // Teletransporta huesos cruzados sorpresa alrededor del alma dejando salida justa
    const safeLeft = this.state.soul.x > box.x + box.w * 0.5;
    this.state.bones.push({
      id: nextUid('scb'),
      x: safeLeft ? box.x + box.w - 36 : box.x + 6,
      y: box.y + 6,
      w: 30,
      h: box.h - 12,
      vx: 0,
      vy: 0,
      kind: 'white',
      ttl: 1.05,
      warmupTimer: 0.28,
    });
    this.castGravitySlam(safeLeft ? 'left' : 'right', true);
    this.setLeftHand('shortcut_snap', 'yellow', 0.42);
    this.callbacks.onSfx('shortcut');
    return true;
  }

  public castMenuSabotage(slot?: FriskMenuSlot): boolean {
    if (this.state.phase !== 'frisk_menu' && this.state.phase !== 'player_attack') return false;
    if (!this.spendStamina(this.effectiveCost(9))) return false;
    const chosenSlot: FriskMenuSlot =
      slot ?? ((this.state.menuTraps.length % 2 === 0 ? 0 : 2) as FriskMenuSlot);
    const existing = this.state.menuTraps.find((t) => t.slot === chosenSlot);
    if (existing) {
      existing.ttl = 7.5;
    } else {
      this.state.menuTraps.push({ slot: chosenSlot, ttl: 7.5 });
    }
    this.setRightHand('idle_float', 'cyan', 0.35);
    this.callbacks.onSfx('bone');
    return true;
  }

  public offerFakeMercy(): boolean {
    if (this.state.phase !== 'player_attack' && this.state.phase !== 'frisk_menu') return false;
    if (this.state.fakeMercyOffered) return false;
    this.state.fakeMercyOffered = true;
    this.pushDialogue({
      speaker: 'sans',
      text: '* ...oye. sé que en el fondo queda algo bueno en ti. baja el cuchillo. te estoy perdonando.',
      durationSec: 3.4,
    });
    if (this.state.phase === 'player_attack') {
      this.endPlayerTurnIntoFriskMenu();
    }
    return true;
  }

  public activateSpecialSleepHold(): boolean {
    if (this.state.phase !== 'player_attack') return false;
    if (this.state.isLastBreathActive) return false;
    // Disponible cuando la fatiga de sueño acumulada >= 65% o en Sandbox/Reset >= 3
    if (
      this.state.runMode !== 'sandbox' &&
      this.state.sansSleepFatigue < 60 &&
      this.state.resetCount < 3
    ) {
      return false;
    }
    this.state.phase = 'special_sleep';
    this.state.phaseTimer = 0;
    this.state.bones = [];
    this.state.blasters = [];
    this.state.activeCardPlayback = null;
    this.setLeftHand('tired_droop', 'none', 4);
    this.setRightHand('tired_droop', 'none', 4);
    this.pushDialogue({
      speaker: 'sans',
      text: '* vale. hora de mi ataque especial. ¿listo? es literalmente... nada. no va a ser tu turno jamás.',
      durationSec: 4.0,
    });
    return true;
  }

  public performFirstPersonDodge(dir: 'left' | 'right' | 'back' | 'blink'): boolean {
    if (this.state.phase !== 'frisk_lunge' || !this.state.lunge) return false;
    const lunge = this.state.lunge;
    if (lunge.playerDodgeDir !== 'none' || lunge.resolved) return false;

    if (dir === 'blink') {
      if (!this.spendStamina(this.effectiveCost(10))) {
        dir = 'left';
      } else {
        this.state.blackoutCutTimer = 0.14;
        this.callbacks.onSfx('shortcut');
      }
    }

    lunge.playerDodgeDir = dir;
    lunge.playerDodgeTime = lunge.timer;

    this.state.cameraDodgeShiftX = dir === 'left' ? -36 : dir === 'right' ? 36 : 0;
    this.state.cameraDodgeZoom = dir === 'back' ? 0.91 : 1.03;
    this.callbacks.onSfx('dodge');
    return true;
  }

  /**
   * Para modo `classic-soul` (Fases 3–5 y pruebas duales): permite mover directamente el Alma.
   */
  public stepClassicSoulInput(moveX: number, moveY: number, wantJump: boolean, dt: number): void {
    this.applySoulKinematics(moveX, moveY, wantJump, dt);
  }

  public update(dt: number): void {
    this.state.phaseTimer += dt;

    // Cooldowns & timers visuales
    for (const k of Object.keys(this.state.toolCooldowns)) {
      this.state.toolCooldowns[k] = Math.max(0, this.state.toolCooldowns[k] - dt);
    }
    if (this.state.screenShakeTimer > 0) {
      this.state.screenShakeTimer = Math.max(0, this.state.screenShakeTimer - dt);
    }
    if (this.state.blackoutCutTimer > 0) {
      this.state.blackoutCutTimer = Math.max(0, this.state.blackoutCutTimer - dt);
    }
    if (this.state.slashTrailFlashTimer > 0) {
      this.state.slashTrailFlashTimer = Math.max(0, this.state.slashTrailFlashTimer - dt);
    }
    if (this.state.soul.hitFlashTimer > 0) {
      this.state.soul.hitFlashTimer = Math.max(0, this.state.soul.hitFlashTimer - dt);
    }
    if (this.state.friskVisual.hurtShakeTimer > 0) {
      this.state.friskVisual.hurtShakeTimer = Math.max(0, this.state.friskVisual.hurtShakeTimer - dt);
    }

    // Relajación suave de cámara y manos en 1ra persona
    this.state.cameraDodgeShiftX += (0 - this.state.cameraDodgeShiftX) * Math.min(1, dt * 8);
    this.state.cameraDodgeZoom += (1 - this.state.cameraDodgeZoom) * Math.min(1, dt * 7);
    this.tickHand(this.state.leftHand, dt, false);
    this.tickHand(this.state.rightHand, dt, true);

    // Popups flotantes
    for (let i = this.state.popups.length - 1; i >= 0; i--) {
      const p = this.state.popups[i];
      p.y += p.vy * dt;
      p.ttl -= dt;
      if (p.ttl <= 0) this.state.popups.splice(i, 1);
    }

    // Diálogo activo
    if (this.state.dialogue) {
      const d = this.state.dialogue;
      d.elapsed += dt;
      const nextChars = Math.min(d.text.length, Math.floor(d.elapsed * 48));
      if (nextChars > d.visibleChars && nextChars % 3 === 0) {
        this.callbacks.onSfx(
          d.speaker === 'gaster'
            ? 'voice_gaster'
            : d.speaker === 'chara'
              ? 'voice_chara'
              : 'voice_sans',
        );
      }
      d.visibleChars = nextChars;
      if (d.elapsed >= (d.durationSec ?? 3.6) && this.state.phase !== 'intro') {
        this.state.dialogue = null;
      }
    }

    // Interpolación elástica de la Caja deformable
    const lerpRate = Math.min(1, dt * 11);
    this.state.box.x += (this.state.targetBox.x - this.state.box.x) * lerpRate;
    this.state.box.y += (this.state.targetBox.y - this.state.box.y) * lerpRate;
    this.state.box.w += (this.state.targetBox.w - this.state.box.w) * lerpRate;
    this.state.box.h += (this.state.targetBox.h - this.state.box.h) * lerpRate;

    // Drenaje de KARMA (KR) estilo Undertale (drena hasta dejar a 1 HP, nunca mata por sí solo)
    this.tickKarmaDrain(dt);

    switch (this.state.phase) {
      case 'intro': {
        const introDur = this.state.dialogue?.durationSec ?? 3.8;
        if (this.state.phaseTimer >= introDur) {
          this.beginPlayerAttackTurn();
        }
        break;
      }
      case 'player_attack': {
        this.updatePlayerAttackPhase(dt);
        break;
      }
      case 'frisk_menu': {
        this.updateFriskMenuPhase(dt);
        break;
      }
      case 'frisk_lunge': {
        this.updateFriskLungePhase(dt);
        break;
      }
      case 'dunked_on': {
        this.updateDunkedOnPhase(dt);
        break;
      }
      case 'special_sleep': {
        this.updateSpecialSleepPhase(dt);
        break;
      }
      case 'last_breath_cutscene': {
        if (this.state.phaseTimer >= 3.4) {
          this.beginPlayerAttackTurn();
        }
        break;
      }
      case 'frisk_resetting': {
        if (this.state.phaseTimer >= 2.2) {
          if (this.state.runMode === 'studio-test') {
            this.resetRoundAfterFriskDeath(false);
          } else if (this.state.isLastBreathActive) {
            this.completeLastBreathSurvival();
          } else {
            this.resetRoundAfterFriskDeath(true);
          }
        }
        break;
      }
      case 'victory_breach':
      case 'sans_defeated':
        break;
    }
  }

  private beginPlayerAttackTurn(): void {
    this.state.phase = 'player_attack';
    this.state.phaseTimer = 0;
    this.state.turnTimeLeft = this.state.turnDuration;
    this.state.targetBox = { ...this.state.defaultBox };
    this.state.soul.x = this.state.defaultBox.x + this.state.defaultBox.w * 0.5;
    this.state.soul.y = this.state.defaultBox.y + this.state.defaultBox.h * 0.5;
    this.state.soul.vx = 0;
    this.state.soul.vy = 0;
    this.state.soul.mode = 'red';
    this.state.friskVisual.slashState = 'none';
    this.state.friskVisual.corridorDepth = Math.min(0.48, this.state.resetCount * 0.065);
    this.state.friskVisual.mentalTier = this.mind.getMentalTier();

    if (!this.state.sandbox.infiniteStamina) {
      const regen = this.state.isLastBreathActive ? 34 : Math.max(14, 26 - this.state.sansSleepFatigue * 0.14);
      this.state.sansStamina = clamp(this.state.sansStamina + regen, 0, this.state.sansMaxStamina);
    } else {
      this.state.sansStamina = this.state.sansMaxStamina;
    }

    this.refreshSansEye();
  }

  private updatePlayerAttackPhase(dt: number): void {
    this.state.turnTimeLeft -= dt;

    // Reproducción de Carta de Patrón activa
    if (this.state.activeCardPlayback) {
      const pb = this.state.activeCardPlayback;
      pb.elapsed += dt;
      for (const ev of pb.card.events) {
        if (pb.elapsed >= ev.timeSec && !pb.firedEventIds.has(ev.id)) {
          pb.firedEventIds.add(ev.id);
          this.spawnPatternEvent(ev);
        }
      }
      this.mind.observeCardFrame(
        pb.card.id,
        pb.elapsed,
        this.state.box,
        this.state.bones,
        this.state.blasters,
      );
    }

    // IA FriskMind mueve el alma en 'monster-pov'
    if (this.state.perspectiveMode === 'monster-pov') {
      const intent = this.mind.computeSoulIntent({
        dt,
        box: this.state.box,
        soul: this.state.soul,
        bones: this.state.bones,
        platforms: this.state.platforms,
        blasters: this.state.blasters,
        activeCardId: this.state.activeCardPlayback?.card.id ?? null,
        cardElapsedSec: this.state.activeCardPlayback?.elapsed ?? 0,
        improvisedThisTurn: this.state.activeCardPlayback?.improvisedThisTurn ?? false,
      });
      this.applySoulKinematics(intent.moveX, intent.moveY, intent.wantJump, dt);
    }

    // Actualizar plataformas, huesos, Gaster Blasters y colisiones con KARMA
    this.updateProjectilesAndCollisions(dt);

    if (this.state.friskHp <= 0) {
      this.handleFriskDeath();
      return;
    }

    if (this.state.turnTimeLeft <= 0) {
      if (this.state.activeCardPlayback) {
        this.mind.finalizeCardExposure(this.state.activeCardPlayback.card.id);
        this.state.activeCardPlayback = null;
      }

      if (this.state.isLastBreathActive) {
        this.state.lastBreathTurnsRemaining--;
        if (this.state.lastBreathTurnsRemaining <= 0) {
          this.completeLastBreathSurvival();
          return;
        }
      }

      if (this.state.runMode === 'studio-test') {
        this.beginPlayerAttackTurn();
        return;
      }

      this.endPlayerTurnIntoFriskMenu();
    }
  }

  private endPlayerTurnIntoFriskMenu(): void {
    this.state.phase = 'frisk_menu';
    this.state.phaseTimer = 0;
    this.state.bones = [];
    this.state.platforms = [];
    this.state.blasters = [];
    this.state.friskMenuDecisionTimer = Math.max(0.95, 1.45 - this.mind.getMentalTier() * 0.08);
    this.state.friskMenuCursor = 0;
    this.refreshSansEye();
  }

  private updateFriskMenuPhase(dt: number): void {
    for (let i = this.state.menuTraps.length - 1; i >= 0; i--) {
      this.state.menuTraps[i].ttl -= dt;
      if (this.state.menuTraps[i].ttl <= 0) {
        this.state.menuTraps.splice(i, 1);
      }
    }

    this.state.friskMenuDecisionTimer -= dt;
    if (this.state.friskMenuDecisionTimer <= 0.45) {
      const previewChoice = this.state.fakeMercyOffered && !this.mind.fakeMercyBurned && this.state.resetCount <= 1 ? 3 : this.state.friskHp - this.state.friskKr <= 30 ? 2 : 0;
      this.state.friskMenuCursor = previewChoice as FriskMenuSlot;
    }

    if (this.state.friskMenuDecisionTimer <= 0) {
      const choice = this.mind.chooseMenuAction({
        hp: this.state.friskHp,
        maxHp: this.state.friskMaxHp,
        kr: this.state.friskKr,
        fakeMercyOffered: this.state.fakeMercyOffered,
        menuTraps: this.state.menuTraps,
      });
      this.state.friskMenuCursor = choice.slot;

      // ¿Había hueso trampa de Sans sobre ese botón del menú? (En Undertale el daño de menú nunca baja de 1 HP)
      const hitMenuTrap = this.state.menuTraps.some((t) => t.slot === choice.slot);
      if (hitMenuTrap && this.state.friskHp > 1) {
        const trapDmg = Math.min(this.state.friskHp - 1, 6);
        this.state.friskHp -= trapDmg;
        this.state.friskKr = clamp(this.state.friskKr + 5, 0, 40);
        this.mind.recordMenuTrapHit();
        this.callbacks.onSfx('kr_hit');
        this.spawnPopup(160 + choice.slot * 95, 326, `-${trapDmg} MENÚ`, '#d842f5');
      }

      if (choice.slot === 3 && this.state.fakeMercyOffered) {
        // ¡GET DUNKED ON!
        this.state.fakeMercyOffered = false;
        this.triggerDunkedOnExecution();
        return;
      }

      this.state.fakeMercyOffered = false;

      if (choice.slot === 2 && choice.healAmount) {
        const before = this.state.friskHp;
        this.state.friskHp = clamp(this.state.friskHp + choice.healAmount, 1, this.state.friskMaxHp);
        const gained = this.state.friskHp - before;
        this.callbacks.onSfx('heal');
        this.spawnPopup(STAGE_W * 0.5, 130, `+${gained} (${choice.usedItemName})`, '#5cf277');
        this.state.turnCount++;
        this.beginPlayerAttackTurn();
        return;
      }

      // Frisk elige FIGHT -> Carga en primera persona hacia la cámara de Sans
      this.startFirstPersonKnifeLunge(false);
    }
  }

  private triggerDunkedOnExecution(): void {
    this.state.phase = 'dunked_on';
    this.state.phaseTimer = 0;
    this.state.targetBox = { x: STAGE_W * 0.5 - 52, y: 168, w: 104, h: 98 };
    this.state.box = { ...this.state.targetBox };
    this.state.soul.x = this.state.box.x + this.state.box.w * 0.5;
    this.state.soul.y = this.state.box.y + this.state.box.h * 0.5;
    // Jaula inescapable de huesos llenando toda la caja
    this.state.bones = [];
    for (let x = 0; x < this.state.box.w; x += 10) {
      this.state.bones.push({
        id: nextUid('dunk'),
        x: this.state.box.x + x,
        y: this.state.box.y + 2,
        w: 8,
        h: this.state.box.h - 4,
        vx: 0,
        vy: 0,
        kind: 'white',
        ttl: 2.5,
        warmupTimer: 0,
      });
    }
    this.mind.recordDunkedOn();
    this.pushDialogue({
      speaker: 'sans',
      text: '* ¡¡¡geeeeeet dunked on!!! si de verdad somos amigos... no vuelvas.',
      durationSec: 2.6,
    });
    this.shakeScreen(0.45, 7);
    this.callbacks.onSfx('slam');
  }

  private updateDunkedOnPhase(dt: number): void {
    if (this.state.friskHp > 0) {
      this.state.friskHp = Math.max(0, this.state.friskHp - Math.ceil(140 * dt));
      this.callbacks.onSfx('kr_hit');
    } else if (this.state.phaseTimer >= 1.5) {
      this.handleFriskDeath();
    }
  }

  private startFirstPersonKnifeLunge(isDoubleSlash: boolean): void {
    this.state.phase = 'frisk_lunge';
    this.state.phaseTimer = 0;
    const plan = this.mind.planFirstPersonKnifeLunge();

    const lunge: LungeAttackState = {
      timer: 0,
      strikeWindowStart: 0.12,
      strikeWindowEnd: plan.windupDuration,
      hasFeint: plan.hasFeint,
      feintTriggered: false,
      initialDir: plan.initialDir,
      finalDir: plan.finalDir,
      playerDodgeDir: 'none',
      playerDodgeTime: 0,
      resolved: false,
      isDoubleSlashSequence: isDoubleSlash,
    };
    this.state.lunge = lunge;
    this.syncSlashTelegraph(plan.initialDir);
  }

  private syncSlashTelegraph(dir: 'left' | 'right' | 'center'): void {
    this.state.friskVisual.slashState =
      dir === 'left'
        ? 'telegraph_left'
        : dir === 'right'
          ? 'telegraph_right'
          : 'telegraph_center';
    // Para esquivar un tajo que barre por la izquierda, Sans se aparta a la derecha (o atrás/blink)
    this.state.friskVisual.requiredDodge =
      dir === 'left' ? 'right' : dir === 'right' ? 'left' : 'back';
  }

  private updateFriskLungePhase(dt: number): void {
    const lunge = this.state.lunge;
    if (!lunge) return;
    lunge.timer += dt;

    // Frisk avanza físicamente hacia la cámara en perspectiva
    const progress = clamp(lunge.timer / Math.max(0.2, lunge.strikeWindowEnd), 0, 1);
    this.state.friskVisual.corridorDepth = 0.35 + progress * 0.65;

    if (lunge.hasFeint && !lunge.feintTriggered && progress >= 0.55) {
      lunge.feintTriggered = true;
      this.syncSlashTelegraph(lunge.finalDir);
    }

    if (!lunge.resolved && lunge.timer >= lunge.strikeWindowEnd) {
      lunge.resolved = true;
      this.state.friskVisual.slashState = lunge.isDoubleSlashSequence ? 'double_strike' : 'strike';
      this.state.slashTrailFlashTimer = 0.28;
      this.state.slashTrailAngle =
        lunge.finalDir === 'left' ? -0.55 : lunge.finalDir === 'right' ? 0.55 : 0.08;
      this.callbacks.onSfx('slash');

      const dodged = lunge.playerDodgeDir !== 'none';
      const perfectDir =
        lunge.playerDodgeDir === 'blink' ||
        lunge.playerDodgeDir === this.state.friskVisual.requiredDodge ||
        (lunge.finalDir !== 'center' && lunge.playerDodgeDir === 'back');

      if (dodged && (perfectDir || !lunge.hasFeint)) {
        // Esquive exitoso en primera persona
        const lateBonus = lunge.playerDodgeTime >= lunge.strikeWindowEnd * 0.48;
        if (lateBonus && !this.state.sandbox.infiniteStamina) {
          this.state.sansStamina = clamp(this.state.sansStamina + 14, 0, this.state.sansMaxStamina);
          this.spawnPopup(STAGE_W * 0.5, 86, 'ESQUIVE PERFECTO (+14 ESTAMINA)', '#3ee6ff');
        } else {
          this.spawnPopup(STAGE_W * 0.5, 86, 'MISS', '#f5f0e6');
        }
        this.state.sansSleepFatigue = clamp(
          this.state.sansSleepFatigue + (this.state.runMode === 'endless' ? 6 : 11),
          0,
          100,
        );
      } else if (this.state.isLastBreathActive) {
        // En Último Aliento bloquea al límite con el hueso agrietado de su mano derecha a cambio de estamina
        this.setRightHand('bone_parry', 'void', 0.65);
        this.shakeScreen(0.28, 7);
        this.spawnPopup(STAGE_W * 0.5, 92, '¡BLOQUEADO A 0.0001 HP!', '#ffd54a');
      } else {
        // Tajo letal conectado -> Dispara el Clímax "Último Aliento" (o derrota si ya ocurrió)
        this.triggerLastBreathClimax();
        return;
      }
    }

    if (lunge.resolved && lunge.timer >= lunge.strikeWindowEnd + 0.46) {
      this.state.lunge = null;
      this.state.turnCount++;
      // Si la fatiga llegó a 100% en Modo Juicio, Sans cae automáticamente en su Ataque Especial
      if (
        this.state.runMode === 'judgement' &&
        !this.state.isLastBreathActive &&
        this.state.sansSleepFatigue >= 96
      ) {
        this.activateSpecialSleepHold();
      } else {
        this.beginPlayerAttackTurn();
      }
    }
  }

  private updateSpecialSleepPhase(_dt: number): void {
    // 0..2.0s: Sans cabecea ("Zzz..."); 2.0s: esquiva dormido el primer tajo; 2.8s: DOBLE TAJO de Chara -> Último Aliento
    if (this.state.phaseTimer >= 1.9 && this.state.phaseTimer < 1.95) {
      this.state.cameraDodgeShiftX = -38;
      this.state.slashTrailFlashTimer = 0.24;
      this.callbacks.onSfx('slash');
      this.spawnPopup(STAGE_W * 0.5, 84, 'MISS', '#f5f0e6');
      this.pushDialogue({
        speaker: 'sans',
        text: '* je... ¿de verdad creíste que ibas a pillarme tan—',
        durationSec: 1.2,
      });
    }
    if (this.state.phaseTimer >= 2.85) {
      this.callbacks.onSfx('slash');
      this.triggerLastBreathClimax();
    }
  }

  private triggerLastBreathClimax(): void {
    this.state.isLastBreathActive = true;
    this.state.lastBreathTurnsRemaining = 2;
    this.state.sansHpDisplay = '0.0001 / 1';
    this.state.sansStamina = this.state.sansMaxStamina;
    this.state.temporalTension = 100;
    this.state.phase = 'last_breath_cutscene';
    this.state.phaseTimer = 0;
    this.state.lunge = null;
    this.state.slashTrailFlashTimer = 0.55;
    this.shakeScreen(0.65, 9);
    this.setLeftHand('idle_float', 'void', 3.4);
    this.setRightHand('bone_parry', 'cyan', 3.4);
    this.callbacks.onSfx('last_breath');
    this.callbacks.onLastBreathTriggered?.();
    this.pushDialogue({
      speaker: 'gaster',
      text: '❖ 0.0001 HP // RESONANCIA CRÍTICA EN EL TALLER. AÚN NO TE CONVIERTAS EN POLVO.',
      durationSec: 3.3,
    });
  }

  private completeLastBreathSurvival(): void {
    this.state.phase = 'victory_breach';
    this.state.phaseTimer = 0;
    this.state.temporalTension = 100;
    this.pushDialogue({
      speaker: 'sans',
      text: '* ...sigo entero. y detrás de la máquina del taller acaban de abrirse ocho puertas que no pertenecen a este mundo.',
      durationSec: 5.0,
    });
    this.callbacks.onLastBreathSurvived?.();
  }

  private handleFriskDeath(): void {
    this.state.friskHp = 0;
    this.state.friskKr = 0;
    this.state.phase = 'frisk_resetting';
    this.state.phaseTimer = 0;
    this.state.bones = [];
    this.state.blasters = [];
    this.state.platforms = [];
    if (this.state.activeCardPlayback) {
      this.mind.finalizeCardExposure(this.state.activeCardPlayback.card.id);
      this.state.activeCardPlayback = null;
    }

    this.killsThisRun++;
    this.state.temporalTension = clamp(this.state.temporalTension + 18, 0, 100);
    this.state.sansSleepFatigue = clamp(this.state.sansSleepFatigue + 15, 0, 100);
    this.callbacks.onSfx('shatter');
    this.callbacks.onFriskKilled?.(this.killsThisRun, this.state.temporalTension);
    this.pushDialogue(getKillQuip(this.killsThisRun));
  }

  private resetRoundAfterFriskDeath(advanceMind: boolean): void {
    if (advanceMind) {
      this.mind.onFriskKilledAndReset();
      this.state.resetCount++;
    }
    this.state.friskHp = this.state.friskMaxHp;
    this.state.friskKr = 0;
    this.state.turnCount = 1;
    this.state.fakeMercyOffered = false;
    this.state.menuTraps = [];
    this.state.blackoutCutTimer = 0.18;
    this.callbacks.onSfx('shortcut');
    this.pushDialogue(getIntroDialogueForReset(this.state.resetCount));
    this.beginPlayerAttackTurn();
  }

  private spawnPatternEvent(ev: PatternEventDef): void {
    const box = this.state.box;
    switch (ev.kind) {
      case 'gravity_slam': {
        this.castGravitySlam(ev.direction ?? 'down', true);
        break;
      }
      case 'box_morph': {
        const w = clamp(this.state.defaultBox.w * (ev.boxWidthScale ?? 1), 96, 300);
        const h = clamp(this.state.defaultBox.h * (ev.boxHeightScale ?? 1), 76, 176);
        this.state.targetBox = {
          x: STAGE_W * 0.5 - w * 0.5,
          y: 218 - h * 0.5,
          w,
          h,
        };
        break;
      }
      case 'black_cut': {
        this.state.blackoutCutTimer = 0.2;
        this.callbacks.onSfx('shortcut');
        break;
      }
      case 'platform': {
        const pw = ev.size ?? 46;
        const speed = ev.speed ?? 64;
        const dir = ev.direction === 'left' ? -1 : 1;
        this.state.platforms.push({
          id: nextUid('plat'),
          x: box.x + clamp(ev.nx, 0.05, 0.85) * (box.w - pw),
          y: box.y + clamp(ev.ny, 0.2, 0.88) * box.h,
          w: pw,
          h: 6,
          vx: speed * dir,
          ttl: 4.5,
        });
        break;
      }
      case 'bone_wall': {
        const kind = ev.boneKind ?? 'white';
        const dir = ev.direction ?? 'left';
        const speed = ev.speed ?? 130;
        const sizeRatio = clamp(ev.size ?? 0.42, 0.15, 0.96);

        if (speed === 0) {
          // Cama estática pegada a una pared tras un slam
          if (dir === 'up' || dir === 'down') {
            const bh = box.h * sizeRatio;
            this.state.bones.push({
              id: nextUid('bbed'),
              x: box.x + 3,
              y: dir === 'up' ? box.y + box.h - bh : box.y + 2,
              w: box.w - 6,
              h: bh,
              vx: 0,
              vy: 0,
              kind,
              ttl: 1.1,
              warmupTimer: 0.24,
            });
          } else {
            const bw = box.w * sizeRatio;
            this.state.bones.push({
              id: nextUid('bbed'),
              x: dir === 'left' ? box.x + box.w - bw : box.x + 2,
              y: box.y + 3,
              w: bw,
              h: box.h - 6,
              vx: 0,
              vy: 0,
              kind,
              ttl: 1.1,
              warmupTimer: 0.24,
            });
          }
        } else {
          const bh = kind !== 'white' ? box.h - 8 : box.h * sizeRatio;
          const fromRight = dir === 'left';
          this.state.bones.push({
            id: nextUid('bw'),
            x: fromRight ? box.x + box.w - 8 : box.x + 2,
            y: kind !== 'white' ? box.y + 4 : box.y + box.h - bh,
            w: 8,
            h: bh,
            vx: fromRight ? -speed : speed,
            vy: 0,
            kind,
            ttl: 3.2,
            warmupTimer: 0.12,
          });
        }
        this.callbacks.onSfx('bone');
        break;
      }
      case 'bone_gap_wave': {
        const gapCenter = clamp(ev.gapCenter ?? 0.5, 0.22, 0.78);
        const gapHalf = 19;
        const gapTop = box.y + gapCenter * box.h - gapHalf;
        const gapBottom = gapTop + gapHalf * 2;
        const fromLeft = (ev.direction ?? 'right') === 'right';
        const sx = fromLeft ? box.x + 2 : box.x + box.w - 10;
        const vx = fromLeft ? ev.speed ?? 128 : -(ev.speed ?? 128);

        if (gapTop > box.y + 6) {
          this.state.bones.push({
            id: nextUid('bg1'),
            x: sx,
            y: box.y + 2,
            w: 8,
            h: gapTop - (box.y + 2),
            vx,
            vy: 0,
            kind: ev.boneKind ?? 'white',
            ttl: 3.2,
            warmupTimer: 0.1,
          });
        }
        if (box.y + box.h - 2 > gapBottom) {
          this.state.bones.push({
            id: nextUid('bg2'),
            x: sx,
            y: gapBottom,
            w: 8,
            h: box.y + box.h - 2 - gapBottom,
            vx,
            vy: 0,
            kind: ev.boneKind ?? 'white',
            ttl: 3.2,
            warmupTimer: 0.1,
          });
        }
        this.callbacks.onSfx('bone');
        break;
      }
      case 'blaster': {
        const sx = box.x + ev.nx * box.w;
        const sy = box.y + ev.ny * box.h;
        const rad = ((ev.angleDeg ?? 90) * Math.PI) / 180;
        const target = { x: sx + Math.cos(rad) * 120, y: sy + Math.sin(rad) * 120 };
        this.castLiveBlaster({ x: sx, y: sy }, target, ev.size ?? 1, true);
        break;
      }
      case 'blaster_wheel': {
        this.castBlasterWheel(Math.round(ev.size ?? 6), true);
        break;
      }
    }
  }

  private applySoulKinematics(moveX: number, moveY: number, wantJump: boolean, dt: number): void {
    const soul = this.state.soul;
    const box = this.state.box;
    const baseSpeed = 122;

    if (soul.mode === 'red') {
      soul.vx = moveX * baseSpeed;
      soul.vy = moveY * baseSpeed;
      soul.x += soul.vx * dt;
      soul.y += soul.vy * dt;
    } else {
      const gravAccel = 430;
      const jumpSpeed = 205;
      const g = soul.gravityDir;

      if (g === 'down') {
        soul.vx = moveX * baseSpeed;
        if (soul.grounded && wantJump) {
          soul.vy = -jumpSpeed;
          soul.grounded = false;
        }
        soul.vy += gravAccel * dt;
      } else if (g === 'up') {
        soul.vx = moveX * baseSpeed;
        if (soul.grounded && wantJump) {
          soul.vy = jumpSpeed;
          soul.grounded = false;
        }
        soul.vy -= gravAccel * dt;
      } else if (g === 'left') {
        soul.vy = moveY * baseSpeed;
        if (soul.grounded && wantJump) {
          soul.vx = jumpSpeed;
          soul.grounded = false;
        }
        soul.vx -= gravAccel * dt;
      } else {
        soul.vy = moveY * baseSpeed;
        if (soul.grounded && wantJump) {
          soul.vx = -jumpSpeed;
          soul.grounded = false;
        }
        soul.vx += gravAccel * dt;
      }

      const prevY = soul.y;
      soul.x += soul.vx * dt;
      soul.y += soul.vy * dt;
      soul.grounded = false;

      // Colisión con plataformas en gravedad hacia abajo
      if (g === 'down' && soul.vy >= 0) {
        for (const plat of this.state.platforms) {
          if (
            soul.x >= plat.x - 3 &&
            soul.x <= plat.x + plat.w + 3 &&
            prevY + soul.radius <= plat.y + 4 &&
            soul.y + soul.radius >= plat.y
          ) {
            soul.y = plat.y - soul.radius;
            soul.vy = 0;
            soul.grounded = true;
            soul.x += plat.vx * dt;
          }
        }
      }
    }

    // Límites físicos de la Caja deformable
    const minX = box.x + soul.radius + 2;
    const maxX = box.x + box.w - soul.radius - 2;
    const minY = box.y + soul.radius + 2;
    const maxY = box.y + box.h - soul.radius - 2;

    if (soul.x <= minX) {
      soul.x = minX;
      if (soul.mode === 'blue' && soul.gravityDir === 'left') {
        soul.vx = 0;
        soul.grounded = true;
      }
    } else if (soul.x >= maxX) {
      soul.x = maxX;
      if (soul.mode === 'blue' && soul.gravityDir === 'right') {
        soul.vx = 0;
        soul.grounded = true;
      }
    }

    if (soul.y <= minY) {
      soul.y = minY;
      if (soul.mode === 'blue' && soul.gravityDir === 'up') {
        soul.vy = 0;
        soul.grounded = true;
      }
    } else if (soul.y >= maxY) {
      soul.y = maxY;
      if (soul.mode === 'blue' && soul.gravityDir === 'down') {
        soul.vy = 0;
        soul.grounded = true;
      }
    }
  }

  private updateProjectilesAndCollisions(dt: number): void {
    const box = this.state.box;
    const soul = this.state.soul;
    const soulSpeed = Math.hypot(soul.vx, soul.vy);

    for (let i = this.state.platforms.length - 1; i >= 0; i--) {
      const p = this.state.platforms[i];
      p.x += p.vx * dt;
      p.ttl -= dt;
      if (p.x <= box.x + 2) {
        p.x = box.x + 2;
        p.vx = Math.abs(p.vx);
      } else if (p.x + p.w >= box.x + box.w - 2) {
        p.x = box.x + box.w - 2 - p.w;
        p.vx = -Math.abs(p.vx);
      }
      if (p.ttl <= 0) this.state.platforms.splice(i, 1);
    }

    let contactTicks = 0;

    for (let i = this.state.bones.length - 1; i >= 0; i--) {
      const b = this.state.bones[i];
      b.ttl -= dt;
      if (b.warmupTimer > 0) {
        b.warmupTimer = Math.max(0, b.warmupTimer - dt);
      } else {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }

      if (b.ttl <= 0 || b.x + b.w < box.x - 40 || b.x > box.x + box.w + 40) {
        this.state.bones.splice(i, 1);
        continue;
      }

      if (b.warmupTimer <= 0) {
        const hit =
          soul.x + soul.radius > b.x &&
          soul.x - soul.radius < b.x + b.w &&
          soul.y + soul.radius > b.y &&
          soul.y - soul.radius < b.y + b.h;
        if (hit) {
          if (b.kind === 'blue' && soulSpeed < 10) continue;
          if (b.kind === 'orange' && soulSpeed >= 24) continue;
          contactTicks++;
        }
      }
    }

    for (let i = this.state.blasters.length - 1; i >= 0; i--) {
      const gb = this.state.blasters[i];
      gb.timer += dt;
      if (gb.state === 'charge' && gb.timer >= gb.chargeDuration) {
        gb.state = 'fire';
        gb.timer = 0;
        this.shakeScreen(0.14, 3);
        this.callbacks.onSfx('blaster_fire');
      } else if (gb.state === 'fire') {
        const cos = Math.cos(gb.angleRad);
        const sin = Math.sin(gb.angleRad);
        const rx = soul.x - gb.x;
        const ry = soul.y - gb.y;
        const along = rx * cos + ry * sin;
        const perp = Math.abs(-rx * sin + ry * cos);
        if (along > 0 && perp <= gb.beamWidth * 0.5 + soul.radius) {
          contactTicks += 2;
        }
        if (gb.timer >= gb.fireDuration) {
          gb.state = 'fade';
          gb.timer = 0;
        }
      } else if (gb.state === 'fade' && gb.timer >= 0.22) {
        this.state.blasters.splice(i, 1);
      }
    }

    if (contactTicks > 0) {
      // Daño sin invulnerabilidad (estilo Sans Undertale: 1 HP directo + acumulación rápida de KARMA)
      const directDmg = this.state.isLastBreathActive ? 2 : 1;
      this.state.friskHp = Math.max(0, this.state.friskHp - directDmg);
      this.state.friskKr = clamp(this.state.friskKr + contactTicks * 1.45, 0, 40);
      this.state.soul.hitFlashTimer = 0.1;
      this.state.friskVisual.hurtShakeTimer = 0.12;
      this.callbacks.onSfx('kr_hit');
    }
  }

  private tickKarmaDrain(dt: number): void {
    if (this.state.friskKr <= 0 || this.state.friskHp <= 1) return;
    const rate = this.state.friskKr >= 25 ? 0.1 : this.state.friskKr >= 12 ? 0.18 : 0.3;
    this.state.krTickAccum += dt;
    while (this.state.krTickAccum >= rate && this.state.friskKr > 0 && this.state.friskHp > 1) {
      this.state.krTickAccum -= rate;
      this.state.friskHp = Math.max(1, this.state.friskHp - 1);
      this.state.friskKr = Math.max(0, this.state.friskKr - 1);
    }
  }

  private refreshSansEye(): void {
    const habit = this.mind.getTopPlayerHabit();
    const memorized = this.mind.hasMemorizedCard(this.state.lastPlayedCardId);
    const lowHp = this.state.friskHp - this.state.friskKr <= 30;

    if (this.mind.getMentalTier() >= 4) {
      this.state.friskVisual.stanceTell = 'chara_grin';
    } else if (lowHp) {
      this.state.friskVisual.stanceTell = 'pocket_heal';
    } else if (habit === 'gravity') {
      this.state.friskVisual.stanceTell = 'pre_jump';
    } else if (habit === 'blaster') {
      this.state.friskVisual.stanceTell = 'tracking_blaster';
    } else {
      this.state.friskVisual.stanceTell = 'neutral';
    }

    this.state.sansEyeNote = getSansEyeObservation({
      memorizedCurrentCard: memorized,
      topHabit: habit,
      mercyBurned: this.mind.fakeMercyBurned,
      resetCount: this.state.resetCount,
      lowHp,
    });
  }

  private effectiveCost(raw: number): number {
    if (this.state.sandbox.infiniteStamina) return 0;
    return this.state.isLastBreathActive ? raw * 0.65 : raw;
  }

  private spendStamina(cost: number): boolean {
    if (this.state.sandbox.infiniteStamina || cost <= 0) return true;
    if (this.state.sansStamina < cost) return false;
    this.state.sansStamina = Math.max(0, this.state.sansStamina - cost);
    this.state.sansSleepFatigue = clamp(this.state.sansSleepFatigue + cost * 0.16, 0, 100);
    return true;
  }

  private isOnCooldown(key: string): boolean {
    return (this.state.toolCooldowns[key] ?? 0) > 0;
  }

  private markImprovised(): void {
    if (this.state.activeCardPlayback) {
      this.state.activeCardPlayback.improvisedThisTurn = true;
    }
  }

  private setLeftHand(
    pose: BattleState['leftHand']['pose'],
    flame: BattleState['leftHand']['flame'],
    dur: number,
  ): void {
    this.state.leftHand = { pose, flame, poseTimer: dur };
  }

  private setRightHand(
    pose: BattleState['rightHand']['pose'],
    flame: BattleState['rightHand']['flame'],
    dur: number,
  ): void {
    this.state.rightHand = { pose, flame, poseTimer: dur };
  }

  private tickHand(hand: BattleState['leftHand'], dt: number, isRight: boolean): void {
    if (hand.poseTimer > 0) {
      hand.poseTimer = Math.max(0, hand.poseTimer - dt);
      if (hand.poseTimer === 0) {
        if (this.state.isLastBreathActive && isRight) {
          hand.pose = 'bone_parry';
          hand.flame = 'cyan';
        } else if (this.state.sansSleepFatigue >= 75) {
          hand.pose = 'tired_droop';
          hand.flame = 'none';
        } else {
          hand.pose = this.state.phase === 'player_attack' ? 'idle_float' : 'pocket';
          hand.flame = this.state.isLastBreathActive ? 'void' : 'none';
        }
      }
    }
  }

  private shakeScreen(dur: number, power: number): void {
    this.state.screenShakeTimer = Math.max(this.state.screenShakeTimer, dur);
    this.state.screenShakePower = Math.max(this.state.screenShakePower, power);
  }

  private pushDialogue(entry: DialogueEntry): void {
    this.state.dialogue = {
      ...entry,
      visibleChars: 0,
      elapsed: 0,
    };
  }

  private spawnPopup(x: number, y: number, text: string, color: string): void {
    this.state.popups.push({
      id: nextUid('pop'),
      x,
      y,
      vy: -16,
      text,
      color,
      ttl: 1.15,
    });
  }
}
