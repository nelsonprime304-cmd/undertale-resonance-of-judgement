import { FIXED_DT } from './types';

export interface LoopCallbacks {
  update: (dt: number) => void;
  render: (timeSec: number) => void;
}

export class FixedLoop {
  private running = false;
  private rafId: number | null = null;
  private lastTimestampMs = 0;
  private accumulator = 0;
  private elapsedSec = 0;
  private readonly callbacks: LoopCallbacks;

  constructor(callbacks: LoopCallbacks) {
    this.callbacks = callbacks;
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTimestampMs = performance.now();
    this.accumulator = 0;
    this.rafId = requestAnimationFrame(this.frame);
  }

  public stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public stepManual(steps = 1): void {
    for (let i = 0; i < steps; i++) {
      this.elapsedSec += FIXED_DT;
      this.callbacks.update(FIXED_DT);
    }
  }

  public getElapsedSec(): number {
    return this.elapsedSec;
  }

  private readonly frame = (nowMs: number): void => {
    if (!this.running) return;
    const rawDelta = Math.min(0.1, Math.max(0, (nowMs - this.lastTimestampMs) / 1000));
    this.lastTimestampMs = nowMs;
    this.accumulator += rawDelta;

    let subSteps = 0;
    while (this.accumulator >= FIXED_DT && subSteps < 6) {
      this.elapsedSec += FIXED_DT;
      this.callbacks.update(FIXED_DT);
      this.accumulator -= FIXED_DT;
      subSteps++;
    }

    this.callbacks.render(this.elapsedSec);
    this.rafId = requestAnimationFrame(this.frame);
  };
}
