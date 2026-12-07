/**
 * The bivouac's panel (spec 06, UI): its groups, each a list of rows in the
 * ledger's `name · number · effect` form with one button each. Every number
 * is a pure engine readout, and every button asks `permits`, so it is drawn
 * disabled where the engine would refuse it. The shells open come first;
 * the vows (once disclosed) and the Queen powers join as groups of their own
 * (`GROUPS`). No control acts on more than one row.
 */
import { ladderReadout, permits, type Action, type GameState, type Intent, type ShellReadout } from '../engine/engine';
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

/** The panel's groups, in order. Later groups (the vows, the Queen powers) are added here. */
export const GROUPS: readonly BivouacGroup[] = [{ name: 'Shells', rows: (s) => ladderReadout(s).map(shellRow) }];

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
    </section>
  );
}
