import { Camera } from './camera/camera';
import { KEY_RECORD, POSE_MODEL, TOOL_NAME, TOOL_VERSION } from './config';
import { PoseDetector } from './detection/poseDetector';
import { advanceCapture, countdownSeconds, IDLE, toggleCapture } from './recording/capture';
import type { CaptureAction, CapturePhase } from './recording/capture';
import { downloadRecording } from './recording/download';
import { recordingFileName } from './recording/fileName';
import { Recorder } from './recording/recorder';
import { findScenario } from './recording/scenarios';
import { summarizeTake, takeWarnings } from './recording/summary';
import { framingHint } from './render/framing';
import { Renderer } from './render/renderer';
import type { Frame, Recording, Take } from './types';
import { Panel, storage } from './ui/panel';

interface Controller {
  toggle(): void;
  save(handCount: number): void;
  discard(): void;
}

async function main(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('#stage');
  if (!canvas) throw new Error('Missing #stage canvas');
  const renderer = new Renderer(canvas);
  renderer.drawFullMessage(['Iniciando cámara y detector…']);

  let controller: Controller | null = null;
  const panel = new Panel({
    onRecord: () => controller?.toggle(),
    onSave: (handCount) => controller?.save(handCount),
    onDiscard: () => controller?.discard(),
    onCameraChange: (deviceId) => {
      // Reopening everything from scratch is the simplest reliable way to switch cameras.
      storage.store('deviceId', deviceId);
      location.reload();
    },
  });

  let camera: Camera;
  try {
    camera = await openCamera();
  } catch (error) {
    console.error(error);
    renderer.drawFullMessage(cameraErrorMessage(error));
    panel.setCameras(await Camera.list().catch(() => []), '');
    return;
  }
  panel.setCameras(await Camera.list(), camera.info.deviceId);

  let detector: PoseDetector;
  try {
    detector = await PoseDetector.create();
  } catch (error) {
    console.error(error);
    camera.stop();
    renderer.drawFullMessage([
      'No se pudo cargar el detector de poses.',
      'Usa Chrome o Edge y recarga la página.',
    ]);
    return;
  }

  controller = run(renderer, camera, detector, panel);
  panel.enable();
}

/** The camera chosen last time, or the default one if it is gone. */
async function openCamera(): Promise<Camera> {
  const saved = storage.load('deviceId');
  if (saved) {
    try {
      return await Camera.open(saved);
    } catch (error) {
      console.warn('Saved camera unavailable, using the default one', error);
    }
  }
  return Camera.open();
}

function run(renderer: Renderer, camera: Camera, detector: PoseDetector, panel: Panel): Controller {
  const { video } = camera;
  const recorder = new Recorder();
  let phase: CapturePhase = IDLE;
  let pendingTake: Take | null = null;
  let takeStartedAt = new Date();
  let cameraFpsSamples: number[] = [];
  let inferenceMsSamples: number[] = [];
  // Same clock as the frame timestamps, so a click before the first frame still works.
  let lastT = performance.now();

  const apply = (next: { phase: CapturePhase; action: CaptureAction }): void => {
    const changed = next.phase.kind !== phase.kind;
    phase = next.phase;
    if (next.action === 'start') {
      recorder.start(video.videoWidth, video.videoHeight);
      takeStartedAt = new Date();
      cameraFpsSamples = [];
      inferenceMsSamples = [];
    } else if (next.action === 'stop') {
      pendingTake = recorder.stop();
      if (!pendingTake) phase = IDLE;
    }
    if (changed) panel.showPhase(phase.kind);
    if (next.action === 'stop' && pendingTake && phase.kind === 'review') {
      const summary = summarizeTake(pendingTake.frames);
      panel.showReview(summary, takeWarnings(summary), findScenario(phase.setup.scenario).target);
    }
  };

  const fail = (lines: readonly string[]): void => {
    camera.stop();
    // Do not lose a take that was in progress: it goes to review and can still be saved.
    if (phase.kind === 'recording') apply(toggleCapture(phase, null, lastT));
    else if (phase.kind === 'countdown') apply({ phase: IDLE, action: 'none' });
    renderer.drawFullMessage(lines);
  };

  const toggle = (): void => {
    const setup = phase.kind === 'idle' ? panel.readSetup() : null;
    apply(toggleCapture(phase, setup, lastT));
  };

  window.addEventListener('keydown', (event) => {
    // Leave browser shortcuts alone and let people type in the form.
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement) return;
    if (event.key.toLowerCase() === KEY_RECORD) toggle();
  });

  camera.onLost(() => fail(['Se perdió la cámara.', 'Vuelve a conectarla y recarga la página.']));

  camera.start((t) => {
    lastT = t;
    // Video is drawn right before detecting so the skeleton matches the displayed frame.
    renderer.drawVideo(video);
    let frame: Frame;
    try {
      frame = { t, persons: detector.detect(video, t) };
    } catch (error) {
      console.error(error);
      fail(['El detector de poses falló.', 'Recarga la página.']);
      return;
    }

    apply(advanceCapture(phase, t));
    recorder.add(frame);

    const fps = camera.fps;
    const inference = detector.stats;
    if (recorder.isRecording) {
      if (fps.camera !== null) cameraFpsSamples.push(fps.camera);
      if (inference) inferenceMsSamples.push(inference.averageMs);
    }

    const person = frame.persons[0] ?? null;
    if (person) renderer.drawSkeleton(person);
    const seconds = countdownSeconds(phase, t);
    if (seconds !== null) {
      renderer.drawCountdown(seconds);
    } else {
      const hint = framingHint(person);
      if (hint) renderer.drawHint(hint);
    }
    renderer.drawHud({
      cameraFps: fps.camera,
      inferenceFps: inference?.fps ?? null,
      inferenceMs: inference?.averageMs ?? null,
      recording: recorder.isRecording
        ? { durationMs: recorder.durationMs, frameCount: recorder.frameCount }
        : null,
    });
  });

  return {
    toggle,
    save(handCount) {
      if (phase.kind !== 'review' || !pendingTake) return;
      const { setup } = phase;
      const info = camera.info;
      const recording: Recording = {
        version: 1,
        width: pendingTake.width,
        height: pendingTake.height,
        meta: {
          tool: TOOL_NAME,
          toolVersion: TOOL_VERSION,
          recordedAt: takeStartedAt.toISOString(),
          alias: setup.alias,
          scenario: setup.scenario,
          handCount,
          lighting: setup.lighting,
          camera: {
            label: info.label,
            note: setup.cameraNote,
            width: pendingTake.width,
            height: pendingTake.height,
            nominalFps: info.nominalFps,
            measuredFps: average(cameraFpsSamples),
          },
          model: POSE_MODEL,
          inferenceMs: average(inferenceMsSamples),
          userAgent: navigator.userAgent,
        },
        frames: pendingTake.frames,
      };
      const fileName = recordingFileName(setup.scenario, setup.alias, handCount, takeStartedAt);
      downloadRecording(recording, fileName);
      panel.markSaved();
      pendingTake = null;
      apply({ phase: IDLE, action: 'none' });
    },
    discard() {
      pendingTake = null;
      apply({ phase: IDLE, action: 'none' });
    },
  };
}

function average(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function cameraErrorMessage(error: unknown): string[] {
  const name = error instanceof DOMException ? error.name : '';
  switch (name) {
    case 'NotAllowedError':
      return ['No hay permiso para usar la cámara.', 'Permítela en el navegador y recarga la página.'];
    case 'NotFoundError':
      return ['No se encontró ninguna cámara.', 'Conéctala y recarga la página.'];
    case 'NotReadableError':
      return [
        'La cámara está ocupada por otra aplicación.',
        'Ciérrala (Zoom, Teams, Discord…) o elige otra cámara en el panel.',
      ];
    default:
      return ['No se pudo iniciar la cámara.', 'Revisa la consola y recarga la página.'];
  }
}

void main();
