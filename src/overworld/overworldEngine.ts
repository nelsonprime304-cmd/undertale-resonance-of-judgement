import { STAGE_W, type AUId, type PersistentSaveData, type Rect, type Vec2 } from '../core/types';
import { WORKSHOP_INSPECTION_TEXTS } from '../lore/dialogues.es';
import { AU_MANIFESTS } from '../multiverse/registry';
import type {
  OverworldInteractable,
  OverworldRoomDef,
  OverworldRoomId,
  OverworldState,
} from './types';

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function buildResonanceDoors(): OverworldInteractable[] {
  const doors = AU_MANIFESTS.filter((m) => m.id !== 'lt-000');
  return doors.map((manifest, index) => {
    const x = 180 + index * 210;
    return {
      id: `door-${manifest.id}`,
      label: `PUERTA ${manifest.doorNumber}: ${manifest.title}`,
      bounds: { x, y: 88, w: 68, h: 108 },
      solid: true,
      visualKind: 'au_door',
      auId: manifest.id,
      action: { kind: 'inspect_au_door', auId: manifest.id },
    };
  });
}

export const OVERWORLD_ROOMS: Record<OverworldRoomId, OverworldRoomDef> = {
  corridor: {
    id: 'corridor',
    title: 'ÚLTIMO CORREDOR // INSTANCIA #000',
    width: 1520,
    height: 360,
    walkBounds: { x: 48, y: 188, w: 1420, h: 118 },
    obstacles: [],
    interactables: [
      {
        id: 'corridor-shortcut-west',
        label: 'ATAJO AL TALLER SECRETO',
        bounds: { x: 54, y: 116, w: 58, h: 86 },
        solid: true,
        visualKind: 'shortcut_door',
        action: {
          kind: 'room_shortcut',
          targetRoom: 'workshop',
          spawnX: 140,
          spawnY: 256,
          label: 'TALLER SECRETO (SNOWDIN)',
        },
      },
      {
        id: 'corridor-save-star',
        label: 'PUNTO DE GUARDADO AJENO',
        bounds: { x: 350, y: 220, w: 28, h: 28 },
        solid: false,
        visualKind: 'save_star',
        action: {
          kind: 'dialogue',
          title: 'ESTRELLA DE DETERMINACIÓN',
          text: '* (La estrella amarilla parpadea con calor residual. No es tu archivo SAVE... pero sientes exactamente cuántas veces rebobinaron este pasillo.)',
        },
      },
      {
        id: 'corridor-delta-window',
        label: 'VITRAL DEL DELTA RUNE',
        bounds: { x: 740, y: 92, w: 88, h: 102 },
        solid: false,
        visualKind: 'stained_window',
        action: {
          kind: 'dialogue',
          title: 'VITRAL DEL JUICIO',
          text: '* (Afuera cantan los pájaros. En el reflejo del cristal ámbar te parece ver una grieta fina que aún no estaba ahí hace diez minutos.)',
        },
      },
      {
        id: 'corridor-frisk-trigger',
        label: 'ENFRENTAR A FRISK (LV 19)',
        bounds: { x: 1250, y: 204, w: 52, h: 66 },
        solid: true,
        visualKind: 'frisk_encounter',
        action: { kind: 'start_judgement' },
      },
    ],
  },

  workshop: {
    id: 'workshop',
    title: 'TALLER SECRETO DE SANS // TRAS LA CASA EN SNOWDIN',
    width: 860,
    height: 360,
    walkBounds: { x: 58, y: 182, w: 744, h: 124 },
    obstacles: [],
    interactables: [
      {
        id: 'workshop-exit-corridor',
        label: 'ATAJO AL ÚLTIMO CORREDOR',
        bounds: { x: 76, y: 122, w: 58, h: 82 },
        solid: true,
        visualKind: 'shortcut_door',
        action: {
          kind: 'room_shortcut',
          targetRoom: 'corridor',
          spawnX: 165,
          spawnY: 242,
          label: 'ÚLTIMO CORREDOR',
        },
      },
      {
        id: 'workshop-drawer-album',
        label: 'CAJÓN 1: ÁLBUM & "NO LO OLVIDES"',
        bounds: { x: 210, y: 146, w: 56, h: 48 },
        solid: true,
        visualKind: 'drawer_album',
        action: {
          kind: 'dialogue',
          title: 'ÁLBUM DE FOTOS',
          text: WORKSHOP_INSPECTION_TEXTS.drawerPhotoAlbum,
        },
      },
      {
        id: 'workshop-drawer-badge',
        label: 'CAJÓN 2: INSIGNIA PLATEADA',
        bounds: { x: 274, y: 146, w: 52, h: 48 },
        solid: true,
        visualKind: 'drawer_badge',
        action: {
          kind: 'dialogue',
          title: 'INSIGNIA MISTERIOSA',
          text: WORKSHOP_INSPECTION_TEXTS.drawerBadge,
        },
      },
      {
        id: 'workshop-blueprints',
        label: 'PLANOS EN SÍMBOLOS ILEGIBLES',
        bounds: { x: 338, y: 142, w: 98, h: 52 },
        solid: true,
        visualKind: 'blueprints_table',
        action: {
          kind: 'dialogue',
          title: 'PLANOS DE LA MÁQUINA',
          text: WORKSHOP_INSPECTION_TEXTS.drawerBlueprints,
        },
      },
      {
        id: 'workshop-resonance-arch',
        label: 'CÁMARA DE RESONANCIA (8 PUERTAS AU)',
        bounds: { x: 488, y: 98, w: 88, h: 98 },
        solid: true,
        visualKind: 'breach_arch',
        action: {
          kind: 'room_shortcut',
          targetRoom: 'resonance-hall',
          spawnX: 112,
          spawnY: 246,
          label: 'CÁMARA DE RESONANCIA',
        },
      },
      {
        id: 'workshop-veiled-machine',
        label: 'MÁQUINA EXTRAÑA (ESTUDIO & SANDBOX)',
        bounds: { x: 646, y: 162, w: 112, h: 92 },
        solid: true,
        visualKind: 'veiled_machine',
        action: { kind: 'inspect_machine' },
      },
    ],
  },

  'resonance-hall': {
    id: 'resonance-hall',
    title: 'CÁMARA DE RESONANCIA // UMBRALES DEL MULTIVERSO',
    width: 1960,
    height: 360,
    walkBounds: { x: 48, y: 188, w: 1864, h: 120 },
    obstacles: [],
    interactables: [
      {
        id: 'resonance-back-workshop',
        label: 'VOLVER AL TALLER SECRETO',
        bounds: { x: 58, y: 116, w: 58, h: 84 },
        solid: true,
        visualKind: 'shortcut_door',
        action: {
          kind: 'room_shortcut',
          targetRoom: 'workshop',
          spawnX: 530,
          spawnY: 232,
          label: 'TALLER SECRETO',
        },
      },
      ...buildResonanceDoors(),
    ],
  },
};

export interface OverworldCallbacks {
  onStartJudgement: () => void;
  onInspectMachine: (machineLoreText: string) => void;
  onInspectAUDoor: (auId: AUId) => void;
  onSfx: (id: 'step' | 'shortcut' | 'dialogue_tick' | 'door_hum') => void;
}

export class Overworld2DEngine {
  public state: OverworldState;
  private readonly callbacks: OverworldCallbacks;
  private stepSoundAccum = 0;

  constructor(callbacks: OverworldCallbacks, initialRoom: OverworldRoomId = 'corridor') {
    this.callbacks = callbacks;
    this.state = {
      roomId: initialRoom,
      sansPos: initialRoom === 'corridor' ? { x: 220, y: 244 } : { x: 180, y: 244 },
      sansFacing: 'right',
      walkAnimPhase: 0,
      isMoving: false,
      cameraX: 0,
      inShadowColumn: false,
      moveTarget: null,
      shortcutBlackoutTimer: 0,
      pendingRoomTransfer: null,
      nearbyInteractable: null,
      activeDialogue: null,
    };
    this.updateCameraAndProximity();
  }

  public getRoom(): OverworldRoomDef {
    return OVERWORLD_ROOMS[this.state.roomId];
  }

  public jumpToRoom(roomId: OverworldRoomId, spawnX?: number, spawnY = 244): void {
    const room = OVERWORLD_ROOMS[roomId];
    this.state.roomId = roomId;
    this.state.sansPos = {
      x: spawnX ?? Math.min(220, room.walkBounds.x + 120),
      y: spawnY,
    };
    this.state.moveTarget = null;
    this.state.activeDialogue = null;
    this.updateCameraAndProximity();
  }

  public setTapDestination(stagePos: Vec2): void {
    if (this.state.activeDialogue) {
      this.advanceOrCloseDialogue();
      return;
    }
    const worldX = stagePos.x + this.state.cameraX;
    const worldY = stagePos.y;
    const room = this.getRoom();

    // Si tocó directamente sobre un interactuable cercano o visible, caminar hacia él
    for (const item of room.interactables) {
      const hitPad: Rect = {
        x: item.bounds.x - 10,
        y: item.bounds.y - 10,
        w: item.bounds.w + 20,
        h: item.bounds.h + 24,
      };
      if (
        worldX >= hitPad.x &&
        worldX <= hitPad.x + hitPad.w &&
        worldY >= hitPad.y &&
        worldY <= hitPad.y + hitPad.h
      ) {
        const dist = Math.hypot(
          item.bounds.x + item.bounds.w * 0.5 - this.state.sansPos.x,
          Math.max(room.walkBounds.y + 8, item.bounds.y + item.bounds.h + 12) - this.state.sansPos.y,
        );
        if (dist <= 64) {
          this.state.nearbyInteractable = item;
          return;
        }
        this.state.moveTarget = {
          x: item.bounds.x + item.bounds.w * 0.5,
          y: Math.max(room.walkBounds.y + 10, item.bounds.y + item.bounds.h + 14),
        };
        return;
      }
    }

    this.state.moveTarget = {
      x: Math.max(room.walkBounds.x + 12, Math.min(room.walkBounds.x + room.walkBounds.w - 12, worldX)),
      y: Math.max(room.walkBounds.y + 10, Math.min(room.walkBounds.y + room.walkBounds.h - 10, worldY)),
    };
  }

  public triggerDashShortcut(): void {
    if (this.state.shortcutBlackoutTimer > 0) return;
    this.state.activeDialogue = null;
    this.state.moveTarget = null;
    const room = this.getRoom();
    const step = 190;
    let nx = this.state.sansPos.x;
    let ny = this.state.sansPos.y;
    if (this.state.sansFacing === 'right') nx += step;
    else if (this.state.sansFacing === 'left') nx -= step;
    else if (this.state.sansFacing === 'up') ny -= 48;
    else ny += 48;

    nx = Math.max(room.walkBounds.x + 16, Math.min(room.walkBounds.x + room.walkBounds.w - 16, nx));
    ny = Math.max(room.walkBounds.y + 12, Math.min(room.walkBounds.y + room.walkBounds.h - 12, ny));

    this.state.shortcutBlackoutTimer = 0.18;
    this.state.sansPos = { x: nx, y: ny };
    this.callbacks.onSfx('shortcut');
    this.updateCameraAndProximity();
  }

  public interact(save: PersistentSaveData): void {
    if (this.state.activeDialogue) {
      this.advanceOrCloseDialogue();
      return;
    }
    const target = this.state.nearbyInteractable;
    if (!target) return;

    const act = target.action;
    switch (act.kind) {
      case 'dialogue': {
        this.state.activeDialogue = {
          title: act.title,
          text: act.text,
          visibleChars: 0,
          elapsed: 0,
        };
        break;
      }
      case 'room_shortcut': {
        this.state.shortcutBlackoutTimer = 0.24;
        this.state.pendingRoomTransfer = {
          targetRoom: act.targetRoom,
          spawnX: act.spawnX,
          spawnY: act.spawnY,
        };
        this.callbacks.onSfx('shortcut');
        break;
      }
      case 'start_judgement': {
        this.callbacks.onStartJudgement();
        break;
      }
      case 'inspect_machine': {
        const loreText = save.survivedLastBreath
          ? WORKSHOP_INSPECTION_TEXTS.machineBreached
          : save.temporalTension >= 25
            ? WORKSHOP_INSPECTION_TEXTS.machineAwakening
            : WORKSHOP_INSPECTION_TEXTS.machineDormant;
        this.callbacks.onInspectMachine(loreText);
        break;
      }
      case 'inspect_au_door': {
        this.callbacks.onSfx('door_hum');
        this.callbacks.onInspectAUDoor(act.auId);
        break;
      }
    }
  }

  public advanceOrCloseDialogue(): void {
    if (!this.state.activeDialogue) return;
    if (this.state.activeDialogue.visibleChars < this.state.activeDialogue.text.length) {
      this.state.activeDialogue.visibleChars = this.state.activeDialogue.text.length;
    } else {
      this.state.activeDialogue = null;
    }
  }

  public update(dt: number, moveInput: Vec2): void {
    if (this.state.shortcutBlackoutTimer > 0) {
      const prev = this.state.shortcutBlackoutTimer;
      this.state.shortcutBlackoutTimer = Math.max(0, prev - dt);
      if (prev >= 0.12 && this.state.shortcutBlackoutTimer < 0.12 && this.state.pendingRoomTransfer) {
        const t = this.state.pendingRoomTransfer;
        this.state.pendingRoomTransfer = null;
        this.jumpToRoom(t.targetRoom, t.spawnX, t.spawnY);
      }
      return;
    }

    if (this.state.activeDialogue) {
      const d = this.state.activeDialogue;
      d.elapsed += dt;
      const nextChars = Math.min(d.text.length, Math.floor(d.elapsed * 52));
      if (nextChars > d.visibleChars && nextChars % 2 === 0) {
        this.callbacks.onSfx('dialogue_tick');
      }
      d.visibleChars = nextChars;
      this.state.isMoving = false;
      return;
    }

    let vx = moveInput.x;
    let vy = moveInput.y;

    if (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05) {
      this.state.moveTarget = null;
    } else if (this.state.moveTarget) {
      const dx = this.state.moveTarget.x - this.state.sansPos.x;
      const dy = this.state.moveTarget.y - this.state.sansPos.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 5) {
        this.state.moveTarget = null;
      } else {
        vx = dx / dist;
        vy = dy / dist;
      }
    }

    const mag = Math.hypot(vx, vy);
    if (mag > 0.05) {
      const nx = vx / mag;
      const ny = vy / mag;
      const speed = 138;
      this.tryMove(nx * speed * dt, ny * speed * dt);
      this.state.isMoving = true;
      this.state.walkAnimPhase += dt * 8.5;
      this.stepSoundAccum += dt;
      if (this.stepSoundAccum >= 0.28) {
        this.stepSoundAccum = 0;
        this.callbacks.onSfx('step');
      }
      if (Math.abs(nx) >= Math.abs(ny)) {
        this.state.sansFacing = nx >= 0 ? 'right' : 'left';
      } else {
        this.state.sansFacing = ny >= 0 ? 'down' : 'up';
      }
    } else {
      this.state.isMoving = false;
    }

    this.updateCameraAndProximity();
  }

  private tryMove(dx: number, dy: number): void {
    const room = this.getRoom();
    const tryPos = (candX: number, candY: number): boolean => {
      const clampedX = Math.max(
        room.walkBounds.x + 12,
        Math.min(room.walkBounds.x + room.walkBounds.w - 12, candX),
      );
      const clampedY = Math.max(
        room.walkBounds.y + 8,
        Math.min(room.walkBounds.y + room.walkBounds.h - 8, candY),
      );
      const footBox: Rect = { x: clampedX - 10, y: clampedY - 8, w: 20, h: 14 };
      for (const item of room.interactables) {
        if (!item.solid) continue;
        const solidFoot: Rect = {
          x: item.bounds.x,
          y: Math.max(item.bounds.y, item.bounds.y + item.bounds.h - 22),
          w: item.bounds.w,
          h: 22,
        };
        if (rectsOverlap(footBox, solidFoot)) return false;
      }
      this.state.sansPos.x = clampedX;
      this.state.sansPos.y = clampedY;
      return true;
    };

    if (!tryPos(this.state.sansPos.x + dx, this.state.sansPos.y + dy)) {
      if (!tryPos(this.state.sansPos.x + dx, this.state.sansPos.y)) {
        tryPos(this.state.sansPos.x, this.state.sansPos.y + dy);
      }
    }
  }

  private updateCameraAndProximity(): void {
    const room = this.getRoom();
    const targetCamX = this.state.sansPos.x - STAGE_W * 0.42;
    this.state.cameraX = Math.max(0, Math.min(Math.max(0, room.width - STAGE_W), targetCamX));

    // En el Último Corredor las sombras de las columnas caen cada 220px
    if (room.id === 'corridor') {
      const mod = ((this.state.sansPos.x % 220) + 220) % 220;
      this.state.inShadowColumn = mod >= 84 && mod <= 136;
    } else {
      this.state.inShadowColumn = false;
    }

    let best: OverworldInteractable | null = null;
    let bestDist = 66;
    for (const item of room.interactables) {
      const cx = item.bounds.x + item.bounds.w * 0.5;
      const cy = Math.max(room.walkBounds.y, item.bounds.y + item.bounds.h);
      const d = Math.hypot(cx - this.state.sansPos.x, cy - this.state.sansPos.y);
      if (d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    this.state.nearbyInteractable = best;
  }
}
