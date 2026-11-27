// Every threshold, timing and tunable of the recorder lives here.

export const TOOL_NAME = 'grabador-67';
export const TOOL_VERSION = '1.0.0';

// --- Camera ---
export const CAMERA_WIDTH = 1280;
export const CAMERA_HEIGHT = 720;
/** Asks for 60 so a faster camera is used automatically; most webcams give 30. */
export const CAMERA_IDEAL_FPS = 60;
/** Below this many real camera fps the low-light / slow-camera warning is shown. */
export const LOW_FPS_WARNING = 25;
/** A frame's captureTime is trusted only if it is within this distance of its arrival. */
export const MAX_CAPTURE_OFFSET_MS = 1000;

// --- Detection (same settings as the counter, so recordings replay the same way) ---
export const POSE_MODEL: 'full' | 'lite' = 'full';
export const NUM_POSES = 1;
export const MIN_POSE_DETECTION_CONFIDENCE = 0.5;
export const MIN_POSE_PRESENCE_CONFIDENCE = 0.5;
export const MIN_TRACKING_CONFIDENCE = 0.5;

// --- Framing hints ---
/** Face, shoulders and hips need at least this visibility to count as "in view". */
export const MIN_VISIBILITY = 0.6;

// --- Recording ---
/** Time to walk back to the playing spot after pressing "Grabar". */
export const COUNTDOWN_MS = 5000;
/** A forgotten recording stops itself after this long. */
export const MAX_RECORDING_MS = 120_000;
/** Takes shorter than this get a warning. */
export const MIN_RECORDING_MS = 3000;
/** Takes where a person was found in fewer frames than this get a warning. */
export const MIN_PERSON_RATIO = 0.8;

// --- Measurement ---
/** Sliding window used by the fps meters. */
export const METER_WINDOW_MS = 1000;

// --- Rendering ---
/** Skeleton points and bones below this visibility are drawn faint. */
export const SKELETON_SOLID_VISIBILITY = 0.6;

// --- Keyboard ---
/** Starts the countdown, cancels it, or stops the recording. */
export const KEY_RECORD = 'r';

// --- Browser storage (remembers the form between visits) ---
export const STORAGE_PREFIX = 'grabador67.';
