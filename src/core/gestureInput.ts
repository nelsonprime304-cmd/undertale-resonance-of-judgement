import { STAGE_H, STAGE_W, type Direction4, type Rect, type Vec2 } from './types';

export type StageGestureEvent =
  | { kind: 'gravity_swipe'; dir: Direction4; origin: Vec2 }
  | { kind: 'box_tap'; pos: Vec2; normX: number; normY: number }
  | { kind: 'box_edge_morph'; edge: 'left' | 'right' | 'top' | 'bottom'; targetPos: Vec2 }
  | { kind: 'blaster_aim_preview'; spawn: Vec2; target: Vec2; active: boolean }
  | { kind: 'blaster_release'; spawn: Vec2; target: Vec2 }
  | { kind: 'dodge_swipe'; dir: 'left' | 'right' | 'back' }
  | { kind: 'overworld_tap'; pos: Vec2 };

export interface GestureContextQuery {
  getSceneMode: () => 'title' | 'overworld' | 'battle';
  getBattleSubPhase: () => 'player_attack' | 'frisk_menu' | 'frisk_lunge' | 'other';
  getBattleBox: () => Rect;
  getActiveToolAllowsPaint: () => boolean;
}

export function clientToStage(canvas: HTMLCanvasElement, clientX: number, clientY: number): Vec2 {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: STAGE_W / 2, y: STAGE_H / 2 };
  }
  const nx = (clientX - rect.left) / rect.width;
  const ny = (clientY - rect.top) / rect.height;
  return {
    x: Math.max(0, Math.min(STAGE_W, nx * STAGE_W)),
    y: Math.max(0, Math.min(STAGE_H, ny * STAGE_H)),
  };
}

function detectBoxEdge(pos: Vec2, box: Rect): 'left' | 'right' | 'top' | 'bottom' | null {
  const pad = 11;
  const inVertRange = pos.y >= box.y - pad && pos.y <= box.y + box.h + pad;
  const inHorzRange = pos.x >= box.x - pad && pos.x <= box.x + box.w + pad;
  if (inVertRange && Math.abs(pos.x - box.x) <= pad) return 'left';
  if (inVertRange && Math.abs(pos.x - (box.x + box.w)) <= pad) return 'right';
  if (inHorzRange && Math.abs(pos.y - box.y) <= pad) return 'top';
  if (inHorzRange && Math.abs(pos.y - (box.y + box.h)) <= pad) return 'bottom';
  return null;
}

function insideRect(pos: Vec2, r: Rect): boolean {
  return pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h;
}

export class StageGestureController {
  private readonly canvas: HTMLCanvasElement;
  private readonly query: GestureContextQuery;
  private readonly onGesture: (ev: StageGestureEvent) => void;

  private activePointerId: number | null = null;
  private startPos: Vec2 = { x: 0, y: 0 };
  private startTimeMs = 0;
  private dragRole: 'none' | 'inside_box' | 'box_edge' | 'outside_blaster' | 'lunge_dodge' | 'overworld' = 'none';
  private activeEdge: 'left' | 'right' | 'top' | 'bottom' | null = null;
  private swipeCommitted = false;

  public readonly heldKeys = new Set<string>();

  constructor(
    canvas: HTMLCanvasElement,
    query: GestureContextQuery,
    onGesture: (ev: StageGestureEvent) => void,
  ) {
    this.canvas = canvas;
    this.query = query;
    this.onGesture = onGesture;
    this.bind();
  }

  private bind(): void {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);

    window.addEventListener('keydown', (e) => {
      this.heldKeys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.heldKeys.delete(e.code);
    });
  }

  private readonly onPointerDown = (e: PointerEvent): void => {
    if (this.activePointerId !== null) return;
    this.activePointerId = e.pointerId;
    const pos = clientToStage(this.canvas, e.clientX, e.clientY);
    this.startPos = pos;
    this.startTimeMs = performance.now();
    this.swipeCommitted = false;

    const scene = this.query.getSceneMode();
    if (scene === 'overworld') {
      this.dragRole = 'overworld';
      return;
    }
    if (scene !== 'battle') {
      this.dragRole = 'none';
      return;
    }

    const sub = this.query.getBattleSubPhase();
    if (sub === 'frisk_lunge') {
      this.dragRole = 'lunge_dodge';
      return;
    }
    if (sub === 'frisk_menu') {
      this.dragRole = 'inside_box';
      return;
    }
    if (sub !== 'player_attack') {
      this.dragRole = 'none';
      return;
    }

    const box = this.query.getBattleBox();
    const edge = detectBoxEdge(pos, box);
    if (edge) {
      this.dragRole = 'box_edge';
      this.activeEdge = edge;
      return;
    }

    if (insideRect(pos, box)) {
      this.dragRole = 'inside_box';
      if (this.query.getActiveToolAllowsPaint()) {
        this.emitBoxTap(pos, box);
        this.swipeCommitted = true;
      }
      return;
    }

    // Fuera de la caja: invocar y apuntar Gaster Blaster con arrastre táctil
    this.dragRole = 'outside_blaster';
    this.onGesture({
      kind: 'blaster_aim_preview',
      spawn: pos,
      target: { x: box.x + box.w * 0.5, y: box.y + box.h * 0.5 },
      active: true,
    });
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.activePointerId) return;
    const pos = clientToStage(this.canvas, e.clientX, e.clientY);
    const dx = pos.x - this.startPos.x;
    const dy = pos.y - this.startPos.y;
    const dist = Math.hypot(dx, dy);

    if (this.dragRole === 'box_edge' && this.activeEdge) {
      this.onGesture({
        kind: 'box_edge_morph',
        edge: this.activeEdge,
        targetPos: pos,
      });
      return;
    }

    if (this.dragRole === 'outside_blaster') {
      const target = dist > 12 ? pos : (() => {
        const box = this.query.getBattleBox();
        return { x: box.x + box.w * 0.5, y: box.y + box.h * 0.5 };
      })();
      this.onGesture({
        kind: 'blaster_aim_preview',
        spawn: this.startPos,
        target,
        active: true,
      });
      return;
    }

    if (this.dragRole === 'lunge_dodge' && !this.swipeCommitted && dist >= 22) {
      this.swipeCommitted = true;
      if (Math.abs(dx) >= Math.abs(dy)) {
        this.onGesture({ kind: 'dodge_swipe', dir: dx < 0 ? 'left' : 'right' });
      } else {
        this.onGesture({ kind: 'dodge_swipe', dir: 'back' });
      }
      return;
    }

    if (this.dragRole === 'inside_box' && !this.swipeCommitted && dist >= 20) {
      const elapsed = performance.now() - this.startTimeMs;
      if (elapsed <= 380 && !this.query.getActiveToolAllowsPaint()) {
        this.swipeCommitted = true;
        const dir: Direction4 =
          Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : dy >= 0 ? 'down' : 'up';
        this.onGesture({ kind: 'gravity_swipe', dir, origin: this.startPos });
      }
    }
  };

  private readonly onPointerUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.activePointerId) return;
    const pos = clientToStage(this.canvas, e.clientX, e.clientY);
    const dx = pos.x - this.startPos.x;
    const dy = pos.y - this.startPos.y;
    const dist = Math.hypot(dx, dy);

    if (this.dragRole === 'overworld' && dist < 14) {
      this.onGesture({ kind: 'overworld_tap', pos });
    } else if (this.dragRole === 'outside_blaster') {
      const box = this.query.getBattleBox();
      const target =
        dist > 14 ? pos : { x: box.x + box.w * 0.5, y: box.y + box.h * 0.5 };
      this.onGesture({ kind: 'blaster_aim_preview', spawn: this.startPos, target, active: false });
      this.onGesture({ kind: 'blaster_release', spawn: this.startPos, target });
    } else if (this.dragRole === 'inside_box' && !this.swipeCommitted && dist < 18) {
      const box = this.query.getBattleBox();
      this.emitBoxTap(pos, box);
    }

    this.activePointerId = null;
    this.dragRole = 'none';
    this.activeEdge = null;
    this.swipeCommitted = false;
  };

  private emitBoxTap(pos: Vec2, box: Rect): void {
    const normX = Math.max(0, Math.min(1, (pos.x - box.x) / Math.max(1, box.w)));
    const normY = Math.max(0, Math.min(1, (pos.y - box.y) / Math.max(1, box.h)));
    this.onGesture({ kind: 'box_tap', pos, normX, normY });
  }
}
