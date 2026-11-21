/** The pacing law (00-overview.md): no stretch longer than this without something new. */
export const MAX_GAP_HOURS = 2;

/** A credited-hour point on the timeline: a milestone, or the run's start or end. */
export interface Point {
  readonly label: string;
  readonly hours: number;
}

/** A stretch between two consecutive points. */
export interface Gap {
  readonly from: Point;
  readonly to: Point;
}

/**
 * Every stretch of more than `MAX_GAP_HOURS` credited hours with no new
 * milestone, counting the start of the run (0h) and its end (`endHours`) as
 * bounds. `reached` must be in credited-hour order.
 */
export function findGaps(reached: readonly Point[], endHours: number): Gap[] {
  const points: Point[] = [{ label: 'start', hours: 0 }, ...reached, { label: 'end of run', hours: endHours }];
  const gaps: Gap[] = [];
  const point = ({ label, hours }: Point): Point => ({ label, hours });
  for (const [i, to] of points.entries()) {
    const from = points[i - 1];
    if (from && to.hours - from.hours > MAX_GAP_HOURS) gaps.push({ from: point(from), to: point(to) });
  }
  return gaps;
}
