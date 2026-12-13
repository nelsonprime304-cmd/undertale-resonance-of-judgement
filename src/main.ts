import {
  StageGestureController,
  type StageGestureEvent,
} from './core/gestureInput';
import { FixedLoop } from './core/loop';
import { loadSaveData, writeSaveData } from './core/storage';
import type { AppScene, BattleRunMode, PatternCardDef, PersistentSaveData } from './core/types';
import { ProceduralSoundEngine } from './audio/soundEngine';
import { FirstPersonBattleEngine } from './battle/battleEngine';
import { Overworld2DEngine } from './overworld/overworldEngine';
import { MasterSceneRenderer } from './render/sceneRenderer';
import { findPatternCard } from './studio/presets';
import { LandscapeHUDController } from './ui/hudController';
import { ModalsController } from './ui/modalsController';

class ResonanceOfJudgementApp {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly titleOverlay: HTMLElement;
  private readonly save: PersistentSaveData;

  private readonly sound = new ProceduralSoundEngine();
  private readonly renderer = new MasterSceneRenderer();
  private readonly hud: LandscapeHUDController;
  private readonly modals: ModalsController;
  private readonly gestures: StageGestureController;
  private readonly loop: FixedLoop;

  private scene: AppScene = 'title';
  private overworld: Overworld2DEngine;
  private battle: FirstPersonBattleEngine | null = null;

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
    const hudLayer = document.getElementById('hud-layer');
    const modalLayer = document.getElementById('modal-layer');
    const titleOverlay = document.getElementById('title-overlay');
    if (!canvas || !hudLayer || !modalLayer || !titleOverlay) {
      throw new Error('DOM incompleto para UNDERTALE: RESONANCE OF JUDGEMENT');
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Contexto Canvas 2D no disponible');
    }

    this.canvas = canvas;
    this.ctx = ctx;
    this.titleOverlay = titleOverlay;
    this.save = loadSaveData();
    this.sound.setMuted(this.save.audioMuted);

    this.overworld = this.createOverworld('corridor');

    this.modals = new ModalsController(modalLayer, {
      onSaveChanged: () => this.persistSave(),
      onTestCardLive: (card) => this.startBattle('studio-test', card),
      onLaunchSandboxBattle: () => this.startBattle('sandbox'),
      onPlayDoorChord: (hz) => this.sound.playDoorResonanceChord(hz),
    });

    this.hud = new LandscapeHUDController(hudLayer, {
      onBackToTitle: () => this.goToTitle(),
      onOpenStudio: () => this.modals.openPatternStudio(this.save),
      onOpenDoorsGallery: () => this.modals.openDoorsGallery(this.save),
      onOpenSandbox: () => this.modals.openSandboxLab(this.save),
      onToggleVisualStyle: () => this.toggleVisualStyle(),
      onToggleAudio: () => this.toggleAudio(),
      onEnterResonanceHallFromBattle: () => this.enterOverworld('resonance-hall'),
      onStartEndlessJudgement: () => this.startBattle('endless'),
    });

    this.gestures = new StageGestureController(
      this.canvas,
      {
        getSceneMode: () => this.scene,
        getBattleSubPhase: () => {
          if (!this.battle) return 'other';
          const ph = this.battle.state.phase;
          if (ph === 'player_attack') return 'player_attack';
          if (ph === 'frisk_menu') return 'frisk_menu';
          if (ph === 'frisk_lunge') return 'frisk_lunge';
          return 'other';
        },
        getBattleBox: () =>
          this.battle?.state.box ?? { x: 232, y: 158, w: 176, h: 122 },
        getActiveToolAllowsPaint: () => {
          if (!this.battle) return false;
          return this.battle.state.activeTool !== 'gravity_brush';
        },
      },
      (ev) => this.handleStageGesture(ev),
    );

    this.bindTitleAndGlobalControls();
    this.refreshTitleStatus();

    this.loop = new FixedLoop({
      update: (dt) => this.update(dt),
      render: (timeSec) => this.render(timeSec),
    });
    this.loop.start();
  }

  private createOverworld(initialRoom: 'corridor' | 'workshop' | 'resonance-hall'): Overworld2DEngine {
    return new Overworld2DEngine(
      {
        onStartJudgement: () => this.startBattle('judgement'),
        onInspectMachine: (loreText) =>
          this.modals.openDoorsGallery(this.save, 'last-breath', loreText),
        onInspectAUDoor: (auId) => this.modals.openDoorsGallery(this.save, auId),
        onSfx: (id) => this.sound.playSfx(id),
      },
      initialRoom,
    );
  }

  private bindTitleAndGlobalControls(): void {
    document.getElementById('btn-start-hub')?.addEventListener('click', () => {
      this.sound.unlock();
      this.enterOverworld('corridor');
    });

    document.getElementById('btn-start-judgement')?.addEventListener('click', () => {
      this.sound.unlock();
      this.startBattle('judgement');
    });

    document.getElementById('btn-open-studio-title')?.addEventListener('click', () => {
      this.sound.unlock();
      this.modals.openPatternStudio(this.save);
    });

    document.getElementById('btn-open-sandbox-title')?.addEventListener('click', () => {
      this.sound.unlock();
      this.modals.openSandboxLab(this.save);
    });

    document.getElementById('btn-open-doors-title')?.addEventListener('click', () => {
      this.sound.unlock();
      this.modals.openDoorsGallery(this.save);
    });

    document.getElementById('btn-toggle-palette-title')?.addEventListener('click', () => {
      this.toggleVisualStyle();
    });

    document.getElementById('btn-toggle-audio-title')?.addEventListener('click', () => {
      this.toggleAudio();
    });

    const requestLandscapeFullscreen = async () => {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        }
        const orient = screen.orientation as ScreenOrientation & {
          lock?: (mode: string) => Promise<void>;
        };
        if (orient?.lock) {
          await orient.lock('landscape');
        }
      } catch {
        // Algunos navegadores móviles bloquean orientation.lock fuera de PWA
      }
      document.getElementById('portrait-lock-overlay')?.classList.add('dismissed');
    };

    document.getElementById('btn-fullscreen-title')?.addEventListener('click', () => {
      void requestLandscapeFullscreen();
    });
    document.getElementById('btn-enter-landscape-fullscreen')?.addEventListener('click', () => {
      void requestLandscapeFullscreen();
    });
    document.getElementById('btn-dismiss-portrait')?.addEventListener('click', () => {
      document.getElementById('portrait-lock-overlay')?.classList.add('dismissed');
    });

    // Atajos de teclado completos para PC además de los gestos táctiles
    window.addEventListener('keydown', (e) => {
      if (this.modals.isAnyModalOpen()) {
        if (e.code === 'Escape') this.modals.closeAll();
        return;
      }

      if (e.code === 'KeyV') {
        this.toggleVisualStyle();
        return;
      }

      if (this.scene === 'overworld') {
        if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
          this.overworld.interact(this.save);
        } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
          this.overworld.triggerDashShortcut();
        }
        return;
      }

      if (this.scene === 'battle' && this.battle) {
        const b = this.battle;
        if (b.state.phase === 'intro' && (e.code === 'Space' || e.code === 'Enter')) {
          b.skipIntroIfActive();
          return;
        }
        if (b.state.phase === 'frisk_lunge') {
          if (e.code === 'KeyA' || e.code === 'ArrowLeft') b.performFirstPersonDodge('left');
          else if (e.code === 'KeyD' || e.code === 'ArrowRight') b.performFirstPersonDodge('right');
          else if (e.code === 'KeyS' || e.code === 'ArrowDown') b.performFirstPersonDodge('back');
          else if (e.code === 'Space' || e.code === 'ShiftLeft') b.performFirstPersonDodge('blink');
          return;
        }

        if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4') {
          const idx = Number(e.code.replace('Digit', '')) - 1;
          const cardId = this.save.equippedBeltIds[idx];
          if (cardId) {
            b.playPatternCard(findPatternCard(cardId, this.save.customCards));
          }
          return;
        }

        if (e.code === 'ArrowUp' || e.code === 'KeyW') b.castGravitySlam('up');
        else if (e.code === 'ArrowDown' || e.code === 'KeyS') b.castGravitySlam('down');
        else if (e.code === 'ArrowLeft' || e.code === 'KeyA') b.castGravitySlam('left');
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') b.castGravitySlam('right');
        else if (e.code === 'KeyQ') b.castBlasterWheel(6);
        else if (e.code === 'KeyE') b.triggerBlackoutShortcutTrap();
        else if (e.code === 'KeyR') b.castMenuSabotage();
        else if (e.code === 'KeyF') b.offerFakeMercy();
      }
    });
  }

  private handleStageGesture(ev: StageGestureEvent): void {
    if (this.modals.isAnyModalOpen()) return;

    if (this.scene === 'overworld' && ev.kind === 'overworld_tap') {
      this.overworld.setTapDestination(ev.pos);
      return;
    }

    if (this.scene !== 'battle' || !this.battle) return;
    const b = this.battle;

    switch (ev.kind) {
      case 'gravity_swipe':
        b.castGravitySlam(ev.dir);
        break;
      case 'box_tap':
        b.castBoxTapAction(ev.normX, ev.normY);
        break;
      case 'box_edge_morph':
        b.morphBoxEdge(ev.edge, ev.targetPos);
        break;
      case 'blaster_aim_preview':
        b.setBlasterAimPreview(ev.active ? { spawn: ev.spawn, target: ev.target } : null);
        break;
      case 'blaster_release':
        b.castLiveBlaster(ev.spawn, ev.target);
        break;
      case 'dodge_swipe':
        b.performFirstPersonDodge(ev.dir);
        break;
      default:
        break;
    }
  }

  private goToTitle(): void {
    this.modals.closeAll();
    this.scene = 'title';
    this.battle = null;
    this.hud.clear();
    this.titleOverlay.classList.add('active');
    this.sound.setMusicTheme('none');
    this.refreshTitleStatus();
  }

  private enterOverworld(room: 'corridor' | 'workshop' | 'resonance-hall'): void {
    this.modals.closeAll();
    this.titleOverlay.classList.remove('active');
    this.battle = null;
    this.scene = 'overworld';
    this.overworld.jumpToRoom(room);
    this.sound.setMusicTheme(room === 'corridor' ? 'corridor_wind' : 'workshop_hum');
  }

  private startBattle(runMode: BattleRunMode, studioCard?: PatternCardDef): void {
    this.modals.closeAll();
    this.titleOverlay.classList.remove('active');
    this.scene = 'battle';

    this.battle = new FirstPersonBattleEngine(
      {
        onSfx: (id) => this.sound.playSfx(id),
        onFriskKilled: (_killsInRun, newTension) => {
          this.save.totalKillsOnFrisk++;
          this.save.temporalTension = Math.max(this.save.temporalTension, newTension);
          this.save.highestResetReached = Math.max(
            this.save.highestResetReached,
            (this.battle?.state.resetCount ?? 0) + 1,
          );
          this.persistSave();
        },
        onLastBreathTriggered: () => {
          this.save.temporalTension = 100;
          this.persistSave();
          this.sound.setMusicTheme('battle_last_breath', 5);
        },
        onLastBreathSurvived: () => {
          this.save.survivedLastBreath = true;
          this.save.endlessUnlocked = true;
          this.save.temporalTension = 100;
          this.persistSave();
        },
      },
      {
        runMode,
        sandbox: this.save.sandbox,
        initialResetCount: 0,
        initialTension: this.save.temporalTension,
        autoPlayCard: studioCard,
      },
    );

    const startLastBreath = this.battle.state.isLastBreathActive;
    this.sound.setMusicTheme(
      startLastBreath ? 'battle_last_breath' : 'battle_judgement',
      this.battle.mind.getMentalTier(),
    );
  }

  private toggleVisualStyle(): void {
    this.save.visualStyle =
      this.save.visualStyle === 'golden-corridor' ? 'classic-monochrome' : 'golden-corridor';
    this.persistSave();
    this.refreshTitleStatus();
  }

  private toggleAudio(): void {
    this.save.audioMuted = !this.save.audioMuted;
    this.sound.setMuted(this.save.audioMuted);
    this.persistSave();
    this.refreshTitleStatus();
  }

  private persistSave(): void {
    writeSaveData(this.save);
    this.refreshTitleStatus();
  }

  private refreshTitleStatus(): void {
    const pill = document.getElementById('save-summary-pill');
    if (pill) {
      pill.textContent = `MUERTES DE FRISK: ${this.save.totalKillsOnFrisk} // TENSIÓN TEMPORAL: ${Math.round(this.save.temporalTension)}%${this.save.survivedLastBreath ? ' // 8 PUERTAS ABIERTAS' : ''}`;
    }
    const palBtn = document.getElementById('btn-toggle-palette-title');
    if (palBtn) {
      palBtn.textContent =
        this.save.visualStyle === 'golden-corridor'
          ? 'ARTE: CORREDOR DORADO'
          : 'ARTE: B&N CLÁSICO';
    }
    const audBtn = document.getElementById('btn-toggle-audio-title');
    if (audBtn) {
      audBtn.textContent = this.save.audioMuted ? 'AUDIO: OFF' : 'AUDIO: ON';
    }
  }

  private update(dt: number): void {
    if (this.modals.isAnyModalOpen()) return;

    if (this.scene === 'overworld') {
      let mx = this.hud.virtualDpad.x;
      let my = this.hud.virtualDpad.y;
      const keys = this.gestures.heldKeys;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) mx -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) mx += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) my -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) my += 1;

      const prevRoom = this.overworld.state.roomId;
      this.overworld.update(dt, { x: mx, y: my });
      if (this.overworld.state.roomId !== prevRoom) {
        this.sound.setMusicTheme(
          this.overworld.state.roomId === 'corridor' ? 'corridor_wind' : 'workshop_hum',
        );
      }
      this.hud.syncOverworld(this.overworld, this.save);
    } else if (this.scene === 'battle' && this.battle) {
      this.battle.update(dt);
      this.hud.syncBattle(this.battle, this.save);
    }
  }

  private render(timeSec: number): void {
    this.modals.tickAnimatedDioramaIfOpen(timeSec);

    if (this.scene === 'title') {
      this.renderer.renderTitleBackground(
        this.ctx,
        this.save.visualStyle,
        this.save.temporalTension,
        timeSec,
      );
    } else if (this.scene === 'overworld') {
      this.renderer.renderOverworld(this.ctx, this.overworld.state, this.save, timeSec);
    } else if (this.scene === 'battle' && this.battle) {
      this.renderer.renderBattle(this.ctx, this.battle.state, this.save.visualStyle, timeSec);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new ResonanceOfJudgementApp();
});
