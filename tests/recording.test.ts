import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import { describe, expect, it } from 'vitest';
import { COUNTDOWN_MS, MAX_RECORDING_MS } from '../src/config';
import { toPersons } from '../src/detection/toPersons';
import {
  advanceCapture,
  countdownSeconds,
  IDLE,
  toggleCapture,
} from '../src/recording/capture';
import type { TakeSetup } from '../src/recording/capture';
import { recordingFileName, slug } from '../src/recording/fileName';
import { Recorder } from '../src/recording/recorder';
import { findScenario, SCENARIOS } from '../src/recording/scenarios';
import { summarizeTake, takeWarnings } from '../src/recording/summary';
import type { Frame } from '../src/types';

const landmarks: NormalizedLandmark[] = Array.from({ length: 33 }, () => ({
  x: 0.3,
  y: 0.4,
  z: 0,
  visibility: 0.8,
}));
const person = toPersons([landmarks], 1280, 720)[0]!;

/** `count` frames every `stepMs`, with a person in the first `withPerson` of them. */
function frames(count: number, stepMs: number, withPerson = count): Frame[] {
  return Array.from({ length: count }, (_, i) => ({
    t: 1000 + i * stepMs,
    persons: i < withPerson ? [person] : [],
  }));
}

const setup: TakeSetup = { alias: 'dani', scenario: 'normal', cameraNote: 'HP', lighting: 'buena' };

describe('Recorder', () => {
  it('keeps every frame of the take, including empty ones', () => {
    const recorder = new Recorder();
    recorder.start(1280, 720);
    const take = [{ t: 100, persons: [] }, { t: 133.4, persons: [person] }];
    take.forEach((frame) => recorder.add(frame));
    expect(recorder.frameCount).toBe(2);
    expect(recorder.durationMs).toBeCloseTo(33.4);
    expect(recorder.stop()).toEqual({ width: 1280, height: 720, frames: take });
  });

  it('ignores frames while inactive and starts each take empty', () => {
    const recorder = new Recorder();
    recorder.add({ t: 1, persons: [] });
    expect(recorder.stop()).toBeNull();
    recorder.start(640, 480);
    recorder.add({ t: 2, persons: [] });
    recorder.stop();
    recorder.start(640, 480);
    expect(recorder.frameCount).toBe(0);
  });
});

describe('capture flow', () => {
  it('needs a complete form to start', () => {
    expect(toggleCapture(IDLE, null, 0).phase).toBe(IDLE);
  });

  it('counts down, records, and stops into review', () => {
    let step = toggleCapture(IDLE, setup, 1000);
    expect(step.phase.kind).toBe('countdown');
    expect(countdownSeconds(step.phase, 1000)).toBe(COUNTDOWN_MS / 1000);
    expect(countdownSeconds(step.phase, 1000 + COUNTDOWN_MS - 1)).toBe(1);

    step = advanceCapture(step.phase, 1000 + COUNTDOWN_MS - 1);
    expect(step).toMatchObject({ phase: { kind: 'countdown' }, action: 'none' });
    step = advanceCapture(step.phase, 1000 + COUNTDOWN_MS);
    expect(step).toMatchObject({ phase: { kind: 'recording', setup }, action: 'start' });

    step = toggleCapture(step.phase, null, 9000);
    expect(step).toMatchObject({ phase: { kind: 'review', setup }, action: 'stop' });
    // The button does nothing while the take is being reviewed.
    expect(toggleCapture(step.phase, setup, 9100)).toEqual({ phase: step.phase, action: 'none' });
  });

  it('can cancel the countdown', () => {
    const countdown = toggleCapture(IDLE, setup, 0).phase;
    expect(toggleCapture(countdown, null, 100)).toEqual({ phase: IDLE, action: 'none' });
  });

  it('stops a forgotten recording', () => {
    const recording = advanceCapture(toggleCapture(IDLE, setup, 0).phase, COUNTDOWN_MS).phase;
    expect(advanceCapture(recording, COUNTDOWN_MS + MAX_RECORDING_MS - 1).action).toBe('none');
    expect(advanceCapture(recording, COUNTDOWN_MS + MAX_RECORDING_MS)).toMatchObject({
      phase: { kind: 'review' },
      action: 'stop',
    });
  });
});

describe('recordingFileName', () => {
  it('ends with _<count>.json, as the counter test loader expects', () => {
    const name = recordingFileName('normal', 'Dani', 20, new Date(2026, 0, 5, 9, 7, 3));
    expect(name).toBe('normal-dani-20260105-090703_20.json');
    expect(/_(\d+)\.json$/.exec(name)?.[1]).toBe('20');
  });

  it('turns any alias into a safe slug', () => {
    expect(slug('  José Ñandú! ')).toBe('jose-nandu');
    expect(slug('a/b\\c:d')).toBe('a-b-c-d');
    expect(slug('😀')).toBe('anon');
    expect(slug('x'.repeat(50))).toHaveLength(20);
  });
});

describe('scenarios', () => {
  it('have unique ids that are already safe for file names', () => {
    const ids = SCENARIOS.map((scenario) => scenario.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(slug(id)).toBe(id);
  });

  it('falls back to the first one for an unknown id', () => {
    expect(findScenario('nope')).toBe(SCENARIOS[0]);
  });
});

describe('take summary', () => {
  it('measures duration, fps and how often a person was found', () => {
    const summary = summarizeTake(frames(301, 100 / 3, 240));
    expect(summary.durationMs).toBeCloseTo(10_000);
    expect(summary.fps).toBeCloseTo(30);
    expect(summary.personRatio).toBeCloseTo(240 / 301);
  });

  it('handles an empty take', () => {
    expect(summarizeTake([])).toEqual({ durationMs: 0, frameCount: 0, personRatio: 0, fps: null });
  });

  it('warns about short, empty or slow takes', () => {
    expect(takeWarnings(summarizeTake(frames(301, 100 / 3)))).toEqual([]);
    expect(takeWarnings(summarizeTake(frames(30, 100 / 3)))).toHaveLength(1);
    expect(takeWarnings(summarizeTake(frames(301, 100 / 3, 100)))[0]).toContain('33 %');
    expect(takeWarnings(summarizeTake(frames(151, 1000 / 15)))[0]).toContain('15 fps');
  });
});
