/**
 * The sheet that lists every key (spec 02, Keys; #524, #650), opened by `?` or
 * the map's `Keys`: in groups, the session's first, each key only once what it
 * acts on is disclosed. It holds the switch that turns the single keys off.
 * Styled in keys.css.
 */
import type { Signal } from '@preact/signals';
import { buildingsHere, hasPollen, shellOf, showsHeroes, showsWalls, slotReadouts, type Action, type GameState } from '../engine/engine';
import { Modal } from './Modal';

/** The keys of one line, and what they do. `to` is a run of keys, by its first and last. */
interface Line {
  readonly keys: readonly string[];
  readonly to?: string;
  readonly does: string;
}

/** The lines, grouped: `tree` and `almanac`, whether the crossroads and the other screens are there yet. */
function groupsOf(s: GameState, tree: boolean, almanac: boolean): readonly { readonly name: string; readonly lines: readonly Line[] }[] {
  const when = (on: boolean, ...lines: readonly Line[]): readonly Line[] => (on ? lines : []);
  const slots = showsHeroes(s) ? slotReadouts(s).length : 0;
  return [
    {
      name: 'Session',
      lines: [
        { keys: ['g'], does: 'Begin focus; in a session pause, and go on' },
        { keys: ['Shift', 'g'], does: 'End the session, or return from a breather' },
        { keys: ['n'], does: 'Change the plan' },
        { keys: ['z'], does: 'Take the breather' },
      ],
    },
    {
      name: 'In tending',
      lines: [
        { keys: ['1'], to: String(buildingsHere(s).length), does: 'Raise a building, in the panel’s order' },
        ...when(hasPollen(shellOf(s)), { keys: ['r'], does: 'Research' }),
        ...when(slots > 0, { keys: ['j', 'k', 'l'].slice(0, slots), does: 'Set off a Hero ability, on the Inspector’s cell if it asks for one' }),
        { keys: ['a'], does: 'The next aim' },
        ...when(showsWalls(s), { keys: ['t'], does: 'Stop at the thorns, or go past them' }),
        { keys: ['b'], does: 'The beeline to a cell' },
        { keys: ['w'], does: 'The Works for a cell' },
        { keys: ['x', 'Del'], does: 'Take down a cell’s Work, once confirmed' },
        ...when(Boolean(s.second?.hive), { keys: ['s'], does: 'Swap to the other hive' }),
      ],
    },
    {
      name: 'Go to',
      lines: [
        { keys: ['m'], does: 'The map; from the crossroads Esc too' },
        { keys: ['p'], does: 'The panel, and back' },
        ...when(
          tree,
          { keys: ['q'], does: 'Round the crossroads and the hives' },
          { keys: ['c'], does: 'The crossroads, and back' },
          { keys: ['u'], does: 'Queen powers' },
          { keys: ['o'], does: 'The Oak' },
        ),
        ...when(showsHeroes(s), { keys: ['i'], does: 'The Hero' }),
        ...when(almanac, { keys: ['e'], does: 'Round the Hive, the Almanac and the Grimoire' }),
        { keys: [','], does: 'The Settings' },
        { keys: ['?'], does: 'This list' },
      ],
    },
    {
      name: 'On the map',
      lines: [
        { keys: ['←', '→', '↑', '↓'], does: 'Walk the cells, the panel or the crossroads' },
        { keys: ['Enter'], does: 'Keep a cell in the Inspector, or let it go' },
        { keys: ['h'], does: 'The Heart, then the hollow’s' },
        { keys: ['f'], does: 'The front, a cell a press' },
        { keys: ['d'], does: 'The hollow’s next demon' },
        { keys: ['+', '-', '0'], does: 'Closer, further, the whole map' },
      ],
    },
  ];
}

/** The keys that go the other way with Shift, in words: `a, d and f`. */
function backWords(tree: boolean, almanac: boolean): string {
  const keys = ['a', 'd', ...(almanac ? ['e'] : []), 'f', ...(tree ? ['q'] : [])];
  return `${keys.slice(0, -1).join(', ')} and ${keys.at(-1)}`;
}

export interface KeySheetProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  tree: boolean;
  almanac: boolean;
  open: Signal<boolean>;
}

export function KeySheet({ state: s, dispatch, now, tree, almanac, open }: KeySheetProps) {
  if (!open.value) return null;
  const close = () => (open.value = false);
  return (
    <Modal class="report-modal" card="report keys" label="Keys" kind="keys" onDismiss={close} opensOn=".keys-close">
      <h2>Keys</h2>
      <div class="key-groups">
        {groupsOf(s, tree, almanac).map(({ name, lines }) => (
          <section key={name}>
            <h3 class="label">{name}</h3>
            <dl>
              {lines.map(({ keys, to, does }) => (
                <div key={does}>
                  <dt>
                    {keys.map((k) => (
                      <kbd key={k}>{k}</kbd>
                    ))}
                    {to !== undefined && (
                      <>
                        {' to '}
                        <kbd>{to}</kbd>
                      </>
                    )}
                  </dt>
                  <dd>{does}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <p class="keys-back">{`With Shift, ${backWords(tree, almanac)} go the other way.`}</p>
      <div class="keys-foot">
        <button type="button" aria-pressed={s.keys} onClick={() => dispatch({ type: 'setKeys', on: !s.keys, at: now() })}>
          {`Single keys · ${s.keys ? 'on' : 'off'}`}
        </button>
        <button type="button" class="keys-close" onClick={close}>
          Close
        </button>
      </div>
    </Modal>
  );
}
