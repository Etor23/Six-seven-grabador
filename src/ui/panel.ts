import type { CameraDevice } from '../camera/camera';
import { STORAGE_PREFIX } from '../config';
import type { CapturePhase, TakeSetup } from '../recording/capture';
import { findScenario, SCENARIOS } from '../recording/scenarios';
import type { TakeSummary } from '../recording/summary';
import type { Lighting } from '../types';

export interface PanelHandlers {
  onRecord(): void;
  onSave(handCount: number): void;
  onDiscard(): void;
  onCameraChange(deviceId: string): void;
}

const LIGHTING: readonly Lighting[] = ['buena', 'regular', 'poca'];

/** The side panel: the form, the record button and the review of each take. */
export class Panel {
  private readonly alias = element<HTMLInputElement>('alias');
  private readonly camera = element<HTMLSelectElement>('camera');
  private readonly cameraNote = element<HTMLInputElement>('camera-note');
  private readonly lighting = element<HTMLSelectElement>('lighting');
  private readonly scenario = element<HTMLSelectElement>('scenario');
  private readonly setupFields = element<HTMLFieldSetElement>('setup-fields');
  private readonly instructions = element<HTMLElement>('instructions');
  private readonly record = element<HTMLButtonElement>('record');
  private readonly status = element<HTMLElement>('status');
  private readonly review = element<HTMLElement>('review');
  private readonly summary = element<HTMLElement>('summary');
  private readonly warnings = element<HTMLUListElement>('warnings');
  private readonly handCount = element<HTMLInputElement>('hand-count');
  private readonly save = element<HTMLButtonElement>('save');
  private readonly discard = element<HTMLButtonElement>('discard');
  private readonly saved = element<HTMLElement>('saved');
  private savedCount = 0;

  constructor(handlers: PanelHandlers) {
    for (const scenario of SCENARIOS) {
      this.scenario.add(new Option(scenario.name, scenario.id));
    }
    this.alias.value = load('alias') ?? '';
    const lighting = load('lighting');
    if (lighting && LIGHTING.includes(lighting as Lighting)) this.lighting.value = lighting;
    this.scenario.value = findScenario(load('scenario') ?? '').id;
    this.showInstructions();

    this.alias.addEventListener('input', () => store('alias', this.alias.value));
    this.cameraNote.addEventListener('input', () =>
      store(`cameraNote.${this.camera.value}`, this.cameraNote.value),
    );
    this.lighting.addEventListener('change', () => store('lighting', this.lighting.value));
    this.scenario.addEventListener('change', () => {
      store('scenario', this.scenario.value);
      this.showInstructions();
    });
    this.camera.addEventListener('change', () => handlers.onCameraChange(this.camera.value));
    this.record.addEventListener('click', () => handlers.onRecord());
    this.save.addEventListener('click', () => this.submitReview(handlers));
    this.handCount.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') this.submitReview(handlers);
    });
    this.discard.addEventListener('click', () => handlers.onDiscard());
    // Enter in a text field must not reload the page.
    element<HTMLFormElement>('setup').addEventListener('submit', (event) => event.preventDefault());
  }

  setCameras(devices: readonly CameraDevice[], currentId: string): void {
    this.camera.replaceChildren(
      ...devices.map((device) => new Option(device.label, device.deviceId)),
    );
    this.camera.value = currentId;
    this.cameraNote.value = load(`cameraNote.${currentId}`) ?? '';
  }

  /** The form's values, or null (with a message) if something required is missing. */
  readSetup(): TakeSetup | null {
    const alias = this.alias.value.trim();
    const cameraNote = this.cameraNote.value.trim();
    if (!alias) return this.invalid(this.alias, 'Escribe tu alias antes de grabar.');
    if (!cameraNote) return this.invalid(this.cameraNote, 'Describe tu cámara antes de grabar.');
    return {
      alias,
      cameraNote,
      lighting: this.lighting.value as Lighting,
      scenario: this.scenario.value,
    };
  }

  showPhase(phase: CapturePhase['kind']): void {
    this.record.disabled = phase === 'review';
    this.setupFields.disabled = phase !== 'idle';
    this.record.classList.toggle('recording', phase === 'recording');
    this.record.textContent =
      phase === 'countdown' ? 'Cancelar (R)' : phase === 'recording' ? 'Detener (R)' : 'Grabar (R)';
    if (phase !== 'review') this.review.hidden = true;
    if (phase !== 'idle') this.setStatus('');
  }

  showReview(summary: TakeSummary, warnings: readonly string[], target: number | null): void {
    const seconds = (summary.durationMs / 1000).toFixed(1);
    const fps = summary.fps === null ? '--' : summary.fps.toFixed(0);
    this.summary.textContent = `${seconds} s · ${summary.frameCount} cuadros · ${fps} fps`;
    this.warnings.replaceChildren(
      ...warnings.map((text) => Object.assign(document.createElement('li'), { textContent: text })),
    );
    this.handCount.value = target === null ? '' : String(target);
    this.review.hidden = false;
    this.handCount.focus();
    this.handCount.select();
  }

  markSaved(): void {
    this.savedCount++;
    this.saved.textContent =
      this.savedCount === 1
        ? '1 grabación descargada en esta sesión. ¡Gracias!'
        : `${this.savedCount} grabaciones descargadas en esta sesión. ¡Gracias!`;
  }

  enable(): void {
    this.record.disabled = false;
  }

  setStatus(text: string): void {
    this.status.textContent = text;
  }

  private submitReview(handlers: PanelHandlers): void {
    const value = this.handCount.value.trim();
    const count = Number(value);
    if (value === '' || !Number.isInteger(count) || count < 0) {
      this.handCount.focus();
      return;
    }
    handlers.onSave(count);
  }

  private showInstructions(): void {
    this.instructions.textContent = findScenario(this.scenario.value).instructions;
  }

  private invalid(input: HTMLInputElement, message: string): null {
    this.setStatus(message);
    input.focus();
    return null;
  }
}

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing #${id}`);
  return found as T;
}

function load(key: string): string | null {
  try {
    return localStorage.getItem(STORAGE_PREFIX + key);
  } catch {
    return null;
  }
}

function store(key: string, value: string): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, value);
  } catch {
    // Storage may be blocked; the form just will not be remembered.
  }
}

export const storage = { load, store };
