import type { AUId, Direction4, Rect, Vec2 } from '../core/types';

export type OverworldRoomId = 'corridor' | 'workshop' | 'resonance-hall';

export type TriggerAction =
  | { kind: 'dialogue'; title: string; text: string }
  | { kind: 'room_shortcut'; targetRoom: OverworldRoomId; spawnX: number; spawnY: number; label: string }
  | { kind: 'start_judgement' }
  | { kind: 'inspect_machine' }
  | { kind: 'inspect_au_door'; auId: AUId };

export interface OverworldInteractable {
  id: string;
  label: string;
  bounds: Rect;
  solid: boolean;
  visualKind:
    | 'shortcut_door'
    | 'save_star'
    | 'stained_window'
    | 'frisk_encounter'
    | 'drawer_album'
    | 'drawer_badge'
    | 'blueprints_table'
    | 'veiled_machine'
    | 'breach_arch'
    | 'au_door';
  auId?: AUId;
  action: TriggerAction;
}

export interface OverworldRoomDef {
  id: OverworldRoomId;
  title: string;
  width: number;
  height: number;
  walkBounds: Rect;
  obstacles: Rect[];
  interactables: OverworldInteractable[];
}

export interface OverworldState {
  roomId: OverworldRoomId;
  sansPos: Vec2;
  sansFacing: Direction4;
  walkAnimPhase: number;
  isMoving: boolean;
  cameraX: number;
  inShadowColumn: boolean;
  moveTarget: Vec2 | null;
  shortcutBlackoutTimer: number;
  pendingRoomTransfer: {
    targetRoom: OverworldRoomId;
    spawnX: number;
    spawnY: number;
  } | null;
  nearbyInteractable: OverworldInteractable | null;
  activeDialogue: {
    title: string;
    text: string;
    visibleChars: number;
    elapsed: number;
  } | null;
}
