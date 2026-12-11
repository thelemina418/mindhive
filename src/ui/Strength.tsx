/**
 * The strength section (spec 05, UI) of the column's tending panel (#322),
 * under the buildings section, shown once the first level can be
 * afforded (`showsStrength`): it renders `strengthReadout`, one row per kind
 * in the ledger's `name · number · effect` form (`Stingers · 3 · strike ×1.5
 * · 21 → 31.5/s`, `Brood · 2 · hatching ×1.5 · 0.8 → 1.3/min`), each with one button carrying its price. Every button asks
 * `permits`, so it is drawn disabled when the honey doesn't cover it and in
 * focus and breathers. One level a click: no control buys more.
 */
import { permits, strengthReadout, type Action, type GameState, type LevelReadout } from '../engine/engine';
import { D, fmt, perSecond } from '../engine/num';
import { sender } from './send';

export interface StrengthProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** A rate as `perSecond` writes it, without its `/s`: the readout's before, and its after's number. */
const bare = (n: number): string => perSecond(n).replace(/\/s$/, '');

/** One kind's effect, its rate per its readout's unit: `strike ×1.5 · 21 → 31.5/s`, `hatching ×1.5 · 0.8 → 1.3/min`. */
export const effectLine = (r: LevelReadout): string => `${r.effect} ×${r.factor} · ${bare(r.before)} → ${bare(r.after)}/${r.unit}`;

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
            <button type="button" aria-label={`${r.name}, next level, ${fmt(D(r.price))} honey`} disabled={permits(s, { type: 'buyLevel', kind: r.kind }) !== true} onClick={() => send({ type: 'buyLevel', kind: r.kind })}>
              {fmt(D(r.price))} honey
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
