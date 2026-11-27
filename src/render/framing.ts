import { MIN_VISIBILITY } from '../config';
import type { KeypointName, Person } from '../types';

const FACE: readonly KeypointName[] = ['nose', 'leftEye', 'rightEye'];
const SHOULDERS: readonly KeypointName[] = ['leftShoulder', 'rightShoulder'];
const HIPS: readonly KeypointName[] = ['leftHip', 'rightHip'];

/** A hint to get the whole upper body in view; null when the framing is fine. */
export function framingHint(person: Person | null): string | null {
  if (!person) return 'Colócate frente a la cámara';
  const visible = (names: readonly KeypointName[]): boolean =>
    names.every((name) => person.keypoints[name].visibility >= MIN_VISIBILITY);
  if (!visible(FACE)) return 'No se ve tu cara';
  if (!visible(SHOULDERS)) return 'No se ven tus hombros';
  if (!visible(HIPS)) return 'Aléjate un poco: no se ve tu cadera';
  return null;
}
