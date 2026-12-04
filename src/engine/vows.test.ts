/** Vows (spec 17, #194): taken and set aside in the bivouac, stacking a royal jelly multiplier, fulfilled once for good. */
import { describe, expect, it } from 'vitest';
import { apply, cellsWithin, disclosure, jellyGain, keyOf, permits, TUNING, VOWS, type GameState, type VowId } from './engine';
import { acted, all, cleared, conquered, inBivouac, scenario, throughBivouac, unsealed, vowed, vowsSetAside, type Step } from './scenario.test-helper';

/** The first `n` ordinary qliphoth (no sanctum), nearest the Heart first, conquered (`conquered`). */
const conqueredFirst =
  (n: number): Step =>
  (s) => {
    const cells = cellsWithin(s.hive.maxRadius).filter((c) => {
      const at = s.hive.cells[keyOf(c)];
      return at?.kind === 'sealed' && at.sanctum === null;
    });
    return conquered(...cells.slice(0, n))(s);
  };

/** A first hive past ☿ and ♀, in tending: ready to swarm. */
const ready = (): GameState => scenario(unsealed('Mercury', 'Venus'));

describe('taking and setting aside vows', () => {
  it('lists the four vows, each with its royal jelly multiplier', () => {
    expect(VOWS.map((v) => v.id)).toEqual(['Regrowth', 'Hardening', 'Wards', 'Weight']);
    for (const v of VOWS) expect(TUNING.vows[v.id].jelly).toBeGreaterThan(1);
  });

  it('a vow is taken in the bivouac, and set aside there', () => {
    const s = scenario(unsealed('Mercury', 'Venus'), inBivouac(), vowed('Weight', 'Regrowth'));
    expect(s.vows.taken).toEqual(['Weight', 'Regrowth']);
    const aside = apply(s, { type: 'setVow', vow: 'Weight', taken: false, at: 0 });
    expect(aside.vows.taken).toEqual(['Regrowth']);
  });

  it('is refused outside the bivouac, and waits there in a session', () => {
    const s = ready();
    expect(permits(s, { type: 'setVow', vow: 'Weight', taken: true })).toEqual({ refused: true });
    expect(apply(s, { type: 'setVow', vow: 'Weight', taken: true, at: 0 })).toBe(s);
  });

  it('taking a vow already taken, or setting aside one not taken, is refused', () => {
    const s = scenario(unsealed('Mercury', 'Venus'), inBivouac(), vowed('Weight'));
    expect(permits(s, { type: 'setVow', vow: 'Weight', taken: true })).toEqual({ refused: true });
    expect(permits(s, { type: 'setVow', vow: 'Wards', taken: false })).toEqual({ refused: true });
  });

  it('vows stay taken across swarms until set aside', () => {
    const s = scenario(unsealed('Mercury', 'Venus'), inBivouac(), vowed('Hardening'), acted({ type: 'found', at: 0 }), throughBivouac());
    expect(s.vows.taken).toEqual(['Hardening']);
  });
});

describe('the royal jelly multiplier', () => {
  const twoConquests = (...steps: Parameters<typeof scenario>) => scenario(...steps, conqueredFirst(2));

  it('a vow multiplies the jelly a swarm pays by its multiplier; stacked vows multiply', () => {
    const plain = jellyGain(twoConquests(unsealed('Mercury', 'Venus')));
    expect(plain.toNumber()).toBe(2);
    const bound = (...ids: Parameters<typeof vowed>) => jellyGain(twoConquests(unsealed('Mercury', 'Venus'), inBivouac(), vowed(...ids), acted({ type: 'found', at: 0 }))).toNumber();
    const { Weight, Regrowth } = TUNING.vows;
    expect(bound('Weight')).toBe(Math.floor(2 * Weight.jelly));
    expect(bound('Weight', 'Regrowth')).toBe(Math.floor(2 * Weight.jelly * Regrowth.jelly));
  });
});

/** Through the bivouac, bound by `vows`. */
const boundBy = (...vows: VowId[]): Step => all(inBivouac(), vowed(...vows), acted({ type: 'found', at: 0 }));

describe('disclosure', () => {
  it('vows are not disclosed until a hive conquers every cell it maps', () => {
    const s = ready();
    expect(disclosure(s)).not.toContain('vows');
    expect(s.grimoire.appeared).not.toContain('Vows');
  });

  it('a hive that conquers every cell it maps discloses vows, with their Grimoire entry, for good', () => {
    const s = scenario(unsealed('Mercury', 'Venus'), cleared);
    expect(s.grimoire.appeared).toContain('Vows');
    expect(disclosure(s)).toContain('vows');
    expect(disclosure(scenario(unsealed('Mercury', 'Venus'), cleared, throughBivouac()))).toContain('vows');
  });
});

describe('fulfilled', () => {
  it('a hive bound by a vow that conquers every cell it maps fulfils it, for good', () => {
    const s = scenario(unsealed('Mercury', 'Venus'), boundBy('Weight', 'Wards'), cleared);
    expect(s.vows.fulfilled).toEqual(['Weight', 'Wards']);
    expect(s.grimoire.appeared).toContain('Fulfilled');
  });

  it('a hive not cleared fulfils nothing, nor does clearing a hive with no vow taken', () => {
    expect(scenario(unsealed('Mercury', 'Venus'), boundBy('Weight'), conqueredFirst(1)).vows.fulfilled).toEqual([]);
    const plain = scenario(unsealed('Mercury', 'Venus'), cleared);
    expect(plain.vows.fulfilled).toEqual([]);
    expect(plain.grimoire.appeared).not.toContain('Fulfilled');
  });

  it('its reward takes effect from the next hive founded, and stays when the vow is set aside', () => {
    const s = scenario(unsealed('Mercury', 'Venus'), boundBy('Weight'), cleared);
    expect(s.vows.rewards).toEqual([]);
    const next = scenario(unsealed('Mercury', 'Venus'), boundBy('Weight'), cleared, inBivouac(), vowsSetAside('Weight'), acted({ type: 'found', at: 0 }));
    expect(next.vows).toEqual({ taken: [], fulfilled: ['Weight'], rewards: ['Weight'] });
  });

  it('a vow is fulfilled once ever: taken again and fulfilled again, it is listed once', () => {
    const s = scenario(unsealed('Mercury', 'Venus'), boundBy('Weight'), cleared, inBivouac(), acted({ type: 'found', at: 0 }), cleared);
    expect(s.vows.fulfilled).toEqual(['Weight']);
  });
});
