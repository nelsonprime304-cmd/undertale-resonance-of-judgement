import { STAGE_H, STAGE_W, type PersistentSaveData, type VisualStyleMode } from '../core/types';
import { auRegistry } from '../multiverse/registry';
import type { BattleState } from '../battle/types';
import { OVERWORLD_ROOMS } from '../overworld/overworldEngine';
import type { OverworldState } from '../overworld/types';
import { drawOverworldAUDoor } from './dioramaRenderer';
import {
  drawFirstPersonFrisk,
  drawFirstPersonSansHands,
  drawGasterBlasterPixel,
  drawOverworldSansSprite,
  drawRoundedPixelBone,
  drawSoulPixelHeart,
} from './pixelArt';

const MENU_LABELS = ['FIGHT', 'ACT', 'ITEM', 'MERCY'] as const;

export class MasterSceneRenderer {
  public renderTitleBackground(
    ctx: CanvasRenderingContext2D,
    style: VisualStyleMode,
    tensionPct: number,
    timeSec: number,
  ): void {
    this.drawFirstPersonCorridorBackdrop(ctx, style, timeSec, 0, 1, tensionPct >= 80, tensionPct);
  }

  public renderOverworld(
    ctx: CanvasRenderingContext2D,
    ow: OverworldState,
    save: PersistentSaveData,
    timeSec: number,
  ): void {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (ow.shortcutBlackoutTimer > 0) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      ctx.restore();
      return;
    }

    const room = OVERWORLD_ROOMS[ow.roomId];
    const camX = Math.round(ow.cameraX);
    const bw = save.visualStyle === 'classic-monochrome';

    if (room.id === 'corridor') {
      this.renderOverworldCorridorRoom(ctx, room.width, camX, bw, save.temporalTension, timeSec);
    } else if (room.id === 'workshop') {
      this.renderOverworldWorkshopRoom(ctx, room.width, camX, bw, save, timeSec);
    } else {
      this.renderOverworldResonanceHall(ctx, room.width, camX, save, timeSec);
    }

    // Dibujar entidades interactivas
    for (const item of room.interactables) {
      const sx = Math.round(item.bounds.x - camX);
      const sy = Math.round(item.bounds.y);
      if (sx + item.bounds.w < -40 || sx > STAGE_W + 40) continue;

      switch (item.visualKind) {
        case 'shortcut_door': {
          ctx.fillStyle = '#141926';
          ctx.fillRect(sx, sy, item.bounds.w, item.bounds.h);
          ctx.strokeStyle = '#3ee6ff';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx, sy, item.bounds.w, item.bounds.h);
          ctx.fillStyle = 'rgba(62, 230, 255, 0.16)';
          ctx.fillRect(sx + 6, sy + 6, item.bounds.w - 12, item.bounds.h - 10);
          break;
        }
        case 'save_star': {
          const pulse = Math.round(Math.sin(timeSec * 6) * 2);
          ctx.fillStyle = bw ? '#ffffff' : '#ffd54a';
          ctx.fillRect(sx + 10 - pulse, sy + 4, 8 + pulse * 2, 20);
          ctx.fillRect(sx + 4, sy + 10 - pulse, 20, 8 + pulse * 2);
          break;
        }
        case 'frisk_encounter': {
          drawFirstPersonFrisk(
            ctx,
            sx + item.bounds.w * 0.5,
            sy + item.bounds.h,
            {
              corridorDepth: 0.08,
              lateralOffset: 0,
              mentalTier: Math.min(5, save.highestResetReached),
              stanceTell: 'neutral',
              slashState: 'none',
              requiredDodge: 'left',
              hurtShakeTimer: 0,
            },
            save.visualStyle,
            timeSec,
          );
          break;
        }
        case 'au_door': {
          if (item.auId) {
            const unlocked = auRegistry.isDoorUnlocked(
              item.auId,
              save.temporalTension,
              save.survivedLastBreath,
              save.sandbox.unlockAllDoors,
            );
            drawOverworldAUDoor(
              ctx,
              item.auId,
              sx,
              sy,
              item.bounds.w,
              item.bounds.h,
              unlocked,
              timeSec,
            );
          }
          break;
        }
        default:
          break;
      }
    }

    // Sans caminable en 2D
    drawOverworldSansSprite(
      ctx,
      ow.sansPos.x - camX,
      ow.sansPos.y,
      ow.sansFacing,
      ow.walkAnimPhase,
      ow.inShadowColumn,
      save.visualStyle,
    );

    // Sombras de columnas en primer plano del Último Corredor (pasan sobre Sans fiel a Undertale)
    if (room.id === 'corridor') {
      ctx.fillStyle = 'rgba(4, 3, 5, 0.76)';
      for (let wx = 84; wx < room.width; wx += 220) {
        const sx = wx - camX;
        if (sx + 52 >= 0 && sx <= STAGE_W) {
          ctx.fillRect(sx, 0, 52, STAGE_H);
        }
      }
    }

    // Indicador flotante sobre el objeto interactivo cercano (siempre por encima de la cabeza de Sans)
    if (ow.nearbyInteractable && !ow.activeDialogue) {
      const it = ow.nearbyInteractable;
      const lx = Math.max(96, Math.min(STAGE_W - 96, it.bounds.x + it.bounds.w * 0.5 - camX));
      const ly = Math.max(34, Math.min(it.bounds.y - 18, ow.sansPos.y - 52));
      ctx.fillStyle = 'rgba(5, 6, 10, 0.94)';
      ctx.fillRect(lx - 92, ly - 13, 184, 18);
      ctx.strokeStyle = '#ffd54a';
      ctx.lineWidth = 1;
      ctx.strokeRect(lx - 92, ly - 13, 184, 18);
      ctx.fillStyle = '#ffd54a';
      ctx.font = '8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`[E / TOCAR] ${it.label.slice(0, 26)}`, lx, ly - 1);
    }

    // Caja de diálogo Undertale en Overworld
    if (ow.activeDialogue) {
      this.drawUndertaleDialogueBox(
        ctx,
        ow.activeDialogue.title,
        ow.activeDialogue.text.slice(0, ow.activeDialogue.visibleChars),
        '#f5f0e6',
      );
    }

    ctx.restore();
  }

  private renderOverworldCorridorRoom(
    ctx: CanvasRenderingContext2D,
    roomW: number,
    camX: number,
    bw: boolean,
    tension: number,
    timeSec: number,
  ): void {
    // Pared superior ámbar y suelo dorado con baldosas
    ctx.fillStyle = bw ? '#1b1b1b' : '#4a2e12';
    ctx.fillRect(0, 0, STAGE_W, 188);
    ctx.fillStyle = bw ? '#cfcfcf' : '#e09b34';
    ctx.fillRect(0, 188, STAGE_W, 172);

    // Baldosas del suelo
    ctx.strokeStyle = bw ? 'rgba(0,0,0,0.22)' : 'rgba(92, 48, 12, 0.35)';
    ctx.lineWidth = 1;
    for (let wx = 0; wx < roomW; wx += 44) {
      const sx = wx - camX;
      if (sx < -44 || sx > STAGE_W + 44) continue;
      ctx.beginPath();
      ctx.moveTo(sx, 188);
      ctx.lineTo(sx - 28, STAGE_H);
      ctx.stroke();
    }
    ctx.fillStyle = bw ? '#808080' : '#784718';
    ctx.fillRect(0, 184, STAGE_W, 5);

    // Vitrales altos del Delta Rune + rayos de luz volumétrica
    for (let wx = 175; wx < roomW - 140; wx += 220) {
      const sx = wx - camX;
      if (sx < -120 || sx > STAGE_W + 120) continue;
      ctx.fillStyle = bw ? '#f2f2f2' : '#ffe380';
      ctx.fillRect(sx, 36, 68, 118);
      ctx.fillStyle = bw ? '#555555' : '#b86c1e';
      ctx.fillRect(sx + 32, 36, 4, 118);
      ctx.fillRect(sx, 92, 68, 4);
      // Emblema Delta Rune superior
      ctx.fillRect(sx + 24, 48, 20, 12);

      // Rayo de luz proyectado al suelo
      ctx.fillStyle = bw ? 'rgba(255,255,255,0.12)' : 'rgba(255, 226, 120, 0.2)';
      ctx.beginPath();
      ctx.moveTo(sx, 154);
      ctx.lineTo(sx + 68, 154);
      ctx.lineTo(sx + 102, STAGE_H);
      ctx.lineTo(sx - 24, STAGE_H);
      ctx.closePath();
      ctx.fill();
    }

    // Motas de polvo / anomalías flotando si hay Tensión Temporal
    ctx.fillStyle = tension >= 50 ? '#3ee6ff' : '#fff3bd';
    for (let i = 0; i < 22; i++) {
      const px = ((i * 83 + Math.floor(timeSec * 14)) % STAGE_W);
      const py = 46 + ((i * 41 + Math.floor(timeSec * 9)) % 250);
      ctx.fillRect(px, py, 2, 2);
    }
  }

  private renderOverworldWorkshopRoom(
    ctx: CanvasRenderingContext2D,
    _roomW: number,
    camX: number,
    bw: boolean,
    save: PersistentSaveData,
    timeSec: number,
  ): void {
    // Sótano secreto de madera oscura y hormigón frío detrás de la casa en Snowdin
    ctx.fillStyle = '#0f121c';
    ctx.fillRect(0, 0, STAGE_W, 182);
    ctx.fillStyle = '#1b2030';
    ctx.fillRect(0, 182, STAGE_W, 178);
    ctx.fillStyle = '#2d354d';
    ctx.fillRect(0, 179, STAGE_W, 4);

    // Los 4 cajones canónicos y el estante con planos ilegibles arriba
    const benchX = 210 - camX;
    ctx.fillStyle = '#473325';
    ctx.fillRect(benchX, 146, 228, 46);
    for (let d = 0; d < 4; d++) {
      ctx.strokeStyle = '#1f150e';
      ctx.strokeRect(benchX + 4 + d * 55, 152, 50, 34);
      ctx.fillStyle = '#c8c2b6';
      ctx.fillRect(benchX + 24 + d * 55, 166, 10, 3);
    }
    // Planos azules con símbolos extraños sobre los cajones derechos
    ctx.fillStyle = bw ? '#dcdcdc' : '#23579e';
    ctx.fillRect(benchX + 126, 134, 92, 12);
    ctx.fillStyle = '#8ce8ff';
    ctx.fillRect(benchX + 132, 138, 76, 2);

    // Umbral hacia la Cámara de Resonancia (pared norte)
    const archX = 488 - camX;
    ctx.fillStyle = '#06070c';
    ctx.fillRect(archX, 98, 88, 86);
    ctx.strokeStyle = save.survivedLastBreath || save.temporalTension >= 20 ? '#3ee6ff' : '#4a5268';
    ctx.lineWidth = 2;
    ctx.strokeRect(archX, 98, 88, 86);

    // La Máquina Extraña cubierta por una sábana blanca (esquina inferior derecha)
    const mx = 646 - camX;
    const my = 152;
    const shake = save.temporalTension >= 35 ? Math.round(Math.sin(timeSec * 24) * 1.5) : 0;

    // Chasis metálico y bobinas asomando bajo la sábana
    ctx.fillStyle = '#262c3d';
    ctx.fillRect(mx + 10 + shake, my + 32, 92, 54);
    ctx.fillStyle = '#3ee6ff';
    ctx.fillRect(mx + 24 + shake, my + 62, 18, 8);
    ctx.fillRect(mx + 70 + shake, my + 60, 14, 10);

    // Sábana blanca cubriéndola (parcialmente retirada si ya ocurrió Último Aliento)
    ctx.fillStyle = '#e8e3d8';
    const veilW = save.survivedLastBreath ? 54 : 98;
    ctx.fillRect(mx + 6 + shake, my + 8, veilW, 64);
    ctx.fillStyle = '#c2bcb0';
    ctx.fillRect(mx + 14 + shake, my + 24, veilW - 16, 44);

    if (save.temporalTension > 0 || save.survivedLastBreath) {
      ctx.fillStyle = '#3ee6ff';
      const sparkY = my + 18 + (Math.floor(timeSec * 20) % 40);
      ctx.fillRect(mx + 68, sparkY, 4, 4);
    }
  }

  private renderOverworldResonanceHall(
    ctx: CanvasRenderingContext2D,
    roomW: number,
    camX: number,
    save: PersistentSaveData,
    timeSec: number,
  ): void {
    ctx.fillStyle = '#06070d';
    ctx.fillRect(0, 0, STAGE_W, 194);
    ctx.fillStyle = '#0d101c';
    ctx.fillRect(0, 194, STAGE_W, 166);

    // Líneas de circuito resonante conectando las 8 puertas en el suelo
    ctx.fillStyle = save.survivedLastBreath ? 'rgba(62, 230, 255, 0.35)' : 'rgba(62, 230, 255, 0.16)';
    ctx.fillRect(0, 202, STAGE_W, 2);

    for (let wx = 180; wx < roomW - 100; wx += 210) {
      const sx = wx + 34 - camX;
      if (sx < -40 || sx > STAGE_W + 40) continue;
      ctx.fillRect(sx - 1, 194, 2, 14 + Math.round(Math.sin(timeSec * 4 + wx) * 3));
    }
  }

  /**
   * Renderiza la Batalla POV de Sans en PRIMERA PERSONA (`640x360`):
   * 1. Corredor del Juicio en perspectiva profunda a 1 punto de fuga.
   * 2. Frisk/Chara acercándose de frente (y lanzando cuchilladas hacia la lente).
   * 3. Caja deformable diegética + Alma 4D + huesos + plataformas + Gaster Blasters.
   * 4. Barra inferior de Frisk (`FIGHT / ACT / ITEM / MERCY`) saboteable + barra HP/KR.
   * 5. Manos esqueléticas de Sans animadas cuadro a cuadro en primer plano.
   */
  public renderBattle(
    ctx: CanvasRenderingContext2D,
    state: BattleState,
    style: VisualStyleMode,
    timeSec: number,
  ): void {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Corte en negro ("Atajo")
    if (state.blackoutCutTimer > 0) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      ctx.restore();
      return;
    }

    let shakeX = 0;
    let shakeY = 0;
    if (state.screenShakeTimer > 0) {
      shakeX = Math.round((Math.sin(timeSec * 90) * state.screenShakePower));
      shakeY = Math.round((Math.cos(timeSec * 78) * state.screenShakePower));
    }
    ctx.translate(shakeX, shakeY);

    // 1. Fondo en perspectiva de primera persona del Último Corredor
    this.drawFirstPersonCorridorBackdrop(
      ctx,
      style,
      timeSec,
      state.cameraDodgeShiftX,
      state.cameraDodgeZoom,
      state.isLastBreathActive,
      state.temporalTension,
    );

    // 2. Frisk / Chara de frente en profundidad
    const vpX = STAGE_W * 0.5 + state.cameraDodgeShiftX * 0.7;
    const friskFootY = 148 + state.friskVisual.corridorDepth * 116;
    drawFirstPersonFrisk(ctx, vpX, friskFootY, state.friskVisual, style, timeSec);

    // Si Frisk está en menú o nosotros atacamos, mostrar la Caja y su HUD de botones
    if (state.phase !== 'frisk_lunge') {
      this.drawFriskStatusAndMenuBar(ctx, state, style);
      this.drawBattleBoxAndProjectiles(ctx, state, style, timeSec);
    } else if (state.lunge) {
      // Aviso diegético de dirección durante la embestida con cuchillo en 1ra persona
      this.drawFirstPersonLungeTelegraph(ctx, state);
    }

    // 3. Manos esqueléticas de Sans en primer plano
    drawFirstPersonSansHands(
      ctx,
      state.leftHand,
      state.rightHand,
      style,
      timeSec,
      state.cameraDodgeShiftX,
    );

    // 4. Desgarro rojo del Cuchillo Real cruzando toda la cámara al cortar
    if (state.slashTrailFlashTimer > 0) {
      ctx.save();
      ctx.translate(STAGE_W * 0.5, STAGE_H * 0.5);
      ctx.rotate(state.slashTrailAngle);
      ctx.fillStyle = '#ff1c32';
      ctx.fillRect(-260, -7, 520, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-260, -2, 520, 4);
      ctx.restore();
    }

    // 5. Viñeta de párpados cerrándose en el Ataque Especial (sueño)
    if (state.phase === 'special_sleep') {
      const lid = Math.min(118, Math.round(state.phaseTimer * 52));
      ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
      ctx.fillRect(0, 0, STAGE_W, lid);
      ctx.fillRect(0, STAGE_H - lid, STAGE_W, lid);
      ctx.fillStyle = '#f5f0e6';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Z z z . . .', STAGE_W * 0.5, 58);
    }

    // 6. Lectura diegética *Ojo de Sans* y Diálogo de combate
    if (state.dialogue) {
      const col =
        state.dialogue.speaker === 'chara'
          ? '#ff3b4e'
          : state.dialogue.speaker === 'gaster'
            ? '#3ee6ff'
            : '#f5f0e6';
      this.drawCompactBattleSpeech(
        ctx,
        state.dialogue.text.slice(0, state.dialogue.visibleChars),
        col,
      );
    } else if (state.sansEyeNote && state.phase === 'player_attack') {
      const eyeLines = this.wrapWords(ctx, state.sansEyeNote, 476, '8px monospace', 2);
      const boxH = eyeLines.length > 1 ? 26 : 16;
      ctx.fillStyle = 'rgba(5, 6, 11, 0.9)';
      ctx.fillRect(72, 28, 496, boxH);
      ctx.strokeStyle = 'rgba(62, 230, 255, 0.42)';
      ctx.lineWidth = 1;
      ctx.strokeRect(72, 28, 496, boxH);
      ctx.fillStyle = '#a9dce8';
      ctx.font = '8px monospace';
      ctx.textAlign = 'center';
      eyeLines.forEach((ln, idx) => {
        ctx.fillText(ln, STAGE_W * 0.5, 39 + idx * 10);
      });
    }

    // 7. Popups flotantes
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    for (const p of state.popups) {
      ctx.fillStyle = '#05060a';
      ctx.fillText(p.text, Math.round(p.x) + 1, Math.round(p.y) + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
    }

    ctx.restore();
  }

  private drawFirstPersonCorridorBackdrop(
    ctx: CanvasRenderingContext2D,
    style: VisualStyleMode,
    timeSec: number,
    shiftX: number,
    _zoom: number,
    lastBreathVoid: boolean,
    tensionPct: number,
  ): void {
    const bw = style === 'classic-monochrome';
    const vpX = Math.round(STAGE_W * 0.5 + shiftX * 0.55);
    const vpY = 128;

    // Techo abovedado y paredes laterales en perspectiva
    ctx.fillStyle = bw ? '#080808' : lastBreathVoid ? '#090b14' : '#261608';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    // Suelo trapezoidal dorado convergiendo hacia el punto de fuga
    ctx.fillStyle = bw ? '#bebebe' : lastBreathVoid ? '#1b263b' : '#d6902b';
    ctx.beginPath();
    ctx.moveTo(vpX - 44, vpY + 14);
    ctx.lineTo(vpX + 44, vpY + 14);
    ctx.lineTo(STAGE_W + 90, STAGE_H);
    ctx.lineTo(-90, STAGE_H);
    ctx.closePath();
    ctx.fill();

    // Líneas de fuga de baldosas del suelo
    ctx.strokeStyle = bw ? 'rgba(0,0,0,0.35)' : 'rgba(54, 26, 6, 0.42)';
    ctx.lineWidth = 1;
    for (let r = -5; r <= 5; r++) {
      ctx.beginPath();
      ctx.moveTo(vpX + r * 8, vpY + 14);
      ctx.lineTo(vpX + r * 78, STAGE_H);
      ctx.stroke();
    }
    for (let d = 1; d <= 7; d++) {
      const y = vpY + 14 + Math.pow(d / 7, 1.85) * (STAGE_H - vpY - 14);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(STAGE_W, y);
      ctx.stroke();
    }

    // Columnata en perspectiva (izquierda y derecha) + vitrales proyectando luz
    const depths = [0.16, 0.36, 0.62, 0.92];
    for (const dp of depths) {
      const spread = 46 + dp * 255;
      const colW = Math.round(8 + dp * 28);
      const topY = Math.round(vpY - 26 - dp * 112);
      const botY = Math.round(vpY + 16 + dp * 204);

      // Vitrales luminosos a la izquierda y rayos volumétricos
      const winX = Math.round(vpX - spread - colW * 0.4);
      ctx.fillStyle = bw
        ? 'rgba(255,255,255,0.22)'
        : lastBreathVoid
          ? 'rgba(62, 230, 255, 0.16)'
          : 'rgba(255, 224, 118, 0.22)';
      ctx.beginPath();
      ctx.moveTo(winX, topY + 14);
      ctx.lineTo(winX + colW, topY + 18);
      ctx.lineTo(vpX + dp * 140, botY);
      ctx.lineTo(vpX - spread * 0.6, botY);
      ctx.closePath();
      ctx.fill();

      // Pilares oscuros a ambos lados
      ctx.fillStyle = bw ? '#141414' : lastBreathVoid ? '#080b12' : '#1c0f06';
      ctx.fillRect(Math.round(vpX - spread - colW), topY, colW, botY - topY);
      ctx.fillRect(Math.round(vpX + spread), topY, colW, botY - topY);
    }

    // Grietas dimensionales en Último Aliento o alta Tensión Temporal
    if (lastBreathVoid || tensionPct >= 65) {
      ctx.strokeStyle = lastBreathVoid ? '#3ee6ff' : 'rgba(62, 230, 255, 0.45)';
      ctx.lineWidth = lastBreathVoid ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(vpX - 18, 12);
      ctx.lineTo(vpX - 4, 48 + Math.sin(timeSec * 9) * 2);
      ctx.lineTo(vpX + 14, 82);
      ctx.lineTo(vpX + 3, 118);
      ctx.stroke();
    }
  }

  private drawBattleBoxAndProjectiles(
    ctx: CanvasRenderingContext2D,
    state: BattleState,
    style: VisualStyleMode,
    timeSec: number,
  ): void {
    const box = state.box;
    const rx = Math.round(box.x);
    const ry = Math.round(box.y);
    const rw = Math.round(box.w);
    const rh = Math.round(box.h);

    ctx.fillStyle = 'rgba(3, 4, 7, 0.9)';
    ctx.fillRect(rx, ry, rw, rh);

    // Indicador sutil de cuál pared tiene la Gravedad 4D activa si el Alma es Azul
    if (state.soul.mode === 'blue') {
      ctx.fillStyle = 'rgba(42, 123, 255, 0.28)';
      if (state.soul.gravityDir === 'down') ctx.fillRect(rx + 2, ry + rh - 5, rw - 4, 3);
      else if (state.soul.gravityDir === 'up') ctx.fillRect(rx + 2, ry + 2, rw - 4, 3);
      else if (state.soul.gravityDir === 'left') ctx.fillRect(rx + 2, ry + 2, 3, rh - 4);
      else ctx.fillRect(rx + rw - 5, ry + 2, 3, rh - 4);
    }

    // Borde de hueso clásico de la Caja + tiradores discretos en las esquinas para deformación táctil
    ctx.strokeStyle = '#f5f0e6';
    ctx.lineWidth = 3;
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.fillStyle = '#3ee6ff';
    ctx.fillRect(rx - 2, ry + rh * 0.5 - 5, 3, 10);
    ctx.fillRect(rx + rw - 1, ry + rh * 0.5 - 5, 3, 10);

    // Recorte interior para huesos y plataformas
    ctx.save();
    ctx.beginPath();
    ctx.rect(rx + 2, ry + 2, rw - 4, rh - 4);
    ctx.clip();

    for (const plat of state.platforms) {
      ctx.fillStyle = '#56e37f';
      ctx.fillRect(Math.round(plat.x), Math.round(plat.y), Math.round(plat.w), Math.round(plat.h));
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(Math.round(plat.x), Math.round(plat.y), Math.round(plat.w), 2);
    }

    for (const b of state.bones) {
      if (b.warmupTimer > 0) {
        ctx.strokeStyle = '#ff293b';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h));
      } else {
        drawRoundedPixelBone(ctx, b.x, b.y, b.w, b.h, b.kind, style);
      }
    }

    if (state.phase === 'player_attack' || state.phase === 'dunked_on') {
      drawSoulPixelHeart(
        ctx,
        state.soul.x,
        state.soul.y,
        state.soul.mode,
        state.soul.gravityDir,
        state.soul.hitFlashTimer > 0,
      );
    }
    ctx.restore();

    // Línea guía cuando el jugador arrastra el dedo fuera de la caja para apuntar un Gaster Blaster
    if (state.blasterAimPreview) {
      const { spawn, target } = state.blasterAimPreview;
      ctx.strokeStyle = 'rgba(62, 230, 255, 0.72)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(spawn.x, spawn.y);
      ctx.lineTo(target.x, target.y);
      ctx.stroke();
      ctx.setLineDash([]);
      drawGasterBlasterPixel(
        ctx,
        spawn.x,
        spawn.y,
        Math.atan2(target.y - spawn.y, target.x - spawn.x),
        1,
        false,
        0.5,
      );
    }

    // Gaster Blasters activos y sus haces láser
    for (const gb of state.blasters) {
      if (gb.state === 'charge') {
        const ratio = gb.timer / Math.max(0.1, gb.chargeDuration);
        ctx.strokeStyle = 'rgba(255, 45, 62, 0.48)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gb.x, gb.y);
        ctx.lineTo(gb.x + Math.cos(gb.angleRad) * 620, gb.y + Math.sin(gb.angleRad) * 620);
        ctx.stroke();
        drawGasterBlasterPixel(ctx, gb.x, gb.y, gb.angleRad, gb.scale, false, ratio);
      } else {
        const fadeScale = gb.state === 'fade' ? Math.max(0.15, 1 - gb.timer / 0.22) : 1;
        const bwBeam = Math.max(2, gb.beamWidth * fadeScale * (1 + Math.sin(timeSec * 60) * 0.08));
        ctx.save();
        ctx.translate(gb.x, gb.y);
        ctx.rotate(gb.angleRad);
        ctx.fillStyle = 'rgba(62, 230, 255, 0.38)';
        ctx.fillRect(10, -bwBeam * 0.75, 680, bwBeam * 1.5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(10, -bwBeam * 0.45, 680, bwBeam * 0.9);
        ctx.restore();
        drawGasterBlasterPixel(ctx, gb.x, gb.y, gb.angleRad, gb.scale, true, 1);
      }
    }
  }

  private drawFriskStatusAndMenuBar(
    ctx: CanvasRenderingContext2D,
    state: BattleState,
    _style: VisualStyleMode,
  ): void {
    // Barra canónica de Frisk con HP amarillo + veneno KARMA (KR) magenta
    const barY = 289;
    ctx.fillStyle = 'rgba(5, 6, 10, 0.86)';
    ctx.fillRect(156, barY - 8, 328, 36);

    ctx.fillStyle = '#f5f0e6';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`FRISK  LV ${state.friskLv}`, 164, barY + 1);

    const hpBarX = 248;
    const hpBarW = 128;
    ctx.fillStyle = '#7a161e';
    ctx.fillRect(hpBarX, barY - 6, hpBarW, 9);

    const totalRatio = Math.max(0, state.friskHp / Math.max(1, state.friskMaxHp));
    const krPoints = Math.min(state.friskHp - 1, Math.round(state.friskKr));
    const cleanHpRatio = Math.max(0, (state.friskHp - Math.max(0, krPoints)) / Math.max(1, state.friskMaxHp));

    ctx.fillStyle = '#ffd54a';
    ctx.fillRect(hpBarX, barY - 6, Math.round(hpBarW * cleanHpRatio), 9);
    if (krPoints > 0) {
      ctx.fillStyle = '#d842f5';
      const startKr = Math.round(hpBarW * cleanHpRatio);
      const totalW = Math.round(hpBarW * totalRatio);
      ctx.fillRect(hpBarX + startKr, barY - 6, Math.max(2, totalW - startKr), 9);
    }

    ctx.fillStyle = krPoints > 0 ? '#d842f5' : '#f5f0e6';
    ctx.fillText(`KR ${Math.max(0, Math.round(state.friskHp))}/${state.friskMaxHp}`, hpBarX + hpBarW + 8, barY + 1);

    // 4 Botones de Frisk (FIGHT / ACT / ITEM / MERCY) que Sans puede sabotear con huesos
    for (let i = 0; i < 4; i++) {
      const bx = 164 + i * 80;
      const by = barY + 7;
      const active = state.phase === 'frisk_menu' && state.friskMenuCursor === i;
      const trapped = state.menuTraps.some((t) => t.slot === i);

      ctx.fillStyle = '#07080d';
      ctx.fillRect(bx, by, 72, 16);
      ctx.strokeStyle = active ? '#ffd54a' : '#e58a24';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, 72, 16);

      ctx.fillStyle = active ? '#ffd54a' : '#e58a24';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(MENU_LABELS[i], bx + 38, by + 11);

      if (active) {
        drawSoulPixelHeart(ctx, bx + 10, by + 8, 'red', 'down', false);
      }

      if (trapped) {
        // Huesos de sabotaje de Sans atravesando el botón del menú de Frisk
        drawRoundedPixelBone(ctx, bx + 6, by - 3, 6, 22, 'white', 'golden-corridor');
        drawRoundedPixelBone(ctx, bx + 58, by - 3, 6, 22, 'white', 'golden-corridor');
      }
    }
  }

  private drawFirstPersonLungeTelegraph(ctx: CanvasRenderingContext2D, state: BattleState): void {
    const req = state.friskVisual.requiredDodge;
    ctx.fillStyle = 'rgba(5, 6, 10, 0.88)';
    ctx.fillRect(STAGE_W * 0.5 - 148, 34, 296, 24);
    ctx.strokeStyle = '#ff293b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(STAGE_W * 0.5 - 148, 34, 296, 24);

    const hint =
      req === 'left'
        ? '¡TAJO POR TU DERECHA! -> ESQUIVA A LA IZQUIERDA'
        : req === 'right'
          ? '¡TAJO POR TU IZQUIERDA! -> ESQUIVA A LA DERECHA'
          : '¡ESTOCADA FRONTAL! -> ESQUIVA ATRÁS / ATAJO';
    ctx.fillStyle = '#ffd54a';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(hint, STAGE_W * 0.5, 49);
  }

  private wrapWords(
    ctx: CanvasRenderingContext2D,
    text: string,
    maxPx: number,
    font: string,
    maxLines: number,
  ): string[] {
    ctx.font = font;
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];
    const lines: string[] = [];
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxPx) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
        if (lines.length >= maxLines) break;
      }
    }
    if (lines.length < maxLines && current) {
      lines.push(current);
    }
    return lines;
  }

  private drawCompactBattleSpeech(ctx: CanvasRenderingContext2D, text: string, color: string): void {
    const lines = this.wrapWords(ctx, text, 436, '8px monospace', 3);
    const h = Math.max(36, 16 + lines.length * 11);
    ctx.fillStyle = 'rgba(6, 7, 11, 0.95)';
    ctx.fillRect(92, 26, 456, h);
    ctx.strokeStyle = '#f5f0e6';
    ctx.lineWidth = 2;
    ctx.strokeRect(92, 26, 456, h);

    ctx.fillStyle = color;
    ctx.font = '8px monospace';
    ctx.textAlign = 'left';
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, 102, 39 + idx * 11);
    });
  }

  private drawUndertaleDialogueBox(
    ctx: CanvasRenderingContext2D,
    title: string,
    body: string,
    color: string,
  ): void {
    const x = 56;
    const y = 242;
    const w = STAGE_W - 112;
    const h = 98;
    ctx.fillStyle = '#040508';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#f5f0e6';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = '#ffd54a';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 14, y + 18);

    ctx.fillStyle = color;
    ctx.font = '9px monospace';
    const words = body.split(' ');
    let line = '';
    let row = 0;
    for (const word of words) {
      if ((line + ' ' + word).length > 68) {
        ctx.fillText(line.trim(), x + 14, y + 36 + row * 15);
        line = word;
        row++;
        if (row >= 4) break;
      } else {
        line += ' ' + word;
      }
    }
    if (line.trim() && row < 4) {
      ctx.fillText(line.trim(), x + 14, y + 36 + row * 15);
    }
  }
}
