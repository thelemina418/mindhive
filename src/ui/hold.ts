/**
 * The held-glyph gesture (spec 12, The held glyph; spec 16): picking a glyph up from the
 * allowance, a sigil allowance or a cell, putting it down, placing, moving and
 * swapping it, by click or by drag. Pure: each press, release, drop and return
 * gives the next hold and the actions to dispatch. `App` wires its signals and
 * `dispatch` to it.
 *
 * `permits` (through `placingIntent`) decides whether a glyph may go to a cell;
 * this module adds no placement rule. Whether any remain to pick up is UI-side
 * (`remaining`, `remainingSigils`): picking up is not an engine action.
 */
import { availableVarieties, CATALOGUE, keyOf, permits, remaining, remainingSigils, waitsFor, type Action, type GameState, type Hex, type Planet, type SigilKind, type Variety } from '../engine/engine';
import { inspectedCell, type Inspected } from './Inspector';
import { placing, placingIntent } from './preview';

/** A glyph picked up from the allowance, a sigil from its allowance, or whatever is on a cell of the hive. */
export type Picked =
  | { readonly from: 'allowance'; readonly variety: Variety }
  | { readonly from: 'sigils'; readonly sigil: SigilKind }
  | { readonly from: 'cell'; readonly cell: Hex };

/** The gesture's UI state: what is picked up, what is being dragged, and what the Inspector shows. Never saved. */
export interface Hold {
  readonly picked: Picked | null;
  readonly drag: Picked | null;
  readonly inspected: Inspected | null;
}

/** A transition's result: the next hold, and the actions to dispatch, in order. */
export interface Step extends Hold {
  readonly actions: readonly Action[];
}

/** Whether the player may arrange the hive now: placing waits for nothing (not in focus, a breather or the bivouac). */
const arranging = (state: GameState): boolean => waitsFor(state, 'place') === null;

/** The glyph shown as held: the one dragged, else the one picked, and nothing while placing waits. */
export function shownOf(state: GameState, hold: Pick<Hold, 'picked' | 'drag'>): Picked | null {
  return arranging(state) ? (hold.drag ?? hold.picked) : null;
}

/** Whether `glyph` can go to `cell` now: the engine permits placing, moving or swapping it there. */
export const canGo = (state: GameState, glyph: Picked, cell: Hex): boolean => permits(state, placingIntent(state, glyph, cell)) === true;

/** Whether any of `source` is left to pick up. Only an allowance runs out; a cell's glyph is always there to lift. */
function remains(state: GameState, source: Picked): boolean {
  if (source.from === 'allowance') return remaining(state, CATALOGUE[source.variety].planet) > 0;
  if (source.from === 'sigils') return remainingSigils(state, source.sigil) > 0;
  return true;
}

/** The gesture's transitions from `hold` in `state`, each action stamped `at`. */
export function gesture(state: GameState, hold: Hold, at: number) {
  const arranges = arranging(state);
  // While placing waits nothing is held, though what was picked stays picked.
  const held = arranges ? hold.picked : null;
  const step = (change: Partial<Hold> = {}, ...actions: Action[]): Step => ({ ...hold, ...change, actions });
  /** A glyph picked up from the hive goes back to the allowance. */
  const putBack = (cell: Hex): Step => step({ picked: null }, { type: 'remove', cell, at });
  /** Targets `cell` (spec 15), only when the engine permits it. */
  const targets = (cell: Hex): Action[] => (permits(state, { type: 'target', cell }) === true ? [{ type: 'target', cell, at }] : []);

  /** Picks `source` from its allowance, or puts down the same one, or returns a glyph held from the hive. */
  const pickFrom = (source: Exclude<Picked, { from: 'cell' }>): Step => {
    if (!arranges) return step();
    if (held?.from === 'cell') return putBack(held.cell);
    const same = source.from === 'allowance' ? held?.from === 'allowance' && held.variety === source.variety : held?.from === 'sigils' && held.sigil === source.sigil;
    return step({ picked: same || !remains(state, source) ? null : source });
  };

  return {
    /**
     * A click on `cell`, or a tap when `touch`. Any click inspects the cell, in
     * every mode. A second tap on the inspected cell is a double-click: it
     * targets a qliphah (spec 15) and picks up a glyph (spec 16).
     */
    cell(cell: Hex, touch = false): Step {
      const was = hold.inspected === null ? null : inspectedCell(hold.inspected);
      const again = touch && was !== null && keyOf(was) === keyOf(cell);
      const target = again ? targets(cell) : [];
      if (!arranges) return step({ inspected: cell }, ...target);
      // A glyph or a sigil: either is picked up, moved and swapped alike.
      const glyph = state.hive.contents[keyOf(cell)];
      // A glyph picked up from the hive, clicked onto another glyph: they swap.
      if (glyph && held?.from === 'cell' && canGo(state, held, cell)) return step({ inspected: cell, picked: null }, ...target, placing(state, held, cell, at));
      if (glyph) {
        // A click inspects a glyph and nothing else (spec 16): it puts down the glyph it holds, and a second tap picks it up.
        const same = held?.from === 'cell' && keyOf(held.cell) === keyOf(cell);
        const picked = same ? null : again ? ({ from: 'cell', cell } as const) : hold.picked;
        return step({ inspected: cell, picked }, ...target);
      }
      const place = held && canGo(state, held, cell) ? [placing(state, held, cell, at)] : [];
      return step({ inspected: cell, picked: null }, ...target, ...place);
    },

    /** A double-click on `cell`: it targets a qliphah (spec 15) and, while arranging, picks up a glyph or sigil (spec 16). */
    double(cell: Hex): Step {
      const picks = arranges && state.hive.contents[keyOf(cell)] !== undefined;
      return step(picks ? { picked: { from: 'cell', cell } } : {}, ...targets(cell));
    },

    /** A click on a variety of the planet row: picks it up from the allowance. */
    pick: (variety: Variety): Step => pickFrom({ from: 'allowance', variety }),

    /** A click on a sigil of the planet row: picks it up from its allowance. */
    pickSigil: (sigil: SigilKind): Step => pickFrom({ from: 'sigils', sigil }),

    /**
     * A click on a planet of the row shows it in the Inspector. While arranging it
     * takes back a glyph picked up from the hive, or picks up the planet's one
     * variety; a planet with several expands to them (it is the one inspected),
     * and a second click folds it again.
     */
    planet(planet: Planet): Step {
      const varieties = availableVarieties(state, planet);
      const folds = arranges && held?.from !== 'cell' && varieties[1] !== undefined && hold.inspected === planet;
      const inspected = folds ? null : planet;
      if (!arranges) return step({ inspected });
      if (held?.from === 'cell') return { ...putBack(held.cell), inspected };
      if (varieties.length === 1) return { ...pickFrom({ from: 'allowance', variety: varieties[0]! }), inspected };
      return step({ inspected });
    },

    /** Pressing on a glyph or sigil starts a drag of it, while placing waits for nothing and some is left. */
    press: (source: Picked): Step => step(arranges && remains(state, source) ? { drag: source } : {}),

    /** Releasing a drag over `cell` places, moves or swaps the glyph there, if it can go there, and inspects the cell. */
    drop(cell: Hex): Step {
      const source = arranges ? hold.drag : null;
      if (!source || !canGo(state, source, cell)) return step();
      return step({ picked: null, inspected: cell }, placing(state, source, cell, at));
    },

    /** Releasing a drag from the hive over the planet row takes the glyph off, back into the allowance. */
    returned(): Step {
      const source = arranges ? hold.drag : null;
      return source?.from === 'cell' ? putBack(source.cell) : step();
    },

    /** Any release, or a second finger, ends the drag; a release over a cell or the row has already been handled. */
    release: (): Step => step({ drag: null }),
  };
}

/** The transitions `gesture` gives. */
export type Gesture = ReturnType<typeof gesture>;
