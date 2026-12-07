import { describe, expect, it } from 'vitest';
import { advanceTo, apply, bees, blessing, carriedReadout, CONCEPTS, grantName, grimoireEntries, hatchingNow, HEART, holdsNurses, permits, planetReadout, posts, TUNING, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';

/** ♃'s level 3, where it grants the nurse: three hours. */
const JUPITER_3 = 3 * 3600;

/** `state` with ♃ credited `seconds`: hours play could reach, spread to keep the test fast. */
const jupiter = (seconds: number, state: GameState = habited()): GameState => ({ ...state, planetTime: { ...state.planetTime, Jupiter: seconds } });

describe('the nurse granted (spec 07, The options)', () => {
  it('is ♃’s level 3 option, named by its caste', () => {
    expect(TUNING.options).toContainEqual({ planet: 'Jupiter', level: 3, grant: { type: 'caste', caste: 'nurse' } });
    expect(grantName({ type: 'caste', caste: 'nurse' })).toBe('nurse');
    expect(planetReadout(jupiter(JUPITER_3)).find((p) => p.planet === 'Jupiter')!.granted).toEqual([{ type: 'caste', caste: 'nurse' }]);
    expect(carriedReadout(jupiter(JUPITER_3))).toEqual(['♃ Jupiter · level 3 · nurse']);
  });

  it('is held from ♃’s level 3', () => {
    expect(holdsNurses(jupiter(JUPITER_3 - 1))).toBe(false);
    expect(holdsNurses(jupiter(JUPITER_3))).toBe(true);
  });

  it('the Grimoire lists its entry, after Nectary, from the level that grants it', () => {
    const listed = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    expect(listed(jupiter(JUPITER_3 - 1))).not.toContain('Nurse');
    expect(listed(jupiter(JUPITER_3))).toContain('Nurse');
    expect(CONCEPTS.indexOf('Nurse')).toBe(CONCEPTS.indexOf('Nectary') + 1);
  });
});

describe('the nurse share (spec 07, The kinds and the caste)', () => {
  it('starts at 0', () => {
    expect(habited().orders.nurses).toBe(0);
  });

  it('is refused before ♃’s level 3 and set in tending after it', () => {
    const before = jupiter(JUPITER_3 - 1);
    expect(permits(before, { type: 'setNurses', nurses: 10 })).toEqual({ refused: true });
    expect(apply(before, { type: 'setNurses', nurses: 10, at: 0 })).toBe(before);
    expect(acted(jupiter(JUPITER_3), { type: 'setNurses', nurses: 10, at: 0 }).orders).toMatchObject({ soldiers: 35, nurses: 10 });
  });

  it('takes 0 to 100 in steps of 5, with soldiers and nurses at most 100 between them', () => {
    const held = jupiter(JUPITER_3);
    expect(permits(held, { type: 'setNurses', nurses: 7 })).toEqual({ refused: true });
    expect(permits(held, { type: 'setNurses', nurses: 65 })).toBe(true);
    expect(permits(held, { type: 'setNurses', nurses: 70 })).toEqual({ refused: true });
    const nursed = acted(held, { type: 'setNurses', nurses: 65, at: 0 });
    expect(permits(nursed, { type: 'setCastes', soldiers: 40 })).toEqual({ refused: true });
    expect(permits(nursed, { type: 'setCastes', soldiers: 30 })).toBe(true);
  });
});

const MIN = 60_000;

/** `state` after a whole untimed session of `minutes`, begun at `at` (ms), ended and its report closed. */
function session(state: GameState, at: number, minutes: number): GameState {
  const begun = acted(advanceTo(state, at), { type: 'beginFocus', habit: 'h1', minutes: null, at });
  const end = at + minutes * MIN;
  const played = advanceTo(begun, end);
  const ended = played.session.mode === 'focus' ? acted(played, { type: 'endFocus', at: end }) : played;
  return acted(ended, { type: 'dismiss', at: end });
}

/** `state` with the caste mix set to `soldiers` and `nurses` in tending at `at`, the nurses cleared first so the two never pass 100. */
function mixed(state: GameState, soldiers: number, nurses: number, at: number): GameState {
  let s = state.orders.nurses === 0 ? state : acted(state, { type: 'setNurses', nurses: 0, at });
  if (s.orders.soldiers !== soldiers) s = acted(s, { type: 'setCastes', soldiers, at });
  return nurses === 0 ? s : acted(s, { type: 'setNurses', nurses, at });
}

describe('the nurses at work (spec 07, The kinds and the caste)', () => {
  it('a new hive has none, and the castes read workers, soldiers and nurses', () => {
    expect(bees(habited())).toEqual({ total: 400, workers: 260, soldiers: 140, nurses: 0 });
  });

  it('each nurse adds `nurse.hatch` bees/s to the hatching, so the brood grows faster', () => {
    const held = jupiter(JUPITER_3);
    const nursed = acted(held, { type: 'setNurses', nurses: 50, at: 0 });
    const plain = session(held, 0, 180);
    const tended = session(nursed, 0, 180);
    expect(bees(tended).nurses).toBeGreaterThan(0);
    expect(tended.hive.brood).toBeGreaterThan(plain.hive.brood);
    // The hatching readout counts the nurses posted now: each adds its hatch before the multipliers.
    const nurses = bees(tended).nurses;
    expect(hatchingNow(tended) - hatchingNow({ ...tended, hive: { ...tended.hive, nurseBrood: 0 } })).toBeCloseTo(nurses * TUNING.nurse.hatch * blessing(tended, 'Jupiter'), 9);
  });

  it('never loses a bee of any caste when the mix changes', () => {
    let s = acted(jupiter(JUPITER_3), { type: 'setNurses', nurses: 30, at: 0 }, { type: 'setCastes', soldiers: 60, at: 0 });
    let before = bees(s);
    const mixes: [number, number][] = [[10, 20], [0, 0], [65, 35], [5, 5]];
    for (const [i, [soldiers, nurses]] of mixes.entries()) {
      s = session(s, i * 200 * MIN, 180);
      const now = bees(s);
      expect(now.workers).toBeGreaterThanOrEqual(before.workers);
      expect(now.soldiers).toBeGreaterThanOrEqual(before.soldiers);
      expect(now.nurses).toBeGreaterThanOrEqual(before.nurses);
      before = now;
      s = mixed(s, soldiers, nurses, (i * 200 + 180) * MIN);
    }
  });

  it('reaches the nurse share by hatching, with the soldiers held at theirs', () => {
    let s = acted(jupiter(JUPITER_3), { type: 'setNurses', nurses: 20, at: 0 });
    for (let i = 0; i < 40; i++) s = session(s, i * 200 * MIN, 180);
    const b = bees(s);
    expect(Math.abs(b.nurses - Math.floor(b.total * 0.2))).toBeLessThanOrEqual(1);
    expect(Math.abs(b.soldiers - Math.floor(b.total * 0.35))).toBeLessThanOrEqual(1);
  });

  it('are posted at the Heart, and nowhere else', () => {
    const s = session(acted(jupiter(JUPITER_3), { type: 'setNurses', nurses: 50, at: 0 }), 0, 180);
    const nurses = bees(s).nurses;
    expect(posts(s)[HEART]!.nurses).toBe(nurses);
    expect(Object.entries(posts(s)).filter(([key, p]) => key !== HEART && p.nurses > 0)).toEqual([]);
  });
});
