/**
 * The pacing law (progression-map.md): within an attempt, no flat stretch
 * longer than this many credited hours.
 */
export const MAX_GAP_HOURS = 3;

/** A credited-hour point on the timeline: a milestone, or an attempt's start or the run's end. */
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
 * Every stretch between consecutive points, judged per attempt: each from its
 * start (the run's, or the swarm that began it) to the swarm that ended it,
 * or the end of the run (`endHours`) for the last. A milestone counts toward
 * the attempt it was reached in, one reached at a swarm toward the attempt the
 * swarm ends. `reached` must be in credited-hour order, and `swarms` the hours
 * of each swarm, in order. Until the ladder (spec 06) a run is one attempt.
 */
export function stretches(reached: readonly Point[], endHours: number, swarms: readonly number[] = []): Gap[] {
  const bounds: Point[] = [{ label: 'start', hours: 0 }, ...swarms.map((hours, i) => ({ label: `swarm ${i + 1}`, hours })), { label: 'end of run', hours: endHours }];
  const out: Gap[] = [];
  for (const [i, from] of bounds.slice(0, -1).entries()) {
    const to = bounds[i + 1]!;
    const points = [from, ...reached.filter((p) => p.hours > from.hours && p.hours <= to.hours), to];
    for (const [j, b] of points.entries()) {
      const a = points[j - 1];
      if (a) out.push({ from: { label: a.label, hours: a.hours }, to: { label: b.label, hours: b.hours } });
    }
  }
  return out;
}

/** Every flat stretch (`stretches`) longer than `MAX_GAP_HOURS` credited hours. */
export function findGaps(reached: readonly Point[], endHours: number, swarms: readonly number[] = []): Gap[] {
  return stretches(reached, endHours, swarms).filter((g) => g.to.hours - g.from.hours > MAX_GAP_HOURS);
}
