// Recording format. It is the counter's format (version 1) plus `z` per keypoint and a `meta`
// block; the counter ignores both, so these files work as its test fixtures unchanged.

export const KEYPOINT_NAMES = [
  'nose',
  'leftEye',
  'rightEye',
  'leftShoulder',
  'rightShoulder',
  'leftElbow',
  'rightElbow',
  'leftWrist',
  'rightWrist',
  'leftHip',
  'rightHip',
] as const;

/** "left" and "right" are the person's own body sides, not the image's. */
export type KeypointName = (typeof KEYPOINT_NAMES)[number];

/** Position in pixels of the displayed (mirrored) image; y grows downwards. */
export interface Keypoint {
  x: number;
  y: number;
  /**
   * MediaPipe's depth relative to the hips, in the same pixel scale as x.
   * Negative is closer to the camera. Recorded for future use; the counter ignores it.
   */
  z: number;
  /** 0–1 */
  visibility: number;
}

export interface Person {
  keypoints: Record<KeypointName, Keypoint>;
}

export interface Frame {
  /** Frame timestamp in ms, strictly increasing. */
  t: number;
  persons: Person[];
}

/** What the recorder captures, before the person fills in the details. */
export interface Take {
  width: number;
  height: number;
  frames: Frame[];
}

export type Lighting = 'buena' | 'regular' | 'poca';

/** Who recorded, with what camera and what they did. */
export interface RecordingMeta {
  tool: string;
  toolVersion: string;
  /** ISO 8601 */
  recordedAt: string;
  alias: string;
  scenario: string;
  /** Six sevens done, as counted by the person. */
  handCount: number;
  lighting: Lighting;
  camera: {
    /** Device name reported by the browser. */
    label: string;
    /** Free description written by the person (brand, laptop model, phone app…). */
    note: string;
    width: number;
    height: number;
    /** Frame rate the browser negotiated. */
    nominalFps: number | null;
    /** Frame rate the camera really delivered during the take (average). */
    measuredFps: number | null;
  };
  model: 'full' | 'lite';
  /** Average pose detection time during the take. */
  inferenceMs: number | null;
  userAgent: string;
}

export interface Recording {
  version: 1;
  width: number;
  height: number;
  meta: RecordingMeta;
  frames: Frame[];
}
