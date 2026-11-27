import { LOW_FPS_WARNING, SKELETON_SOLID_VISIBILITY } from '../config';
import { KEYPOINT_NAMES } from '../types';
import type { KeypointName, Person } from '../types';

const BONES: readonly (readonly [KeypointName, KeypointName])[] = [
  ['leftEye', 'nose'],
  ['nose', 'rightEye'],
  ['leftShoulder', 'rightShoulder'],
  ['leftShoulder', 'leftElbow'],
  ['leftElbow', 'leftWrist'],
  ['rightShoulder', 'rightElbow'],
  ['rightElbow', 'rightWrist'],
  ['leftShoulder', 'leftHip'],
  ['rightShoulder', 'rightHip'],
  ['leftHip', 'rightHip'],
];

const FONT = 'system-ui, sans-serif';
const FAINT_ALPHA = 0.25;
const SKELETON_COLOR = '#3dffa2';
const RECORDING_COLOR = '#ff5a5a';
const WARNING_COLOR = '#ffb020';

export interface HudData {
  cameraFps: number | null;
  inferenceFps: number | null;
  inferenceMs: number | null;
  recording: { durationMs: number; frameCount: number } | null;
}

interface TextBoxStyle {
  x: number;
  y: number;
  size: number;
  color: string;
  /** Which part of the box `x` refers to. */
  align?: 'left' | 'center' | 'right';
}

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D is not available');
    this.ctx = ctx;
  }

  /** Draws the mirrored video. The canvas matches the video's native size. */
  drawVideo(video: HTMLVideoElement): void {
    const { videoWidth: width, videoHeight: height } = video;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.ctx.save();
    this.ctx.translate(width, 0);
    this.ctx.scale(-1, 1);
    this.ctx.drawImage(video, 0, 0, width, height);
    this.ctx.restore();
  }

  drawSkeleton(person: Person): void {
    const { ctx } = this;
    const { keypoints } = person;
    ctx.save();
    ctx.strokeStyle = SKELETON_COLOR;
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = this.scaled(5);
    ctx.lineCap = 'round';
    for (const [from, to] of BONES) {
      const a = keypoints[from];
      const b = keypoints[to];
      ctx.globalAlpha = alphaFor(Math.min(a.visibility, b.visibility));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (const name of KEYPOINT_NAMES) {
      const point = keypoints[name];
      ctx.globalAlpha = alphaFor(point.visibility);
      ctx.beginPath();
      ctx.arc(point.x, point.y, this.scaled(6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Framing hint, centered above the bottom edge (above the low-fps warning). */
  drawHint(message: string): void {
    this.drawTextBox([message], {
      x: this.canvas.width / 2,
      y: this.canvas.height - this.scaled(140),
      size: this.scaled(34),
      color: '#ffffff',
      align: 'center',
    });
  }

  /** Big countdown number in the middle of the image. */
  drawCountdown(seconds: number): void {
    const { ctx, canvas } = this;
    const size = this.scaled(260);
    ctx.save();
    ctx.font = `800 ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = size / 10;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.strokeText(String(seconds), canvas.width / 2, canvas.height / 2);
    ctx.fillStyle = '#ffe14d';
    ctx.fillText(String(seconds), canvas.width / 2, canvas.height / 2);
    ctx.restore();
    this.drawTextBox(['Ponte en posición…'], {
      x: canvas.width / 2,
      y: canvas.height / 2 + size * 0.6,
      size: this.scaled(34),
      color: '#ffffff',
      align: 'center',
    });
  }

  /** Always-visible meters, recording indicator and low-fps warning. */
  drawHud(hud: HudData): void {
    const { canvas } = this;
    const lowFps = hud.cameraFps !== null && hud.cameraFps < LOW_FPS_WARNING;
    const inferenceMs = hud.inferenceMs === null ? '' : ` (${hud.inferenceMs.toFixed(1)} ms)`;
    const size = this.scaled(22);
    const margin = this.scaled(12);
    this.drawTextBox(
      [
        `Cámara: ${formatFps(hud.cameraFps)} · ${canvas.width}×${canvas.height}`,
        `Inferencia: ${formatFps(hud.inferenceFps)}${inferenceMs}`,
      ],
      { x: margin, y: margin, size, color: lowFps ? WARNING_COLOR : '#ffffff' },
    );
    if (hud.recording) {
      const seconds = (hud.recording.durationMs / 1000).toFixed(1);
      this.drawTextBox([`● GRABANDO ${seconds} s · ${hud.recording.frameCount} cuadros`], {
        x: canvas.width - margin,
        y: margin,
        size,
        color: RECORDING_COLOR,
        align: 'right',
      });
      // Red frame so it is obvious from a few meters away.
      this.ctx.save();
      this.ctx.strokeStyle = RECORDING_COLOR;
      this.ctx.lineWidth = this.scaled(10);
      this.ctx.strokeRect(0, 0, canvas.width, canvas.height);
      this.ctx.restore();
    }
    if (lowFps) {
      this.drawTextBox(['Poca luz o cámara lenta'], {
        x: canvas.width / 2,
        y: canvas.height - this.scaled(60),
        size: this.scaled(28),
        color: WARNING_COLOR,
        align: 'center',
      });
    }
  }

  /** Clears the canvas and shows a centered message (loading, errors). */
  drawFullMessage(lines: readonly string[]): void {
    const { ctx, canvas } = this;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    this.drawTextBox(lines, {
      x: canvas.width / 2,
      y: canvas.height / 2 - this.scaled(40),
      size: this.scaled(30),
      color: '#ffffff',
      align: 'center',
    });
  }

  private drawTextBox(lines: readonly string[], style: TextBoxStyle): void {
    const { ctx } = this;
    const { x, y, size, color, align = 'left' } = style;
    const padding = size * 0.5;
    const lineHeight = size * 1.35;
    ctx.save();
    ctx.font = `600 ${size}px ${FONT}`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    const textWidth = Math.max(...lines.map((line) => ctx.measureText(line).width));
    const boxWidth = textWidth + padding * 2;
    const left = align === 'left' ? x : align === 'right' ? x - boxWidth : x - boxWidth / 2;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(left, y, boxWidth, lines.length * lineHeight + padding);
    ctx.fillStyle = color;
    lines.forEach((line, i) => ctx.fillText(line, left + padding, y + padding + i * lineHeight));
    ctx.restore();
  }

  /** Sizes are designed for 720 px of height; other cameras (480p, 1080p) scale them. */
  private scaled(px: number): number {
    return (px * this.canvas.height) / 720;
  }
}

function alphaFor(visibility: number): number {
  return visibility >= SKELETON_SOLID_VISIBILITY ? 1 : FAINT_ALPHA;
}

export function formatFps(fps: number | null): string {
  return fps === null ? '-- fps' : `${fps.toFixed(1)} fps`;
}
