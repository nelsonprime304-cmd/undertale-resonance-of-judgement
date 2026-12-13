import type { LiveHandTool, PatternCardDef, PersistentSaveData, Vec2 } from '../core/types';
import type { FirstPersonBattleEngine } from '../battle/battleEngine';
import type { Overworld2DEngine } from '../overworld/overworldEngine';
import { findPatternCard } from '../studio/presets';

export interface HUDActions {
  onBackToTitle: () => void;
  onOpenStudio: () => void;
  onOpenDoorsGallery: () => void;
  onOpenSandbox: () => void;
  onToggleVisualStyle: () => void;
  onToggleAudio: () => void;
  onEnterResonanceHallFromBattle: () => void;
  onStartEndlessJudgement: () => void;
}

export class LandscapeHUDController {
  private readonly root: HTMLElement;
  private readonly actions: HUDActions;
  private currentSignature = '';
  public readonly virtualDpad: Vec2 = { x: 0, y: 0 };

  constructor(root: HTMLElement, actions: HUDActions) {
    this.root = root;
    this.actions = actions;
  }

  public clear(): void {
    this.currentSignature = '';
    this.root.innerHTML = '';
    this.virtualDpad.x = 0;
    this.virtualDpad.y = 0;
  }

  public syncOverworld(ow: Overworld2DEngine, save: PersistentSaveData): void {
    const nearbyId = ow.state.nearbyInteractable?.id ?? 'none';
    const hasDlg = Boolean(ow.state.activeDialogue);
    const sig = `ow:${ow.state.roomId}:${nearbyId}:${hasDlg}:${save.visualStyle}:${save.audioMuted}:${Math.round(save.temporalTension)}`;
    if (sig === this.currentSignature) return;
    this.currentSignature = sig;

    const room = ow.getRoom();
    const promptLabel = hasDlg
      ? 'CONTINUAR TEXTO'
      : ow.state.nearbyInteractable
        ? ow.state.nearbyInteractable.label
        : 'CAMINAR / EXPLORAR';

    this.root.innerHTML = `
      <div class="hud-top-bar">
        <div class="hud-pill-group">
          <button id="hud-btn-title" type="button" class="ut-chip">&#9664; MENÚ</button>
          <div class="hud-stat-box">
            <span>${room.title}</span>
          </div>
          <div class="hud-stat-box" style="color: var(--accent-gold);">
            <span>TENSIÓN: ${Math.round(save.temporalTension)}%</span>
          </div>
        </div>
        <div class="hud-pill-group">
          <button id="hud-btn-ow-studio" type="button" class="ut-chip">ESTUDIO CAJA</button>
          <button id="hud-btn-ow-doors" type="button" class="ut-chip">8 PUERTAS AU</button>
          <button id="hud-btn-ow-style" type="button" class="ut-chip">${save.visualStyle === 'golden-corridor' ? 'DORADO' : 'B&N'}</button>
          <button id="hud-btn-ow-mute" type="button" class="ut-chip">${save.audioMuted ? 'MUTE' : 'SONIDO'}</button>
        </div>
      </div>

      <div class="overworld-touch-dock">
        <div class="touch-dpad" aria-label="Cruzeta de movimiento 2D">
          <span></span>
          <button id="dpad-up" type="button" class="dpad-btn" data-dx="0" data-dy="-1">&#9650;</button>
          <span></span>
          <button id="dpad-left" type="button" class="dpad-btn" data-dx="-1" data-dy="0">&#9664;</button>
          <button id="dpad-down" type="button" class="dpad-btn" data-dx="0" data-dy="1">&#9660;</button>
          <button id="dpad-right" type="button" class="dpad-btn" data-dx="1" data-dy="0">&#9654;</button>
        </div>

        <div class="overworld-actions">
          <button id="ow-btn-shortcut" type="button" class="ut-btn ut-btn-cyan">
            ATAJO (TELETRANSPORTE)
          </button>
          <button
            id="ow-btn-interact"
            type="button"
            class="ut-btn ${ow.state.nearbyInteractable || hasDlg ? 'ut-btn-gold' : 'ut-btn-ghost'}"
          >
            ${promptLabel}
          </button>
        </div>
      </div>
    `;

    this.bindCommonTopButtons();
    this.root.querySelector('#hud-btn-ow-studio')?.addEventListener('click', () => this.actions.onOpenStudio());
    this.root.querySelector('#hud-btn-ow-doors')?.addEventListener('click', () => this.actions.onOpenDoorsGallery());
    this.root.querySelector('#hud-btn-ow-style')?.addEventListener('click', () => this.actions.onToggleVisualStyle());
    this.root.querySelector('#hud-btn-ow-mute')?.addEventListener('click', () => this.actions.onToggleAudio());
    this.root.querySelector('#ow-btn-shortcut')?.addEventListener('click', () => ow.triggerDashShortcut());
    this.root.querySelector('#ow-btn-interact')?.addEventListener('click', () => ow.interact(save));

    this.root.querySelectorAll<HTMLButtonElement>('.dpad-btn').forEach((btn) => {
      const dx = Number(btn.dataset.dx ?? '0');
      const dy = Number(btn.dataset.dy ?? '0');
      const press = (e: Event) => {
        e.preventDefault();
        this.virtualDpad.x = dx;
        this.virtualDpad.y = dy;
        btn.classList.add('pressed');
      };
      const release = () => {
        if (this.virtualDpad.x === dx && this.virtualDpad.y === dy) {
          this.virtualDpad.x = 0;
          this.virtualDpad.y = 0;
        }
        btn.classList.remove('pressed');
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);
    });
  }

  public syncBattle(battle: FirstPersonBattleEngine, save: PersistentSaveData): void {
    const st = battle.state;
    const beltCards: PatternCardDef[] = save.equippedBeltIds.map((id) =>
      findPatternCard(id, save.customCards),
    );
    const activeCardId = st.activeCardPlayback?.card.id ?? '';
    const canSpecial =
      !st.isLastBreathActive &&
      (st.runMode === 'sandbox' || st.sansSleepFatigue >= 60 || st.resetCount >= 3);

    const sig = [
      'bt',
      st.phase,
      st.activeTool,
      activeCardId,
      Math.round(st.sansStamina),
      Math.round(st.sansSleepFatigue),
      st.resetCount,
      st.isLastBreathActive ? 'lb' : 'norm',
      canSpecial ? 'sp1' : 'sp0',
      st.fakeMercyOffered ? 'm1' : 'm0',
      save.visualStyle,
      beltCards.map((c) => `${c.id}:${battle.mind.hasMemorizedCard(c.id) ? 1 : 0}`).join(','),
    ].join('|');

    if (sig !== this.currentSignature) {
      this.currentSignature = sig;
      this.renderBattleDOM(battle, save, beltCards, canSpecial);
    } else {
      // Actualización ligera del temporizador en vivo sin reconstruir botones táctiles
      const timerEl = this.root.querySelector('#hud-turn-timer');
      if (timerEl) {
        timerEl.textContent =
          st.phase === 'player_attack' ? `${Math.max(0, st.turnTimeLeft).toFixed(1)}s` : st.phase.toUpperCase();
      }
    }
  }

  private renderBattleDOM(
    battle: FirstPersonBattleEngine,
    save: PersistentSaveData,
    beltCards: PatternCardDef[],
    canSpecial: boolean,
  ): void {
    const st = battle.state;

    const topBarHTML = `
      <div class="hud-top-bar">
        <div class="hud-pill-group">
          <button id="hud-btn-title" type="button" class="ut-chip">&#9664; SALIR</button>
          <div class="hud-stat-box" style="color: ${st.isLastBreathActive ? 'var(--accent-crimson)' : 'var(--accent-cyan)'};">
            <span>SANS HP ${st.sansHpDisplay}</span>
          </div>
          <div class="hud-stat-box">
            <span>ESTAMINA ${Math.round(st.sansStamina)}%</span>
          </div>
          <div class="hud-stat-box" style="color: var(--accent-gold);">
            <span>FATIGA ${Math.round(st.sansSleepFatigue)}% // RESET #${st.resetCount}</span>
          </div>
        </div>

        <div class="hud-pill-group">
          <div class="hud-stat-box">
            <span id="hud-turn-timer">${st.phase === 'player_attack' ? `${Math.max(0, st.turnTimeLeft).toFixed(1)}s` : st.phase.toUpperCase()}</span>
          </div>
          <button id="hud-bt-studio" type="button" class="ut-chip">ESTUDIO</button>
          <button id="hud-bt-sandbox" type="button" class="ut-chip">SANDBOX</button>
          <button id="hud-bt-style" type="button" class="ut-chip">${save.visualStyle === 'golden-corridor' ? 'DORADO' : 'B&N'}</button>
        </div>
      </div>
    `;

    let bottomHTML = '';

    if (st.phase === 'frisk_lunge') {
      bottomHTML = `
        <div class="dodge-overlay-dock" role="group" aria-label="Esquive en primera persona">
          <button id="btn-dodge-left" type="button" class="dodge-pad-btn">&#9664; ESQUIVAR IZQ</button>
          <button id="btn-dodge-back" type="button" class="dodge-pad-btn">&#9660; PASO ATRÁS</button>
          <button id="btn-dodge-right" type="button" class="dodge-pad-btn">ESQUIVAR DER &#9654;</button>
          <button id="btn-dodge-blink" type="button" class="dodge-pad-btn" style="border-color: var(--accent-gold); color: var(--accent-gold);">
            &#9733; ATAJO NEGRO
          </button>
        </div>
      `;
    } else if (st.phase === 'victory_breach') {
      bottomHTML = `
        <div class="dodge-overlay-dock">
          <button id="btn-go-resonance-doors" type="button" class="ut-btn ut-btn-gold">
            ENTRAR A LA CÁMARA DE LAS 8 PUERTAS AU
          </button>
          <button id="btn-go-endless" type="button" class="ut-btn ut-btn-cyan">
            CONTINUAR EN JUICIO INFINITO
          </button>
        </div>
      `;
    } else {
      const cardsHTML = beltCards
        .map((card, idx) => {
          const memorized = battle.mind.hasMemorizedCard(card.id);
          const isPlaying = st.activeCardPlayback?.card.id === card.id;
          return `
            <button
              id="btn-belt-card-${idx}"
              type="button"
              class="pattern-card-btn ${isPlaying ? 'active' : ''} ${memorized ? 'memorized' : ''}"
              data-card-index="${idx}"
              ${st.phase !== 'player_attack' && st.phase !== 'intro' ? 'disabled' : ''}
            >
              <span class="card-slot-head">
                <span>[${idx + 1}] -${Math.round(card.staminaCost * 0.55)}E</span>
                <span>${memorized ? 'LEÍDA' : 'NUEVA'}</span>
              </span>
              <span class="card-slot-title">${card.name}</span>
            </button>
          `;
        })
        .join('');

      const toolBtn = (tool: LiveHandTool, label: string) => `
        <button
          type="button"
          class="trick-btn ${st.activeTool === tool ? 'selected' : ''}"
          data-tool="${tool}"
        >${label}</button>
      `;

      bottomHTML = `
        <div class="battle-bottom-dock">
          <div class="card-belt" aria-label="Cinturón de 4 Cartas de Patrón">
            ${cardsHTML}
          </div>

          <div class="arsenal-cluster" aria-label="Gestos de manos y trucos sucios">
            ${toolBtn('gravity_brush', '4D SWIPE')}
            ${toolBtn('bone_white', 'H.BLANCO')}
            ${toolBtn('bone_blue', 'H.AZUL')}
            ${toolBtn('bone_orange', 'H.NARANJA')}
            ${toolBtn('platform', 'PLATAF.')}
            <button id="btn-trick-wheel" type="button" class="trick-btn">RUEDA GB</button>
            <button id="btn-trick-shortcut" type="button" class="trick-btn gold">ATAJO</button>
            <button id="btn-trick-menu" type="button" class="trick-btn">HUESO MENÚ</button>
            <button id="btn-trick-mercy" type="button" class="trick-btn gold" ${st.fakeMercyOffered ? 'disabled' : ''}>PERDONAR</button>
            ${
              canSpecial
                ? `<button id="btn-trick-special" type="button" class="trick-btn crimson">ESPECIAL</button>`
                : ''
            }
          </div>
        </div>
      `;
    }

    this.root.innerHTML = topBarHTML + bottomHTML;
    this.bindCommonTopButtons();

    this.root.querySelector('#hud-bt-studio')?.addEventListener('click', () => this.actions.onOpenStudio());
    this.root.querySelector('#hud-bt-sandbox')?.addEventListener('click', () => this.actions.onOpenSandbox());
    this.root.querySelector('#hud-bt-style')?.addEventListener('click', () => this.actions.onToggleVisualStyle());

    this.root.querySelector('#btn-dodge-left')?.addEventListener('click', () => battle.performFirstPersonDodge('left'));
    this.root.querySelector('#btn-dodge-back')?.addEventListener('click', () => battle.performFirstPersonDodge('back'));
    this.root.querySelector('#btn-dodge-right')?.addEventListener('click', () => battle.performFirstPersonDodge('right'));
    this.root.querySelector('#btn-dodge-blink')?.addEventListener('click', () => battle.performFirstPersonDodge('blink'));

    this.root.querySelector('#btn-go-resonance-doors')?.addEventListener('click', () =>
      this.actions.onEnterResonanceHallFromBattle(),
    );
    this.root.querySelector('#btn-go-endless')?.addEventListener('click', () =>
      this.actions.onStartEndlessJudgement(),
    );

    this.root.querySelectorAll<HTMLButtonElement>('.pattern-card-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.cardIndex ?? '0');
        const card = beltCards[idx];
        if (card) battle.playPatternCard(card);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool as LiveHandTool;
        battle.setActiveTool(tool);
      });
    });

    this.root.querySelector('#btn-trick-wheel')?.addEventListener('click', () => battle.castBlasterWheel(6));
    this.root.querySelector('#btn-trick-shortcut')?.addEventListener('click', () =>
      battle.triggerBlackoutShortcutTrap(),
    );
    this.root.querySelector('#btn-trick-menu')?.addEventListener('click', () => battle.castMenuSabotage());
    this.root.querySelector('#btn-trick-mercy')?.addEventListener('click', () => battle.offerFakeMercy());
    this.root.querySelector('#btn-trick-special')?.addEventListener('click', () =>
      battle.activateSpecialSleepHold(),
    );
  }

  private bindCommonTopButtons(): void {
    this.root.querySelector('#hud-btn-title')?.addEventListener('click', () => this.actions.onBackToTitle());
  }
}
