import { COUNTDOWN_MS, MAX_RECORDING_MS } from '../config';
import type { Lighting } from '../types';

/** What the person chose in the form when they pressed "Grabar". */
export interface TakeSetup {
  alias: string;
  scenario: string;
  cameraNote: string;
  lighting: Lighting;
}

/** idle → countdown → recording → review → idle. The take itself lives in the Recorder. */
export type CapturePhase =
  | { kind: 'idle' }
  | { kind: 'countdown'; setup: TakeSetup; endsAt: number }
  | { kind: 'recording'; setup: TakeSetup; startedAt: number }
  | { kind: 'review'; setup: TakeSetup };

export type CaptureAction = 'none' | 'start' | 'stop';

export const IDLE: CapturePhase = { kind: 'idle' };

/**
 * The record button / key: start the countdown, cancel it, or stop recording.
 * `setup` is only read when idle; null (an incomplete form) keeps it idle.
 */
export function toggleCapture(
  phase: CapturePhase,
  setup: TakeSetup | null,
  t: number,
): { phase: CapturePhase; action: CaptureAction } {
  switch (phase.kind) {
    case 'idle':
      return setup
        ? { phase: { kind: 'countdown', setup, endsAt: t + COUNTDOWN_MS }, action: 'none' }
        : { phase, action: 'none' };
    case 'countdown':
      return { phase: IDLE, action: 'none' };
    case 'recording':
      return { phase: { kind: 'review', setup: phase.setup }, action: 'stop' };
    case 'review':
      return { phase, action: 'none' };
  }
}

/** Called on every frame: ends the countdown and stops a forgotten recording. */
export function advanceCapture(
  phase: CapturePhase,
  t: number,
): { phase: CapturePhase; action: CaptureAction } {
  if (phase.kind === 'countdown' && t >= phase.endsAt) {
    return { phase: { kind: 'recording', setup: phase.setup, startedAt: t }, action: 'start' };
  }
  if (phase.kind === 'recording' && t - phase.startedAt >= MAX_RECORDING_MS) {
    return { phase: { kind: 'review', setup: phase.setup }, action: 'stop' };
  }
  return { phase, action: 'none' };
}

/** Whole seconds left in the countdown (5, 4, … 1); null outside it. */
export function countdownSeconds(phase: CapturePhase, t: number): number | null {
  if (phase.kind !== 'countdown') return null;
  return Math.max(1, Math.ceil((phase.endsAt - t) / 1000));
}
