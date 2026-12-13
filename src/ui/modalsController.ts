import type {
  AUId,
  Direction4,
  PatternCardDef,
  PatternEventDef,
  PersistentSaveData,
} from '../core/types';
import { auRegistry } from '../multiverse/registry';
import { renderFullAUDoorDiorama } from '../render/dioramaRenderer';
import {
  computeCardStaminaCost,
  findPatternCard,
  resolveAllPatternCards,
} from '../studio/presets';

export interface ModalsCallbacks {
  onSaveChanged: () => void;
  onTestCardLive: (card: PatternCardDef) => void;
  onLaunchSandboxBattle: () => void;
  onPlayDoorChord: (hz: number) => void;
}

type StudioBrushKind =
  | 'gravity_down'
  | 'gravity_up'
  | 'gravity_left'
  | 'gravity_right'
  | 'bone_white'
  | 'bone_blue'
  | 'bone_orange'
  | 'bone_gap'
  | 'platform'
  | 'blaster'
  | 'blaster_wheel'
  | 'box_wide'
  | 'black_cut';

export class ModalsController {
  private readonly modalLayer: HTMLElement;
  private readonly callbacks: ModalsCallbacks;

  private studioBackdrop: HTMLElement;
  private doorsBackdrop: HTMLElement;
  private sandboxBackdrop: HTMLElement;

  private workingCard: PatternCardDef | null = null;
  private playheadSec = 0.6;
  private selectedBrush: StudioBrushKind = 'bone_gap';
  private activeDoorId: AUId = 'last-breath';
  private machineBannerText = '';

  constructor(modalLayer: HTMLElement, callbacks: ModalsCallbacks) {
    this.modalLayer = modalLayer;
    this.callbacks = callbacks;

    this.studioBackdrop = this.createBackdrop('studio-modal');
    this.doorsBackdrop = this.createBackdrop('door-modal');
    this.sandboxBackdrop = this.createBackdrop('sandbox-modal');
  }

  private createBackdrop(id: string): HTMLElement {
    const sec = document.createElement('section');
    sec.id = id;
    sec.className = 'modal-backdrop';
    this.modalLayer.appendChild(sec);
    return sec;
  }

  public isAnyModalOpen(): boolean {
    return (
      this.studioBackdrop.classList.contains('active') ||
      this.doorsBackdrop.classList.contains('active') ||
      this.sandboxBackdrop.classList.contains('active')
    );
  }

  public closeAll(): void {
    this.studioBackdrop.classList.remove('active');
    this.doorsBackdrop.classList.remove('active');
    this.sandboxBackdrop.classList.remove('active');
  }

  // =========================================================================
  // 1. ESTUDIO TÁCTICO DE PATRONES EN LA CAJA (LANDSCAPE TOUCH-FIRST)
  // =========================================================================

  public openPatternStudio(save: PersistentSaveData, initialCardId?: string): void {
    this.closeAll();
    const base = findPatternCard(initialCardId ?? save.equippedBeltIds[0], save.customCards);
    this.workingCard = JSON.parse(JSON.stringify(base)) as PatternCardDef;
    this.playheadSec = 0.6;
    this.studioBackdrop.classList.add('active');
    this.renderStudioDOM(save);
  }

  private renderStudioDOM(save: PersistentSaveData): void {
    if (!this.workingCard) return;
    const card = this.workingCard;
    card.staminaCost = computeCardStaminaCost(card.events);
    const allCards = resolveAllPatternCards(save.customCards);

    const brushes: Array<{ id: StudioBrushKind; label: string }> = [
      { id: 'bone_gap', label: 'OLEADA HUECO' },
      { id: 'bone_white', label: 'HUESO BLANCO' },
      { id: 'bone_blue', label: 'HUESO AZUL' },
      { id: 'bone_orange', label: 'HUESO NARANJA' },
      { id: 'platform', label: 'PLATAFORMA' },
      { id: 'blaster', label: 'GASTER BLASTER' },
      { id: 'blaster_wheel', label: 'RUEDA BLASTER' },
      { id: 'gravity_down', label: 'AZOTE ↓' },
      { id: 'gravity_up', label: 'AZOTE ↑' },
      { id: 'gravity_left', label: 'AZOTE ←' },
      { id: 'gravity_right', label: 'AZOTE →' },
      { id: 'box_wide', label: 'ESTIRAR CAJA' },
      { id: 'black_cut', label: 'ATAJO NEGRO' },
    ];

    const bucketCounts = new Map<number, number>();
    const pipsHTML = card.events
      .map((ev) => {
        const bucketKey = Math.round(ev.timeSec * 10);
        const stackIdx = bucketCounts.get(bucketKey) ?? 0;
        bucketCounts.set(bucketKey, stackIdx + 1);
        const basePct = (ev.timeSec / card.durationSec) * 100;
        const leftPct = Math.max(0, Math.min(93, basePct + Math.floor(stackIdx / 2) * 2.4));
        const topPx = stackIdx % 2 === 0 ? 3 : 23;
        const col =
          ev.kind === 'blaster' || ev.kind === 'blaster_wheel'
            ? '#3ee6ff'
            : ev.kind === 'gravity_slam'
              ? '#5aa0ff'
              : ev.kind === 'black_cut'
                ? '#ffd54a'
                : '#f5f0e6';
        return `<button
          type="button"
          class="timeline-event-pip"
          data-del-ev="${ev.id}"
          title="Tocar para borrar (${ev.kind} @ ${ev.timeSec.toFixed(2)}s)"
          style="left: ${leftPct}%; top: ${topPx}px; border-color: ${col}; color: ${col}; background: #0c0f18;"
        >${ev.kind.slice(0, 2).toUpperCase()}</button>`;
      })
      .join('');

    this.studioBackdrop.innerHTML = `
      <div class="window-panel" role="dialog" aria-label="Estudio Táctico de Patrones en la Caja">
        <header class="window-header">
          <h2>ESTUDIO TÁCTICO DE LA CAJA // ${card.name} (${card.staminaCost} ESTAMINA)</h2>
          <div style="display:flex; gap:6px;">
            <button id="studio-btn-test" type="button" class="ut-chip active">&#9654; PROBAR CONTRA FRISK</button>
            <button id="studio-btn-close" type="button" class="ut-chip">CERRAR &#10005;</button>
          </div>
        </header>

        <div class="window-body studio-grid">
          <div class="studio-canvas-col">
            <canvas id="studio-box-canvas" width="320" height="180"></canvas>
            <div class="timeline-strip">
              <div style="display:flex; justify-content:space-between; font-family:var(--font-mono); font-size:0.68rem;">
                <span>TIEMPO SELECCIONADO: <strong style="color:var(--accent-gold);">${this.playheadSec.toFixed(2)}s</strong> / ${card.durationSec.toFixed(1)}s</span>
                <span>EVENTOS: ${card.events.length} (toca un chip para quitarlo)</span>
              </div>
              <div id="studio-timeline-track" class="timeline-track">
                ${pipsHTML}
                <div class="timeline-playhead" style="left: ${(this.playheadSec / card.durationSec) * 100}%;"></div>
              </div>
            </div>
          </div>

          <div class="studio-controls-col">
            <div class="field-row">
              <label for="studio-select-preset">CARGAR PLANTILLA O CARTA GUARDADA</label>
              <div style="display:flex; gap:6px;">
                <select id="studio-select-preset">
                  ${allCards
                    .map(
                      (c) =>
                        `<option value="${c.id}" ${c.id === card.id ? 'selected' : ''}>${c.builtIn ? '[CANON]' : '[TUYA]'} ${c.name}</option>`,
                    )
                    .join('')}
                </select>
                <button id="studio-btn-new-clean" type="button" class="ut-chip">NUEVA</button>
              </div>
            </div>

            <div class="field-row">
              <label for="studio-input-name">NOMBRE DE TU CARTA</label>
              <input id="studio-input-name" type="text" maxlength="24" value="${card.name}" />
            </div>

            <div class="field-row">
              <label>PINCEL ACTIVO (TOCA EL LIENZO DE LA CAJA PARA COLOCAR EN ${this.playheadSec.toFixed(1)}s)</label>
              <div class="tool-grid">
                ${brushes
                  .map(
                    (b) =>
                      `<button type="button" class="ut-chip ${this.selectedBrush === b.id ? 'active' : ''}" data-brush="${b.id}">${b.label}</button>`,
                  )
                  .join('')}
              </div>
            </div>

            <div class="field-row">
              <label>GUARDAR Y EQUIPAR EN TU CINTURÓN TÁCTIL (SLOTS 1–4)</label>
              <div class="tool-grid">
                ${[0, 1, 2, 3]
                  .map(
                    (slot) =>
                      `<button type="button" class="ut-btn ut-btn-cyan" style="padding:6px 10px; min-height:36px;" data-equip-slot="${slot}">EQUIPAR EN [${slot + 1}]</button>`,
                  )
                  .join('')}
                <button id="studio-btn-export-json" type="button" class="ut-chip">EXPORTAR JSON</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.paintStudioPreviewCanvas();

    this.studioBackdrop.querySelector('#studio-btn-close')?.addEventListener('click', () => this.closeAll());
    this.studioBackdrop.querySelector('#studio-btn-test')?.addEventListener('click', () => {
      const saved = this.persistWorkingCardAsCustom(save);
      this.closeAll();
      this.callbacks.onTestCardLive(saved);
    });

    this.studioBackdrop.querySelector<HTMLSelectElement>('#studio-select-preset')?.addEventListener('change', (e) => {
      const id = (e.target as HTMLSelectElement).value;
      const picked = findPatternCard(id, save.customCards);
      this.workingCard = JSON.parse(JSON.stringify(picked)) as PatternCardDef;
      this.renderStudioDOM(save);
    });

    this.studioBackdrop.querySelector('#studio-btn-new-clean')?.addEventListener('click', () => {
      this.workingCard = {
        id: `custom-${Date.now().toString(36)}`,
        name: `PATRÓN CUSTOM #${save.customCards.length + 1}`,
        description: 'Coreografía personalizada creada en el Estudio de Sans.',
        durationSec: 6.4,
        staminaCost: 10,
        builtIn: false,
        events: [],
      };
      this.renderStudioDOM(save);
    });

    this.studioBackdrop.querySelector<HTMLInputElement>('#studio-input-name')?.addEventListener('input', (e) => {
      if (this.workingCard) {
        this.workingCard.name = (e.target as HTMLInputElement).value.toUpperCase() || 'SIN NOMBRE';
      }
    });

    this.studioBackdrop.querySelectorAll<HTMLButtonElement>('[data-brush]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedBrush = btn.dataset.brush as StudioBrushKind;
        this.renderStudioDOM(save);
      });
    });

    this.studioBackdrop.querySelectorAll<HTMLButtonElement>('[data-del-ev]').forEach((pip) => {
      pip.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!this.workingCard) return;
        const delId = pip.dataset.delEv;
        this.workingCard.events = this.workingCard.events.filter((ev) => ev.id !== delId);
        this.renderStudioDOM(save);
      });
    });

    const track = this.studioBackdrop.querySelector<HTMLElement>('#studio-timeline-track');
    track?.addEventListener('pointerdown', (e) => {
      if (!this.workingCard) return;
      const r = track.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      this.playheadSec = Math.round(ratio * this.workingCard.durationSec * 20) / 20;
      this.renderStudioDOM(save);
    });

    const boxCanvas = this.studioBackdrop.querySelector<HTMLCanvasElement>('#studio-box-canvas');
    boxCanvas?.addEventListener('pointerdown', (e) => {
      if (!this.workingCard) return;
      const r = boxCanvas.getBoundingClientRect();
      const px = ((e.clientX - r.left) / Math.max(1, r.width)) * 320;
      const py = ((e.clientY - r.top) / Math.max(1, r.height)) * 180;
      // La caja preview dentro del lienzo 320x180 está en (72, 34, 176, 112)
      const nx = (px - 72) / 176;
      const ny = (py - 34) / 112;
      this.addStudioEventAt(nx, ny);
      this.renderStudioDOM(save);
    });

    this.studioBackdrop.querySelectorAll<HTMLButtonElement>('[data-equip-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.dataset.equipSlot ?? '0');
        const saved = this.persistWorkingCardAsCustom(save);
        save.equippedBeltIds[slot] = saved.id;
        this.callbacks.onSaveChanged();
        this.renderStudioDOM(save);
      });
    });

    this.studioBackdrop.querySelector('#studio-btn-export-json')?.addEventListener('click', () => {
      const saved = this.persistWorkingCardAsCustom(save);
      const blob = new Blob([JSON.stringify(saved, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${saved.name.toLowerCase().replace(/\s+/g, '_')}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  private persistWorkingCardAsCustom(save: PersistentSaveData): PatternCardDef {
    if (!this.workingCard) {
      throw new Error('No hay carta activa en el estudio');
    }
    const copy = JSON.parse(JSON.stringify(this.workingCard)) as PatternCardDef;
    if (copy.builtIn) {
      copy.id = `custom-${Date.now().toString(36)}`;
      copy.builtIn = false;
      if (!copy.name.endsWith('+')) copy.name = `${copy.name}+`.slice(0, 24);
    }
    copy.events.sort((a, b) => a.timeSec - b.timeSec);
    copy.staminaCost = computeCardStaminaCost(copy.events);

    const idx = save.customCards.findIndex((c) => c.id === copy.id);
    if (idx >= 0) {
      save.customCards[idx] = copy;
    } else {
      save.customCards.push(copy);
    }
    this.workingCard = copy;
    this.callbacks.onSaveChanged();
    return copy;
  }

  private addStudioEventAt(nx: number, ny: number): void {
    if (!this.workingCard) return;
    const id = `ev-${Date.now().toString(36)}-${this.workingCard.events.length}`;
    const t = this.playheadSec;
    const cnx = Math.max(-0.25, Math.min(1.25, nx));
    const cny = Math.max(-0.25, Math.min(1.25, ny));

    let ev: PatternEventDef;
    switch (this.selectedBrush) {
      case 'gravity_down':
      case 'gravity_up':
      case 'gravity_left':
      case 'gravity_right': {
        const dir = this.selectedBrush.replace('gravity_', '') as Direction4;
        ev = { id, timeSec: t, kind: 'gravity_slam', nx: 0.5, ny: 0.5, direction: dir };
        break;
      }
      case 'bone_white':
      case 'bone_blue':
      case 'bone_orange': {
        const bk = this.selectedBrush.replace('bone_', '') as 'white' | 'blue' | 'orange';
        ev = {
          id,
          timeSec: t,
          kind: 'bone_wall',
          nx: cnx,
          ny: cny,
          boneKind: bk,
          direction: cnx < 0.5 ? 'right' : 'left',
          size: bk === 'white' ? Math.max(0.24, Math.min(0.85, 1 - cny)) : 0.92,
          speed: 138,
        };
        break;
      }
      case 'bone_gap': {
        ev = {
          id,
          timeSec: t,
          kind: 'bone_gap_wave',
          nx: cnx < 0.5 ? 0 : 1,
          ny: cny,
          boneKind: 'white',
          direction: cnx < 0.5 ? 'right' : 'left',
          gapCenter: Math.max(0.22, Math.min(0.78, cny)),
          speed: 132,
        };
        break;
      }
      case 'platform': {
        ev = {
          id,
          timeSec: t,
          kind: 'platform',
          nx: Math.max(0.1, Math.min(0.8, cnx)),
          ny: Math.max(0.25, Math.min(0.85, cny)),
          direction: cnx < 0.5 ? 'right' : 'left',
          size: 46,
          speed: 68,
        };
        break;
      }
      case 'blaster': {
        const angleDeg = Math.round((Math.atan2(0.5 - cny, 0.5 - cnx) * 180) / Math.PI);
        ev = { id, timeSec: t, kind: 'blaster', nx: cnx, ny: cny, angleDeg, size: 1.05 };
        break;
      }
      case 'blaster_wheel': {
        ev = { id, timeSec: t, kind: 'blaster_wheel', nx: 0.5, ny: 0.5, size: 6, speed: 1 };
        break;
      }
      case 'box_wide': {
        ev = {
          id,
          timeSec: t,
          kind: 'box_morph',
          nx: 0.5,
          ny: 0.5,
          boxWidthScale: cnx > 0.5 ? 1.45 : 0.78,
          boxHeightScale: 1.0,
        };
        break;
      }
      case 'black_cut': {
        ev = { id, timeSec: t, kind: 'black_cut', nx: 0.5, ny: 0.5 };
        break;
      }
    }
    this.workingCard.events.push(ev);
  }

  private paintStudioPreviewCanvas(): void {
    const canvas = this.studioBackdrop.querySelector<HTMLCanvasElement>('#studio-box-canvas');
    if (!canvas || !this.workingCard) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#06070c';
    ctx.fillRect(0, 0, 320, 180);

    const bx = 72;
    const by = 34;
    const bw = 176;
    const bh = 112;

    // Rejilla táctica sutil dentro de la caja
    ctx.strokeStyle = 'rgba(245, 240, 230, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(bx + (bw * i) / 4, by);
      ctx.lineTo(bx + (bw * i) / 4, by + bh);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx, by + (bh * i) / 4);
      ctx.lineTo(bx + bw, by + (bh * i) / 4);
      ctx.stroke();
    }

    ctx.strokeStyle = '#f5f0e6';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);

    // Dibujar los eventos cercanos al segundo seleccionado en la línea de tiempo
    for (const ev of this.workingCard.events) {
      const near = Math.abs(ev.timeSec - this.playheadSec) <= 0.45;
      ctx.globalAlpha = near ? 1 : 0.28;
      const px = bx + ev.nx * bw;
      const py = by + ev.ny * bh;

      if (ev.kind === 'blaster') {
        const rad = ((ev.angleDeg ?? 90) * Math.PI) / 180;
        ctx.strokeStyle = '#3ee6ff';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(rad) * 140, py + Math.sin(rad) * 140);
        ctx.stroke();
        ctx.fillStyle = '#f5f0e6';
        ctx.fillRect(px - 5, py - 5, 10, 10);
      } else if (ev.kind === 'bone_gap_wave') {
        const gy = by + (ev.gapCenter ?? 0.5) * bh;
        ctx.fillStyle = '#f5f0e6';
        ctx.fillRect(px - 3, by + 2, 6, Math.max(2, gy - 16 - by));
        ctx.fillRect(px - 3, gy + 16, 6, Math.max(2, by + bh - (gy + 16)));
      } else if (ev.kind === 'bone_wall') {
        ctx.fillStyle =
          ev.boneKind === 'blue' ? '#38d9ff' : ev.boneKind === 'orange' ? '#ff9224' : '#f5f0e6';
        const h = (ev.size ?? 0.45) * bh;
        ctx.fillRect(px - 3, by + bh - h, 6, h);
      } else if (ev.kind === 'gravity_slam') {
        ctx.fillStyle = '#2a7bff';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        const arrow =
          ev.direction === 'up' ? '▲' : ev.direction === 'left' ? '◄' : ev.direction === 'right' ? '►' : '▼';
        ctx.fillText(`4D ${arrow}`, bx + bw * 0.5, by + bh * 0.5 + 4);
      } else if (ev.kind === 'platform') {
        ctx.fillStyle = '#56e37f';
        ctx.fillRect(px - 18, py - 2, 36, 5);
      } else {
        ctx.fillStyle = '#ffd54a';
        ctx.fillRect(px - 4, py - 4, 8, 8);
      }
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#a6a29a';
    ctx.font = '7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TOCA DENTRO (HUESOS/PLAT.) O FUERA (GASTER BLASTERS)', 160, 170);
  }

  // =========================================================================
  // 2. GALERÍA DE LAS 8 PUERTAS AU CON DIORAMA PIXEL ART VIVO A 60FPS
  // =========================================================================

  public openDoorsGallery(
    save: PersistentSaveData,
    initialAuId: AUId = 'last-breath',
    machineContextNote = '',
  ): void {
    this.closeAll();
    this.activeDoorId = initialAuId === 'lt-000' ? 'last-breath' : initialAuId;
    this.machineBannerText = machineContextNote;
    this.doorsBackdrop.classList.add('active');
    this.renderDoorsDOM(save);
    this.callbacks.onPlayDoorChord(auRegistry.get(this.activeDoorId).resonanceHz);
  }

  private renderDoorsDOM(save: PersistentSaveData): void {
    const doors = auRegistry.getDoorsOnly();
    const current = auRegistry.get(this.activeDoorId);
    const currentUnlocked = auRegistry.isDoorUnlocked(
      current.id,
      save.temporalTension,
      save.survivedLastBreath,
      save.sandbox.unlockAllDoors,
    );

    const listHTML = doors
      .map((d) => {
        const unlocked = auRegistry.isDoorUnlocked(
          d.id,
          save.temporalTension,
          save.survivedLastBreath,
          save.sandbox.unlockAllDoors,
        );
        return `
          <button
            type="button"
            class="ut-btn ${d.id === this.activeDoorId ? 'ut-btn-gold' : ''}"
            data-select-au="${d.id}"
            style="padding:7px 9px; min-height:38px; justify-content:space-between;"
          >
            <span style="font-size:0.62rem;">#${d.doorNumber} ${d.title.replace('UNDERTALE: ', '')}</span>
            <span style="font-family:var(--font-mono); font-size:0.58rem; color:${unlocked ? 'var(--accent-cyan)' : 'var(--ink-dim)'};">
              ${unlocked ? 'ACTIVA' : `${d.unlockTensionPct}%`}
            </span>
          </button>
        `;
      })
      .join('');

    this.doorsBackdrop.innerHTML = `
      <div class="window-panel" role="dialog" aria-label="Cámara de Resonancia — Las 8 Puertas AU">
        <header class="window-header">
          <h2>CÁMARA DE RESONANCIA // 8 PUERTAS DEL MULTIVERSO (TENSIÓN: ${Math.round(save.temporalTension)}%)</h2>
          <div style="display:flex; gap:6px;">
            <button id="doors-btn-open-studio" type="button" class="ut-chip">ESTUDIO CAJA</button>
            <button id="doors-btn-open-sandbox" type="button" class="ut-chip">SANDBOX</button>
            <button id="doors-btn-close" type="button" class="ut-chip">CERRAR &#10005;</button>
          </div>
        </header>

        <div class="window-body door-gallery-grid">
          <nav class="door-list" aria-label="Lista de Puertas AU">
            ${listHTML}
          </nav>

          <article class="door-detail-pane">
            ${
              this.machineBannerText
                ? `<div class="lore-copy-box" style="border-color:var(--accent-cyan); color:var(--accent-cyan);">${this.machineBannerText}</div>`
                : ''
            }
            <canvas id="door-diorama-canvas" width="320" height="180"></canvas>

            <div class="lore-copy-box">
              <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px; margin-bottom:5px;">
                <strong style="color:${current.accentPrimary};">PUERTA #${current.doorNumber} — ${current.title}</strong>
                <span style="color:var(--ink-muted);">Autor canon: ${current.originalCreator} // ${current.resonanceHz} Hz</span>
              </div>
              <p style="color:var(--accent-gold); margin-bottom:5px;">
                ${currentUnlocked ? `VISTAZO INTERIOR: ${current.dioramaSummary}` : `* [UMBRAL SELLADO — Requiere ${current.unlockTensionPct}% de Tensión Temporal en el Juicio o activar desbloqueo en Sandbox]`}
              </p>
              <p style="margin-bottom:6px;">${current.canonLoreDossier}</p>
              <p style="color:var(--accent-cyan);">${current.sansReflection}</p>
              <p style="margin-top:6px; color:var(--ink-muted); font-size:0.64rem;">
                CIMIENTOS LISTOS: ${current.plannedPhase} (Modo: ${current.primaryMode === 'classic-soul' ? 'Alma Clásica Undertale' : 'POV Monstruo 1ra Persona'}${current.secondaryMode ? ' + Dual' : ''})
              </p>
            </div>
          </article>
        </div>
      </div>
    `;

    this.doorsBackdrop.querySelector('#doors-btn-close')?.addEventListener('click', () => this.closeAll());
    this.doorsBackdrop.querySelector('#doors-btn-open-studio')?.addEventListener('click', () =>
      this.openPatternStudio(save),
    );
    this.doorsBackdrop.querySelector('#doors-btn-open-sandbox')?.addEventListener('click', () =>
      this.openSandboxLab(save),
    );

    this.doorsBackdrop.querySelectorAll<HTMLButtonElement>('[data-select-au]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeDoorId = btn.dataset.selectAu as AUId;
        this.machineBannerText = '';
        this.renderDoorsDOM(save);
        this.callbacks.onPlayDoorChord(auRegistry.get(this.activeDoorId).resonanceHz);
      });
    });
  }

  public tickAnimatedDioramaIfOpen(timeSec: number): void {
    if (!this.doorsBackdrop.classList.contains('active')) return;
    const canvas = this.doorsBackdrop.querySelector<HTMLCanvasElement>('#door-diorama-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderFullAUDoorDiorama(ctx, this.activeDoorId, timeSec);
  }

  // =========================================================================
  // 3. LABORATORIO SANDBOX LIBRE
  // =========================================================================

  public openSandboxLab(save: PersistentSaveData): void {
    this.closeAll();
    this.sandboxBackdrop.classList.add('active');
    this.renderSandboxDOM(save);
  }

  private renderSandboxDOM(save: PersistentSaveData): void {
    const sb = save.sandbox;
    this.sandboxBackdrop.innerHTML = `
      <div class="window-panel" role="dialog" aria-label="Laboratorio Sandbox de Sans">
        <header class="window-header">
          <h2>LABORATORIO SANDBOX // PARÁMETROS DE LA ANOMALÍA</h2>
          <div style="display:flex; gap:6px;">
            <button id="sb-btn-launch" type="button" class="ut-chip active">&#9654; INICIAR COMBATE SANDBOX</button>
            <button id="sb-btn-close" type="button" class="ut-chip">CERRAR &#10005;</button>
          </div>
        </header>

        <div class="window-body sandbox-form-grid">
          <div class="field-row">
            <label for="sb-hp"><span>HP MÁXIMO DE FRISK</span><strong id="sb-hp-val">${sb.friskMaxHp} HP</strong></label>
            <input id="sb-hp" type="range" min="20" max="300" step="4" value="${sb.friskMaxHp}" />
          </div>

          <div class="field-row">
            <label for="sb-lv"><span>LOVE (LV) DEL HUMANO</span><strong id="sb-lv-val">LV ${sb.friskLv}</strong></label>
            <input id="sb-lv" type="range" min="1" max="20" step="1" value="${sb.friskLv}" />
          </div>

          <div class="field-row">
            <label for="sb-ai"><span>EVOLUCIÓN INICIAL DE IA (FRISK → CHARA)</span><strong id="sb-ai-val">NIVEL ${sb.startingAiTier}</strong></label>
            <input id="sb-ai" type="range" min="0" max="5" step="1" value="${sb.startingAiTier}" />
          </div>

          <div class="field-row">
            <label for="sb-dur"><span>DURACIÓN BASE DEL TURNO</span><strong id="sb-dur-val">${sb.turnDurationSec.toFixed(1)}s</strong></label>
            <input id="sb-dur" type="range" min="4" max="12" step="0.5" value="${sb.turnDurationSec}" />
          </div>

          <div class="field-row">
            <label for="sb-phase">ESTADO FÍSICO INICIAL DE SANS</label>
            <select id="sb-phase">
              <option value="fresh" ${sb.startingFatigueMode === 'fresh' ? 'selected' : ''}>FRESCO (1 / 1 HP)</option>
              <option value="tired" ${sb.startingFatigueMode === 'tired' ? 'selected' : ''}>AGOTADO (ATAQUE ESPECIAL LISTO)</option>
              <option value="last-breath" ${sb.startingFatigueMode === 'last-breath' ? 'selected' : ''}>ÚLTIMO ALIENTO (0.0001 HP + HUESO PARRY)</option>
            </select>
          </div>

          <div class="field-row">
            <label>OPCIONES DE LABORATORIO Y PUERTAS AU</label>
            <div class="tool-grid">
              <button id="sb-toggle-stamina" type="button" class="ut-chip ${sb.infiniteStamina ? 'active' : ''}">
                ESTAMINA INFINITA: ${sb.infiniteStamina ? 'SÍ' : 'NO'}
              </button>
              <button id="sb-toggle-doors" type="button" class="ut-chip ${sb.unlockAllDoors ? 'active' : ''}">
                8 PUERTAS ABIERTAS: ${sb.unlockAllDoors ? 'SÍ' : 'NO'}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.sandboxBackdrop.querySelector('#sb-btn-close')?.addEventListener('click', () => this.closeAll());
    this.sandboxBackdrop.querySelector('#sb-btn-launch')?.addEventListener('click', () => {
      this.closeAll();
      this.callbacks.onLaunchSandboxBattle();
    });

    const bindRange = (id: string, onVal: (n: number) => void) => {
      const input = this.sandboxBackdrop.querySelector<HTMLInputElement>(`#${id}`);
      input?.addEventListener('input', () => {
        onVal(Number(input.value));
        this.callbacks.onSaveChanged();
      });
    };

    bindRange('sb-hp', (v) => {
      sb.friskMaxHp = v;
      const lbl = this.sandboxBackdrop.querySelector('#sb-hp-val');
      if (lbl) lbl.textContent = `${v} HP`;
    });
    bindRange('sb-lv', (v) => {
      sb.friskLv = v;
      const lbl = this.sandboxBackdrop.querySelector('#sb-lv-val');
      if (lbl) lbl.textContent = `LV ${v}`;
    });
    bindRange('sb-ai', (v) => {
      sb.startingAiTier = v;
      const lbl = this.sandboxBackdrop.querySelector('#sb-ai-val');
      if (lbl) lbl.textContent = `NIVEL ${v}`;
    });
    bindRange('sb-dur', (v) => {
      sb.turnDurationSec = v;
      const lbl = this.sandboxBackdrop.querySelector('#sb-dur-val');
      if (lbl) lbl.textContent = `${v.toFixed(1)}s`;
    });

    this.sandboxBackdrop.querySelector<HTMLSelectElement>('#sb-phase')?.addEventListener('change', (e) => {
      sb.startingFatigueMode = (e.target as HTMLSelectElement).value as typeof sb.startingFatigueMode;
      this.callbacks.onSaveChanged();
    });

    this.sandboxBackdrop.querySelector('#sb-toggle-stamina')?.addEventListener('click', () => {
      sb.infiniteStamina = !sb.infiniteStamina;
      this.callbacks.onSaveChanged();
      this.renderSandboxDOM(save);
    });

    this.sandboxBackdrop.querySelector('#sb-toggle-doors')?.addEventListener('click', () => {
      sb.unlockAllDoors = !sb.unlockAllDoors;
      this.callbacks.onSaveChanged();
      this.renderSandboxDOM(save);
    });
  }
}
