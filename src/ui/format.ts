/** Seconds as whole minutes, rounded, for display: the one minutes formatter of the UI. */
export const wholeMinutes = (seconds: number): number => Math.round(seconds / 60);

/** Seconds as a span of time, to the minute: `40 min` under an hour, else `4h 10m`, or `14h` on the hour. */
export function span(seconds: number): string {
  const minutes = wholeMinutes(seconds);
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
