/**
 * The strength section (spec 05, Made exact #343) of the column's tending
 * panel, under the buildings section, shown once a level can be afforded
 * (`showsStrength`): it renders `strengthReadout`, one row per kind in the
 * ledger's `name · number · effect` form (`Foragers · 0 · honey +5% · 0.6 →
 * 0.63/s`), each with three buttons: the next level, the next `SEVERAL`, and
 * all the honey covers. Every button buys one kind only, and asks `permits`,
 * so it is drawn disabled when the honey doesn't cover it and in focus and
 * breathers.
 */
import { permits, SEVERAL, strengthReadout, type Action, type GameState, type LevelReadout, type Levels } from '../engine/engine';
import { D, fmt, perSecond } from '../engine/num';
import { sender } from './send';

export interface StrengthProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** A rate as `perSecond` writes it, without its `/s`, but under 10 to the hundredth, truncated (`0.63`, `2.1`), so a level's 5% of a small rate shows. */
const bare = (n: number): string => (n > 0 && n < 10 ? String(Math.floor(n * 100 + 1e-6) / 100) : perSecond(n).replace(/\/s$/, ''));

/** One kind's effect, the share of its base a level adds and its rate per its readout's unit: `honey +5% · 0.6 → 0.63/s`, `hatching +5% · 12 → 12.6/h`. */
export const effectLine = (r: LevelReadout): string => `${r.effect} +${Math.round(r.adds * 100)}% · ${bare(r.before)} → ${bare(r.after)}/${r.unit}`;

/** A row's three buys: the button's text, its aria-label and the levels it asks for. */
function buys(r: LevelReadout): readonly { text: string; label: string; levels: Levels }[] {
  const honey = (n: number) => `${fmt(D(n))} honey`;
  const all = r.all.levels === 0 ? 'All' : `All · ${r.all.levels} · ${honey(r.all.price)}`;
  const allLabel = `${r.name}, all the honey covers${r.all.levels === 0 ? '' : `, ${r.all.levels} ${r.all.levels === 1 ? 'level' : 'levels'}, ${honey(r.all.price)}`}`;
  return [
    { text: honey(r.price), label: `${r.name}, next level, ${honey(r.price)}`, levels: 1 },
    { text: `${SEVERAL} · ${honey(r.five)}`, label: `${r.name}, next ${SEVERAL} levels, ${honey(r.five)}`, levels: SEVERAL },
    { text: all, label: allLabel, levels: 'all' },
  ];
}

export function Strength({ state: s, dispatch, now }: StrengthProps) {
  const send = sender(s, dispatch, now);
  return (
    <section class="strength" aria-label="Strength">
      <h2 class="section-head">Strength</h2>
      <ul class="strength-kinds">
        {strengthReadout(s).kinds.map((r) => (
          <li key={r.kind} class="strength-kind">
            <span class="strength-readout">
              <span class="name">{r.name}</span> · <span class="value">{r.level}</span> · <span class="effect">{effectLine(r)}</span>
            </span>
            <span class="strength-buys">
              {buys(r).map((b) => (
                <button key={String(b.levels)} type="button" aria-label={b.label} disabled={permits(s, { type: 'buyLevel', kind: r.kind, levels: b.levels }) !== true} onClick={() => send({ type: 'buyLevel', kind: r.kind, levels: b.levels })}>
                  {b.text}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
