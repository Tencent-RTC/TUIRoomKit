/**
 * Formats a duration in milliseconds as a clock string, clamped at zero.
 * Matches the edu mock: mm:ss under one hour, hh:mm:ss under one day, and
 * from one day on `"${formatDays(n)} hh:mm:ss"` (e.g. "31 天 00:08:52").
 * Without `formatDays`, days fall back to a padded numeric prefix.
 */
export function formatDurationToClock(
  durationMs: number,
  formatDays?: (days: number) => string,
): string {
  const seconds = Math.max(0, Math.floor(durationMs / 1000));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  const mmss = `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
  const hhmmss = `${String(hours).padStart(2, '0')}:${mmss}`;
  if (days > 0) {
    const label = formatDays ? formatDays(days) : String(days).padStart(2, '0');
    return formatDays ? `${label} ${hhmmss}` : `${label}:${hhmmss}`;
  }
  return hours > 0 ? hhmmss : mmss;
}

/** Formats a timestamp. A missing or invalid value returns an empty string. */
export function formatTimestampToTime(
  timestamp: number | Date | null | undefined,
  format = 'MM-DD HH:mm',
): string {
  if (timestamp == null) {
    return '';
  }
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const padStart = (value: number, length = 2) => value.toString().padStart(length, '0');

  const replacements: Record<string, string> = {
    YYYY: date.getFullYear().toString(),
    YY: (date.getFullYear() % 100).toString().padStart(2, '0'),
    MM: padStart(date.getMonth() + 1),
    DD: padStart(date.getDate()),
    HH: padStart(date.getHours()),
    hh: padStart(date.getHours() % 12),
    mm: padStart(date.getMinutes()),
    ss: padStart(date.getSeconds()),
    A: date.getHours() >= 12 ? 'PM' : 'AM',
  };

  return format.replace(/YYYY|YY|MM|DD|HH|hh|mm|ss|A/g, match => replacements[match]);
}
