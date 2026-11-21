/** Default span of credited hours: the end of Nigredo in progression-map.md. */
export const DEFAULT_HOURS = 15;

/** Reads the span of credited hours from `--hours N` or `--hours=N`. */
export function parseHours(argv: readonly string[]): number {
  let raw: string | undefined;
  for (const [i, a] of argv.entries()) {
    if (a === '--hours') raw = argv[i + 1];
    else if (a.startsWith('--hours=')) raw = a.slice('--hours='.length);
  }
  if (raw === undefined) return DEFAULT_HOURS;
  const hours = Number(raw);
  if (!Number.isFinite(hours) || hours <= 0) throw new Error(`--hours must be a positive number, got "${raw}"`);
  return hours;
}
