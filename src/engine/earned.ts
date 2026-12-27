/**
 * What the attempt in progress has earned, or would, as the sheet that
 * confirms a swarm lists it (spec 06, Between shells; #579): its bounty, what
 * taking every cell pays, the reliquaries' royal jelly, and the renown of the
 * Hero who leads it. All of it was paid as it was earned (`play`); nothing is
 * paid by the swarm. Pure.
 */
import { fallen } from './front';
import { renownAt, renownFrom } from './hero-trees';
import { bountyNow, completed, completionPays, paid, pastTheGate } from './ladder';
import { shellOf } from './shells';
import type { GameState, HeroId } from './state';

/** An amount of the attempt's, and whether it has been earned: one not earned is lost by leaving. */
export interface Earned {
  readonly amount: number;
  readonly earned: boolean;
}

/** What the attempt has earned. */
export interface AttemptEarned {
  /** The shell's bounty, in royal jelly. */
  readonly bounty: Earned;
  /** What taking its every cell pays, in royal jelly; null where it has paid before this attempt, or pays nothing. */
  readonly completion: Earned | null;
  /** The reliquaries this attempt has taken, and the royal jelly in them. */
  readonly reliquaries: { readonly taken: number; readonly jelly: number };
  /** The renown its Hero earns; null with no Hero, or one that has banished the shell before. */
  readonly renown: (Earned & { readonly hero: HeroId }) | null;
  /** The royal jelly earned in all. */
  readonly jelly: number;
}

/** What `state`'s attempt has earned so far, and what it would leave unearned. */
export function attemptEarned(state: GameState): AttemptEarned {
  const { ladder, hero } = state;
  const { tally } = state.hive;
  const fell = fallen(state);
  const last = ladder.defeats.length - 1;
  const bounty = { amount: fell ? paid(ladder.defeats, last) : bountyNow(state), earned: fell };
  const whole = tally.completionJelly > 0;
  const completion = whole ? { amount: tally.completionJelly, earned: true } : pastTheGate(state) || completed(state, ladder.shell) ? null : { amount: completionPays(shellOf(state)), earned: false };
  const won = fell ? renownAt(ladder.defeats, last) : hero === null ? null : { hero: hero.id, renown: renownFrom(state, hero.id, ladder.shell) };
  return {
    bounty,
    completion,
    reliquaries: { taken: tally.reliquaries, jelly: tally.reliquaryJelly },
    renown: won === null || won.renown === 0 ? null : { hero: won.hero, amount: won.renown, earned: fell },
    jelly: (fell ? bounty.amount : 0) + (whole ? tally.completionJelly : 0) + tally.reliquaryJelly,
  };
}
