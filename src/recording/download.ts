import type { Recording } from '../types';

export function downloadRecording(recording: Recording, fileName: string): void {
  const blob = new Blob([JSON.stringify(recording)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // The browser may still be reading the blob right after click().
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
