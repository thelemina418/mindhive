/**
 * The bivouac's panel (spec 06, UI): its groups, each a list of rows in the
 * ledger's `name · number · effect` form with one button each. Every number
 * is a pure engine readout, and every button asks `permits`, so it is drawn
 * disabled where the engine would refuse it. The shells open come first,
 * then the vows (once shown), then the Queen powers (`GROUPS`), then the
 * achievements held (spec 08), readouts with no button, once any is held. No
 * control acts on more than one row.
 */
import { achievementReadout, ladderReadout, permits, queenReadout, showsVows, vowReadout, type Action, type GameState, type Intent, type PowerReadout, type ShellReadout, type VowReadout } from '../engine/engine';
import { D, fmt, perSecond } from '../engine/num';
import { sender } from './send';

/** One row: its readout's three parts and its one button, which sends `intent`. */
export interface BivouacRow {
  readonly key: string;
  readonly name: string;
  readonly number: string;
  readonly effect: string;
  /** The button's words, its accessible name, and whether it reads as pressed (the shell chosen). */
  readonly button: { readonly label: string; readonly name: string; readonly pressed?: boolean };
  readonly intent: Intent;
}

/** One group of the panel: its name and its rows, read from the state. */
export interface BivouacGroup {
  readonly name: string;
  readonly rows: (state: GameState) => readonly BivouacRow[];
}

/** A shell's row: `Samael · not yet defeated · bounty 32`, its button choosing it (`Chosen` once it is). */
export const shellRow = (r: ShellReadout): BivouacRow => ({
  key: r.shell,
  name: r.name,
  number: r.defeats === 0 ? 'not yet defeated' : `defeated ${r.defeats}`,
  effect: `bounty ${r.bounty}`,
  button: { label: r.chosen ? 'Chosen' : 'Choose', name: `Choose ${r.name}`, pressed: r.chosen },
  intent: { type: 'chooseShell', shell: r.shell },
});

/** A vow's row: `Adamant · bounty ×1.5 · shell recovery ×1.5`, its button taking it (`Take`), or setting it aside once taken (`Set aside`). */
export const vowRow = (r: VowReadout): BivouacRow => ({
  key: r.vow,
  name: r.name,
  number: `bounty ×${r.bountyFactor}`,
  effect: r.effect,
  button: r.taken ? { label: 'Set aside', name: `Set aside ${r.name}` } : { label: 'Take', name: `Take ${r.name}` },
  intent: r.taken ? { type: 'setAsideVow', vow: r.vow } : { type: 'takeVow', vow: r.vow },
});

/** A power's measure: a rate a minute as `perSecond` writes it (`0.7`), else whole (`600`). */
const measure = (r: PowerReadout, n: number): string => (r.unit === '/min' ? perSecond(n).replace(/\/s$/, '') : fmt(D(Math.floor(n))));

/** A Queen power's row: `Fecund · 2 · starting brood ×1.5 · 900 → 1350`, its button the next level's price (`20 jelly`), or `Held` once every level is. */
export const powerRow = (r: PowerReadout): BivouacRow => ({
  key: r.power,
  name: r.name,
  number: String(r.level),
  effect: `${r.effect} · ${measure(r, r.before)} → ${measure(r, r.after)}${r.unit}`,
  button: r.price === null ? { label: 'Held', name: `${r.name}, held` } : { label: `${fmt(D(r.price))} jelly`, name: `${r.name}, next level, ${fmt(D(r.price))} jelly` },
  intent: { type: 'buyPower', power: r.power },
});

/** The panel's groups, in order. The vows are drawn once shown (`showsVows`). */
export const GROUPS: readonly BivouacGroup[] = [
  { name: 'Shells', rows: (s) => ladderReadout(s).map(shellRow) },
  { name: 'Vows', rows: (s) => (showsVows(s) ? vowReadout(s).map(vowRow) : []) },
  { name: 'Queen powers', rows: (s) => queenReadout(s).map(powerRow) },
];

export interface BivouacProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

export function BivouacPanel({ state: s, dispatch, now }: BivouacProps) {
  const send = sender(s, dispatch, now);
  return (
    <section class="bivouac" aria-label="Bivouac">
      {GROUPS.map((group) => {
        const rows = group.rows(s);
        return rows.length === 0 ? null : (
          <section key={group.name} class="bivouac-group" aria-label={group.name}>
            <h2 class="label">{group.name}</h2>
            <ul>
              {rows.map((row) => (
                <li key={row.key} class="bivouac-row">
                  <span class="readout">
                    <span class="name">{row.name}</span> · <span class="value">{row.number}</span> · <span class="effect">{row.effect}</span>
                  </span>
                  <button type="button" aria-label={row.button.name} aria-pressed={row.button.pressed} disabled={permits(s, row.intent) !== true} onClick={() => send(row.intent)}>
                    {row.button.label}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <AchievementsHeld state={s} />
    </section>
  );
}

/** The achievements held, under the Queen powers: `Transitus · hatching ×1.05` each, read-only. Nothing with none held. */
function AchievementsHeld({ state }: { state: GameState }) {
  const held = achievementReadout(state);
  return held.length === 0 ? null : (
    <section class="bivouac-group" aria-label="Achievements">
      <h2 class="label">Achievements</h2>
      <ul>
        {held.map((a) => (
          <li key={a.id} class="bivouac-row">
            <span class="readout">
              <span class="name">{a.name}</span> · <span class="effect">{`${a.rate} ×${a.factor}`}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
