const MAX_ALIAS_LENGTH = 20;

/**
 * <scenario>-<alias>-YYYYMMDD-HHMMSS_<handCount>.json, in local time. The count goes last
 * because the counter's test loader reads the expected count from `_<n>.json`.
 */
export function recordingFileName(
  scenario: string,
  alias: string,
  handCount: number,
  date: Date,
): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  const day = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return `${scenario}-${slug(alias)}-${day}-${time}_${handCount}.json`;
}

/** Lowercase ASCII letters, digits and single dashes; "anon" when nothing is left. */
export function slug(text: string): string {
  const cleaned = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, MAX_ALIAS_LENGTH)
    .replace(/^-+|-+$/g, '');
  return cleaned || 'anon';
}
