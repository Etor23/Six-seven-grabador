import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import { describe, expect, it } from 'vitest';
import { toPersons } from '../src/detection/toPersons';
import { framingHint } from '../src/render/framing';

/** A pose with every landmark visible except the given MediaPipe indices. */
function personHiding(...hidden: number[]) {
  const pose: NormalizedLandmark[] = Array.from({ length: 33 }, (_, i) => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: hidden.includes(i) ? 0.1 : 0.95,
  }));
  return toPersons([pose], 1280, 720)[0]!;
}

describe('framingHint', () => {
  it('asks to stand in front of the camera when nobody is there', () => {
    expect(framingHint(null)).toBe('Colócate frente a la cámara');
  });

  it('is silent when face, shoulders and hips are visible', () => {
    expect(framingHint(personHiding())).toBeNull();
    // Arms out of view are fine: they are part of the gesture.
    expect(framingHint(personHiding(15, 16))).toBeNull();
  });

  it('names what is missing, face first', () => {
    expect(framingHint(personHiding(0, 23))).toBe('No se ve tu cara');
    expect(framingHint(personHiding(12))).toBe('No se ven tus hombros');
    expect(framingHint(personHiding(24))).toBe('Aléjate un poco: no se ve tu cadera');
  });
});
