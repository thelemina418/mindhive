/**
 * The build-up order in the Build group (spec 04, The tended hive, Levels;
 * ADR 0025, The panel is rows of marks and bars, #384): one row for each
 * standing building with a level still to build. Its kind's map mark and
 * name; in the bar's place a bar of segments, one a level it can reach as
 * the map draws a bar a level: those built filled, the next filled as far
 * as the builders' work has come, those ordered in outline; the work's numbers (`120 / 300`)
 * once any is ordered or done; and the −/+ that take an entry out of the
 * order or put one in. It is the panel's one row (`MarkRow`). A building in
 * the order carries its turn as the tag after its name (`1st`, `2nd`): the
 * builders work the order from its head. A building at its top level has no row: its
 * level is its cell's reading, in the Inspector. Each row names itself to
 * the pointing (`useRows`), so pointing at it rings its cell. While a focus
 * session or a breather runs the −/+ are gone, their place kept (#386).
 */
import { buildingLevel, levelRows, topLevel, TUNING, type GameState, type Intent } from '../engine/engine';
import { KindMark, LevelBars } from './buildArt';
import { MarkRow, share, Steps } from './MarkRow';

/** A turn in the order as written: `1st`, `2nd`, `3rd`, `4th`. */
export const turn = (n: number): string => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

/** A kind's name as a row's name is written, with its capital. */
const named = (kind: string): string => kind.charAt(0).toUpperCase() + kind.slice(1);

export function BuildUp({ state: s, send }: { state: GameState; send: (intent: Intent) => void }) {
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
        const counted = ordered > 0 || at.work > 0;
        return (
          <MarkRow
            key={r.cell}
            class="building-level"
            row={`level:${r.cell}`}
            reads={[r.kind, r.value, r.effect, nth > 0 ? turn(nth) : null].filter((x) => x !== null).join(' · ')}
            mark={<KindMark kind={kind} />}
            name={named(r.kind)}
            tag={
              nth > 0 && (
                <span class="tag set turn" aria-hidden="true">
                  {turn(nth)}
                </span>
              )
            }
            bar={<LevelBars level={at.level} ordered={ordered} top={topLevel(kind)} part={share(at.work, need)} />}
            count={counted ? String(Math.floor(at.work)) : undefined}
            of={counted ? `/ ${need}` : undefined}
            steps={
              <Steps s={s} send={send} fewer={[`Order one level fewer for the ${r.kind} at ${r.cell}`, { type: 'unorderLevel', cell: r.cell }]} more={[`Order a level for the ${r.kind} at ${r.cell}`, { type: 'orderLevel', cell: r.cell }]} />
            }
          />
        );
      })}
    </div>
  );
}
