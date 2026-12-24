/**
 * Version 14 of the save (ADR 0020): the threshold shell renamed Propylaia.
 * Apart from `migrations.ts` for its length. A state of the wrong shape is
 * passed on for the shape check.
 */
import { isPlain } from './shape';

/** The threshold shell's id and Grimoire entry before ADR 0020 renamed her. */
const OLD_ID = 'naamah';
const OLD_ENTRY = 'Naamah';

/** A version 13 state with Propylaia's id and entry in place of her old ones, wherever a save names a shell or an entry read. */
export function withPropylaia(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const id = (shell: unknown): unknown => (shell === OLD_ID ? 'propylaia' : shell);
  const named = (holder: unknown): unknown => (isPlain(holder) ? { ...holder, shell: id(holder.shell) } : holder);
  const ladder = isPlain(state.ladder) ? { ...state.ladder, shell: id(state.ladder.shell), defeats: Array.isArray(state.ladder.defeats) ? state.ladder.defeats.map(named) : state.ladder.defeats } : state.ladder;
  const grimoire = isPlain(state.grimoire) && Array.isArray(state.grimoire.seen) ? { ...state.grimoire, seen: state.grimoire.seen.map((c: unknown) => (c === OLD_ENTRY ? 'Propylaia' : c)) } : state.grimoire;
  return { ...state, ladder, bivouac: named(state.bivouac), grimoire };
}
