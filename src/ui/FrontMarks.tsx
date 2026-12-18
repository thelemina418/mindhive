/**
 * The strike across edges, written plainly on the map (spec 02, The tended
 * hive, Seen on the map; #341) until the redraw (#345): on each edge of the
 * front, the soldiers striking across it against how many may (`4/4`); on
 * each elite of hers, its kind, from the first tending; on the cell the push
 * points at, the soldiers harrying it. On a shell that sends husks (#344),
 * on each of the hive's cells of the front its walls standing full against
 * what it can hold (`2/3`), and on each cell a husk flies at, `husk · 5 s`.
 * Each carries data attributes for tests and the measure script.
 */
import { elitesOf, frontWalls, strikePlanOf, type GameState, type Shell } from '../engine/engine';
import { centre } from './geometry';

/** A cell's centre on the map, by its key. */
const centreOf = (key: string) => {
  const [q, r] = key.split(',').map(Number);
  return centre({ q: q!, r: r! });
};

/** Where an edge's count is written: on the wall between its two cells, a little toward hers. */
function edgePoint(from: string, to: string): { x: number; y: number } {
  const [a, b] = [centreOf(from), centreOf(to)];
  return { x: a.x + (b.x - a.x) * 0.55, y: a.y + (b.y - a.y) * 0.55 };
}

/** The map's plain marks of the strike on `state`'s front, and of `shell`'s elites; the front's are left out where `faint` (the bivouac). */
export function FrontMarks({ state, shell, faint }: { state: GameState; shell: Shell; faint: boolean }) {
  const plan = faint ? null : strikePlanOf(state);
  const elites = Object.entries(elitesOf(shell)).filter(([key]) => state.map.cells[key]?.side === 'shell');
  const lead = plan?.lead ?? null;
  const walls = faint ? [] : frontWalls(state);
  const husks = faint ? [] : state.husks.flying;
  return (
    <g class="front-marks" aria-hidden="true">
      {elites.map(([key, kind]) => {
        const c = centreOf(key);
        return (
          <text key={`elite-${key}`} class="elite" data-elite={kind} data-at={key} x={c.x.toFixed(2)} y={(c.y + 11).toFixed(2)}>
            {kind}
          </text>
        );
      })}
      {plan?.front.flatMap((cell) =>
        cell.edges.map((e) => {
          const p = edgePoint(e.from, cell.key);
          return (
            <text key={`${e.from}>${cell.key}`} class={e.soldiers > 0 ? 'edge striking' : 'edge'} data-edge={`${e.from}>${cell.key}`} data-soldiers={e.soldiers} data-may={e.may} x={p.x.toFixed(2)} y={p.y.toFixed(2)}>
              {`${e.soldiers}/${e.may}`}
            </text>
          );
        }),
      )}
      {walls.map((w) => {
        const c = centreOf(w.key);
        return (
          <text key={`walls-${w.key}`} class={w.stands ? 'walls' : 'walls weak'} data-walls={w.key} data-full={w.full} data-holds={w.holds} x={c.x.toFixed(2)} y={(c.y + 11).toFixed(2)}>
            {`${w.full}/${w.holds}`}
          </text>
        );
      })}
      {husks.map((h, i) => {
        const c = centreOf(h.target);
        return (
          <text key={`husk-${i}`} class="husk" data-husk={h.target} data-left={h.left} x={c.x.toFixed(2)} y={(c.y - 9).toFixed(2)}>
            {`husk · ${h.left} s`}
          </text>
        );
      })}
      {plan && lead !== null && plan.harriers > 0 && (
        <text class="harried" data-harried={lead} data-harriers={plan.harriers} x={centreOf(lead).x.toFixed(2)} y={(centreOf(lead).y - 9).toFixed(2)}>
          {`harried · ${plan.harriers}`}
        </text>
      )}
    </g>
  );
}
