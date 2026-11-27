import type { Frame, Take } from '../types';

/** Buffers body points (never images) while a take is active. */
export class Recorder {
  private take: Take | null = null;

  get isRecording(): boolean {
    return this.take !== null;
  }

  get frameCount(): number {
    return this.take?.frames.length ?? 0;
  }

  get durationMs(): number {
    return this.take ? takeDurationMs(this.take.frames) : 0;
  }

  start(width: number, height: number): void {
    this.take = { width, height, frames: [] };
  }

  /** Does nothing when no take is active. */
  add(frame: Frame): void {
    this.take?.frames.push(frame);
  }

  /** Ends the take; null if none was active. */
  stop(): Take | null {
    const finished = this.take;
    this.take = null;
    return finished;
  }
}

export function takeDurationMs(frames: readonly Frame[]): number {
  const first = frames[0];
  const last = frames[frames.length - 1];
  return first && last ? last.t - first.t : 0;
}
