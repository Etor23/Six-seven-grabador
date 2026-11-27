import { LOW_FPS_WARNING, MIN_PERSON_RATIO, MIN_RECORDING_MS } from '../config';
import type { Frame } from '../types';
import { takeDurationMs } from './recorder';

export interface TakeSummary {
  durationMs: number;
  frameCount: number;
  /** Share of frames (0–1) where a person was found. */
  personRatio: number;
  /** Frames per second actually recorded; null with fewer than 2 frames. */
  fps: number | null;
}

export function summarizeTake(frames: readonly Frame[]): TakeSummary {
  const durationMs = takeDurationMs(frames);
  const withPerson = frames.filter((frame) => frame.persons.length > 0).length;
  return {
    durationMs,
    frameCount: frames.length,
    personRatio: frames.length > 0 ? withPerson / frames.length : 0,
    fps: frames.length > 1 && durationMs > 0 ? ((frames.length - 1) * 1000) / durationMs : null,
  };
}

/** Problems worth telling the person before they save the take. */
export function takeWarnings(summary: TakeSummary): string[] {
  const warnings: string[] = [];
  if (summary.durationMs < MIN_RECORDING_MS) {
    warnings.push('La grabación es muy corta. ¿Seguro que alcanzaste a hacer los six sevens?');
  }
  if (summary.personRatio < MIN_PERSON_RATIO) {
    const percent = Math.round(summary.personRatio * 100);
    warnings.push(
      `Solo se te detectó en el ${percent} % de la grabación. ` +
        'Revisa que se vean tu cara y tu cadera, y que haya buena luz.',
    );
  }
  if (summary.fps !== null && summary.fps < LOW_FPS_WARNING) {
    warnings.push(
      `Se grabó a ${summary.fps.toFixed(0)} fps (poca luz o cámara lenta). ` +
        'Sirve igual, pero si puedes graba también una con más luz.',
    );
  }
  return warnings;
}
