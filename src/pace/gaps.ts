/** The pacing law (00-overview.md): no stretch longer than this without something new. */
export const MAX_GAP_HOURS = 2;

export interface Gap {
  readonly from: string;
  readonly to: string;
  readonly fromHours: number;
  readonly toHours: number;
}

/**
 * Every stretch of more than `MAX_GAP_HOURS` credited hours with no new
 * milestone, counting the start of the run (0h) and its end (`endHours`) as
 * bounds. `reached` must be in credited-hour order.
 */
export function findGaps(
  reached: readonly { readonly label: string; readonly hours: number }[],
  endHours: number,
): Gap[] {
  const points = [{ label: 'start', hours: 0 }, ...reached, { label: 'end of run', hours: endHours }];
  const gaps: Gap[] = [];
  for (const [i, b] of points.entries()) {
    const a = points[i - 1];
    if (a && b.hours - a.hours > MAX_GAP_HOURS) {
      gaps.push({ from: a.label, to: b.label, fromHours: a.hours, toHours: b.hours });
    }
  }
  return gaps;
}
