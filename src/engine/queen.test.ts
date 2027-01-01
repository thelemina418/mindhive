import { describe, expect, it } from 'vitest';
import { NO_BUILDINGS } from './state';
import { advance, advanceTo, apply, initialState, leverReadout, attemptHoney, jellyGiven, NO_QUEEN, permits, PLANETS, powersHeld, queenGives, queenReadout, storesReadout, type GameState, type Power, type ShellId } from './engine';
import { acted } from './cadence.test-helper';
import { climbedTo, fallAndSwarm } from './climb.test-helper';
import { lastCell, lastHeart } from './ground.test-helper';
import { D } from './num';
import { TUNING } from './tuning';

const MIN = 60_000;
const AT = 15 * MIN;

/** Lilith fallen with nothing beaten before it: the first tending on Gamaliel, with Lilith's bounty of 30 jelly. */
const tended = (): GameState => fallAndSwarm(lastHeart());

/** Propylaia fallen the same way: the first tending on Lilith, with Propylaia's first bounty of 15 jelly. */
const firstTended = (): GameState => fallAndSwarm(lastCell('propylaia'));

/** `tended()` with `jelly` royal jelly: a store many defeats would bring, which no cheap play reaches. */
const withJelly = (jelly: number): GameState => ({ ...tended(), jelly: D(jelly) });

const buy = (s: GameState, ...powers: Power[]): GameState => acted(s, ...powers.map((power) => ({ type: 'buyPower' as const, power, at: s.clock! })));

/** The powers on offer at the first tending on the shell above `shell`, each by its building. */
const offeredPast = (shell: ShellId): string[] => queenReadout(fallAndSwarm(climbedTo(shell))).map((r) => r.kind);

describe('buying a Queen power (spec 09, What lasts)', () => {
  it('spends the price in jelly and raises that planet’s power one level', () => {
    const bought = buy(tended(), 'Venus');
    expect(bought.queen).toEqual({ ...NO_QUEEN, Venus: 1 });
    expect(bought.jelly.toNumber()).toBe(25);
  });

  it('costs 5 jelly, × 1.6 for each level it has, in whole jelly: 5, 8, 13, 20, 33', () => {
    const prices: number[] = [];
    let s = withJelly(5 + 8 + 13 + 20 + 33);
    for (let i = 0; i < 5; i++) {
      prices.push(queenReadout(s).find((r) => r.planet === 'Mars')!.price);
      s = buy(s, 'Mars');
    }
    expect(prices).toEqual([5, 8, 13, 20, 33]);
    expect(s.jelly.toNumber()).toBe(0);
    // Another power's price is its own.
    expect(queenReadout(s).find((r) => r.planet === 'Sun')!.price).toBe(5);
  });

  it('is refused when the jelly falls short of the price', () => {
    const once = { ...buy(tended(), 'Venus'), jelly: D(7) };
    expect(permits(once, { type: 'buyPower', power: 'Venus' })).toEqual({ refused: true });
    expect(apply(once, { type: 'buyPower', power: 'Venus', at: AT })).toBe(once);
  });

  it('is offered in any tending, mid-attempt included, and waits in focus', () => {
    const rich = withJelly(1000);
    expect(permits(rich, { type: 'buyPower', power: 'Sun' })).toBe(true);
    const focus = acted(rich, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: AT });
    expect(permits(focus, { type: 'buyPower', power: 'Sun' })).toEqual({ waits: 'focus' });
  });

  it('starts every game with none held, for every planet and for the honey a hive begins with', () => {
    expect(initialState().queen).toEqual(NO_QUEEN);
    expect(Object.keys(NO_QUEEN).sort()).toEqual([...PLANETS, 'stores'].sort());
    expect(powersHeld(initialState())).toBeNull();
  });
});

describe('the powers on offer (spec 09, What lasts)', () => {
  it('are those of the buildings met: four on Propylaia, ♄’s with Lilith, ☽’s with Gamaliel', () => {
    expect(queenReadout(initialState()).map((r) => r.planet)).toEqual(['Sun', 'Venus', 'Jupiter', 'Mars']);
    expect(offeredPast('propylaia')).toEqual(['heart', 'nursery', 'lodge', 'armoury', 'chandlery']);
    expect(offeredPast('lilith')).toEqual(['heart', 'nursery', 'lodge', 'armoury', 'chandlery', 'shrine']);
  });

  it('stay on offer on a shell that has no use for them, once met', () => {
    const back = acted(tended(), { type: 'mark', shell: 'propylaia', at: AT }, { type: 'swarm', at: AT });
    // The ladder of `tended` never beat Propylaia; Lilith's fall alone keeps the Chandlery met.
    expect(back.ladder.shell).toBe('propylaia');
    expect(queenReadout(back).map((r) => r.kind)).toContain('chandlery');
  });

  it('☿’s with Samael, where the Dance floor is met (#485)', () => {
    const before = { ...climbedTo('gamaliel'), jelly: D(1000) };
    expect(queenReadout(before).map((r) => r.planet)).not.toContain('Mercury');
    expect(permits(before, { type: 'buyPower', power: 'Mercury' })).toEqual({ refused: true });
    const s = { ...fallAndSwarm(climbedTo('samael')), jelly: D(1000) };
    expect(queenReadout(s).map((r) => r.planet)).toContain('Mercury');
    expect(permits(s, { type: 'buyPower', power: 'Mercury' })).toBe(true);
  });

  it('are three first levels for Propylaia’s bounty, of the five on offer', () => {
    const b = firstTended();
    expect(b.jelly.toNumber()).toBe(15);
    expect(queenReadout(b).every((r) => r.price === 5 && r.affordable)).toBe(true);
    const spent = buy(b, 'Venus', 'Sun', 'Mars');
    expect(queenReadout(spent).some((r) => r.affordable)).toBe(false);
  });
});

/** `s` with its four first buildings and a chandlery raised, on honey enough, and played fifteen minutes: every caste at work. */
const working = (): GameState => {
  // Levels of the Armoury's power held already, or Gamaliel's ground turns all a new hive strikes (#483).
  const rich = { ...withJelly(1000), queen: { ...NO_QUEEN, Mars: 3 }, honey: D(1e6) };
  const raised = acted(rich, ...(['armoury', 'nursery', 'armoury', 'chandlery'] as const).map((building) => ({ type: 'raise' as const, building, at: AT })));
  const s = acted(raised, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: AT });
  return acted(advanceTo(s, 2 * AT), { type: 'endFocus', at: 2 * AT }, { type: 'dismiss', at: 2 * AT });
};

describe('what a power does (spec 09, What lasts)', () => {
  it('multiplies its lever by 3 a level: 1, 3, 9', () => {
    expect([0, 1, 2].map((n) => queenGives({ ...NO_QUEEN, Sun: n }, 'Sun'))).toEqual([1, 3, 9]);
    expect(TUNING.queen.gives).toBe(3);
  });

  it('acts at once, mid-attempt: the honey and the strike the panel reads are × 3 as it is bought', () => {
    const s = working();
    const now = (x: GameState, kind: string) => leverReadout(x).find((r) => r.kind === kind)!.now;
    expect(now(s, 'armoury')).toBeGreaterThan(0);
    expect(now(buy(s, 'Sun'), 'heart') / now(s, 'heart')).toBeCloseTo(3, 6);
    expect(now(buy(s, 'Mars'), 'armoury') / now(s, 'armoury')).toBeCloseTo(3, 6);
  });

  it('♀’s multiplies the whole hatching, the hive’s own and the nurses’', () => {
    const hatched = (s: GameState) => {
      const focus = acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: s.clock! });
      return advance(focus, 60, 'focus').hive.brood - s.hive.brood;
    };
    // With no Nursery, and with one.
    expect(hatched(buy(withJelly(10), 'Venus')) / hatched(withJelly(10))).toBeCloseTo(3, 9);
    const s = working();
    expect(hatched(buy(s, 'Venus')) / hatched(s)).toBeCloseTo(3, 1);
  });

  it('is kept by the swarm, and a lever’s changes nothing an attempt starts with', () => {
    const plain = acted(withJelly(1000), { type: 'swarm', at: AT });
    const left = acted(buy(withJelly(1000), 'Venus', 'Sun'), { type: 'swarm', at: AT });
    expect(left.queen).toEqual({ ...NO_QUEEN, Venus: 1, Sun: 1 });
    expect(left.honey).toEqual(plain.honey);
    expect(left.hive.brood).toBe(plain.hive.brood);
  });
});

describe('the power over the honey a new hive begins with (spec 09, What lasts)', () => {
  const swarmed = (s: GameState): GameState => acted(s, { type: 'swarm', at: AT });

  it('gives every later hive × 10 a level, and the hive under way nothing', () => {
    const s = withJelly(1000);
    const twice = buy(s, 'stores', 'stores');
    expect(twice.honey).toEqual(s.honey);
    const next = swarmed(twice);
    expect(next.honey.toNumber()).toBe(100 * attemptHoney(next.ladder.shell));
    expect(swarmed(s).honey.toNumber()).toBe(attemptHoney(next.ladder.shell));
    // Bought again in that hive, it waits for the one after.
    expect(buy(next, 'stores').honey).toEqual(next.honey);
  });

  it('costs what the others do, and counts in the jelly given', () => {
    const s = buy(withJelly(1000), 'stores', 'stores');
    expect(s.jelly.toNumber()).toBe(1000 - 5 - 8);
    expect(jellyGiven(s.queen)).toBe(13);
    expect(permits({ ...s, jelly: D(12) }, { type: 'buyPower', power: 'stores' })).toEqual({ refused: true });
  });

  it('reads as the next hollow, and what a hive there would begin with', () => {
    expect(storesReadout(tended()).shell).toBe('samael');
    const s = { ...buy(withJelly(1000), 'stores'), mark: 'gamaliel' as const };
    const r = storesReadout(s);
    expect(r).toEqual({ level: 1, gives: 10, next: 100, shell: r.shell, before: 10 * attemptHoney(r.shell), after: 100 * attemptHoney(r.shell), price: 8, affordable: true });
    expect(swarmed(s).ladder.shell).toBe(r.shell);
    expect(swarmed(s).honey.toNumber()).toBe(r.before);
  });
});

describe('the Queen powers’ readout (spec 09, What lasts)', () => {
  it('names each for its building, with what it gives now and with the next level', () => {
    const rows = queenReadout(buy(withJelly(10), 'Venus'));
    expect(rows.map(({ kind, word, level, gives, next, price, affordable }) => ({ kind, word, level, gives, next, price, affordable }))).toEqual([
      { kind: 'heart', word: 'honey', level: 0, gives: 1, next: 3, price: 5, affordable: true },
      { kind: 'nursery', word: 'hatching', level: 1, gives: 3, next: 9, price: 8, affordable: false },
      { kind: 'lodge', word: 'raising cells', level: 0, gives: 1, next: 3, price: 5, affordable: true },
      { kind: 'armoury', word: 'strike', level: 0, gives: 1, next: 3, price: 5, affordable: true },
      { kind: 'chandlery', word: 'wax', level: 0, gives: 1, next: 3, price: 5, affordable: true },
      { kind: 'shrine', word: 'magic', level: 0, gives: 1, next: 3, price: 5, affordable: true },
    ]);
  });

  it('reads as `after` what the hive makes once it is bought', () => {
    const s = working();
    for (const row of queenReadout(s)) {
      const bought = queenReadout(buy(s, row.planet)).find((r) => r.planet === row.planet)!;
      expect(bought.before, row.kind).toBeCloseTo(row.after, 9);
    }
    const hatching = queenReadout(s).find((r) => r.kind === 'nursery')!;
    expect(hatching.after / hatching.before).toBeCloseTo(3, 9);
  });

  it('says which wait for their building', () => {
    const waits = (s: GameState) => queenReadout(s).filter((r) => !r.raised).map((r) => r.kind);
    // A swarm raises each building as it lands, so none waits.
    expect(waits(tended())).toEqual([]);
    // The Heart always stands, and a hive hatches with no Nursery.
    expect(waits({ ...tended(), buildings: NO_BUILDINGS })).toEqual(['lodge', 'armoury', 'chandlery', 'shrine']);
  });

  it('reads the powers held in one line', () => {
    expect(powersHeld(buy(withJelly(1000), 'Venus', 'Venus', 'Sun'))).toBe('honey ×3 · hatching ×9');
  });
});
