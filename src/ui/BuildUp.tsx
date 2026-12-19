/**
 * The build-up order in the Build group (spec 04, The tended hive, Levels;
 * ADR 0025, The panel is rows of marks and bars, #384): one row for each
 * standing building with a level still to build. Its kind's map mark and
 * name; its level as the map's bars, one a level it can reach, those built
 * in ink and those ordered in outline; a bar of the builders' work toward
 * the next level with its numbers (`120 / 300`) once any is ordered or done;
 * and the −/+ that take an entry out of the order or put one in. A building
 * in the order carries its turn after its name (`1st`, `2nd`): the builders
 * work the order from its head. A building at its top level has no row: its
 * level is its cell's reading, in the Inspector. Each row names itself to
 * the pointing (`useRows`), so pointing at it rings its cell. While a focus
 * session or a breather runs the −/+ are gone, their room kept (`StandIn`; #386).
 */
import { buildingLevel, levelRows, permits, topLevel, TUNING, type GameState, type Intent } from '../engine/engine';
import { Bar, KindMark, LevelBars } from './buildArt';
import { inSession, StandIn } from './MarkRow';
import { useRows } from './PanelRows';

/** A turn in the order as written: `1st`, `2nd`, `3rd`, `4th`. */
export const turn = (n: number): string => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

export function BuildUp({ state: s, send }: { state: GameState; send: (intent: Intent) => void }) {
  const ring = useRows();
  const rows = levelRows(s).filter((r) => buildingLevel(s.buildingLevels, r.cell) < topLevel(s.buildings[r.cell]!));
  if (rows.length === 0) return null;
  // The cells of the order, each once, in the order their first entries stand.
  const turns = [...new Set(s.orders.buildUp)];
  return (
    <div class="building-levels" role="group" aria-label="Build-up order">
      {rows.map((r) => {
        const kind = s.buildings[r.cell]!;
        const at = s.buildingLevels[r.cell] ?? { level: 1, work: 0 };
        const ordered = s.orders.buildUp.filter((k) => k === r.cell).length;
        const need = TUNING.raising.work[at.level - 1]!;
        const nth = turns.indexOf(r.cell) + 1;
        const fewer: Intent = { type: 'unorderLevel', cell: r.cell };
        const more: Intent = { type: 'orderLevel', cell: r.cell };
        return (
          <div key={r.cell} class="mark-row building-level" {...ring(`level:${r.cell}`)}>
            <span class="visually-hidden reading">{[r.kind, r.value, r.effect, nth > 0 ? turn(nth) : null].filter((x) => x !== null).join(' · ')}</span>
            <KindMark kind={kind} />
            <span class="name" aria-hidden="true">
              {r.kind}
              {nth > 0 && <sup class="turn">{turn(nth)}</sup>}
            </span>
            <span class="work">
              <LevelBars level={at.level} ordered={ordered} top={topLevel(kind)} />
              <Bar part={at.work / need} />
            </span>
            <span class="count" aria-hidden="true">
              {(ordered > 0 || at.work > 0) && `${Math.floor(at.work)} / ${need}`}
            </span>
            <span class="steps">
              {inSession(s) ? (
                <>
                  <StandIn>−</StandIn>
                  <StandIn>+</StandIn>
                </>
              ) : (
                <>
                  <button type="button" aria-label={`Order one level fewer for the ${r.kind} at ${r.cell}`} disabled={permits(s, fewer) !== true} onClick={() => send(fewer)}>
                    −
                  </button>
                  <button type="button" aria-label={`Order a level for the ${r.kind} at ${r.cell}`} disabled={permits(s, more) !== true} onClick={() => send(more)}>
                    +
                  </button>
                </>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}
