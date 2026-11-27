/**
 * The pacing law (00-overview.md) as #55 settled it for the pace report: no
 * stretch longer than this without something new.
 */
export const MAX_GAP_HOURS = 3;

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
 * Every stretch between consecutive points, judged per hive (#63): each hive
 * from its founding (the start of the run, or the swarm that founded it) to
 * the swarm that ended it, or the end of the run (`endHours`) for the last.
 * A milestone counts toward the hive it was reached in, one reached at the
 * swarm toward the hive the swarm ends. `reached` must be in credited-hour
 * order, and `swarms` the hours of each swarm, in order.
 */
export function stretches(reached: readonly Point[], endHours: number, swarms: readonly number[] = []): Gap[] {
  const bounds: Point[] = [
    { label: 'start', hours: 0 },
    ...swarms.map((hours, i) => ({ label: `swarm ${i + 1}`, hours })),
    { label: 'end of run', hours: endHours },
  ];
  const point = ({ label, hours }: Point): Point => ({ label, hours });
  const out: Gap[] = [];
  for (const [i, from] of bounds.slice(0, -1).entries()) {
    const to = bounds[i + 1]!;
    const points = [from, ...reached.filter((p) => p.hours > from.hours && p.hours <= to.hours), to];
    for (const [j, b] of points.entries()) {
      const a = points[j - 1];
      if (a) out.push({ from: point(a), to: point(b) });
    }
  }
  return out;
}

/**
 * Every stretch (`stretches`) of more than `MAX_GAP_HOURS` credited hours
 * with no new milestone, but those from `citrinitas` on, the hour ♄ was
 * unsealed, which the Citrinitas check judges per hive to the Abyss crossed (`checks.ts`, #30).
 */
export function findGaps(reached: readonly Point[], endHours: number, swarms: readonly number[] = [], citrinitas = Infinity): Gap[] {
  return stretches(reached, endHours, swarms).filter((g) => g.from.hours < citrinitas && g.to.hours - g.from.hours > MAX_GAP_HOURS);
}
