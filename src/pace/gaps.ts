/**
 * The pacing law (00-overview.md) as #55 settled it for the pace report: no
 * stretch longer than this without something new.
 */
export const MAX_GAP_HOURS = 3;

/**
 * The credited hours the report's checks judge: the first hive. The first
 * swarm is due at 8–10h, and after it cells outrun allowance and milestones
 * thin out by design (notes-55-core-model.md).
 */
export const JUDGED_HOURS = 10;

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
 * milestone within 0–`JUDGED_HOURS`, counting the start of the run (0h) and
 * its end (`endHours`) as bounds. A stretch running past `JUDGED_HOURS` is
 * cut there, and milestones after it are not counted. `reached` must be in
 * credited-hour order.
 */
export function findGaps(reached: readonly Point[], endHours: number): Gap[] {
  const cut = endHours > JUDGED_HOURS;
  const end: Point = cut ? { label: `${JUDGED_HOURS}h`, hours: JUDGED_HOURS } : { label: 'end of run', hours: endHours };
  const points: Point[] = [{ label: 'start', hours: 0 }, ...reached.filter((p) => !cut || p.hours < JUDGED_HOURS), end];
  const gaps: Gap[] = [];
  const point = ({ label, hours }: Point): Point => ({ label, hours });
  for (const [i, to] of points.entries()) {
    const from = points[i - 1];
    if (from && to.hours - from.hours > MAX_GAP_HOURS) gaps.push({ from: point(from), to: point(to) });
  }
  return gaps;
}
