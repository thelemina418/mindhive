import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { achievementsHeld, advanceTo, permits, vowReadout, type Defeat, type GameState, type Vows } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { lastCell, staysOn } from '../engine/ground.test-helper';
import { begunAgain, everyHero, fakeStorage, KEY } from './store.test-helper';

const MIN = 60_000;
const AT = 15 * MIN;

/** Gamaliel on her last cell after a defeat of Lilith, fallen in a 15-minute session, the hive swarmed by itself to Samael, the report dismissed: in tending, the vows shown. */
const onSamael = (): GameState => {
  const gamaliel = { ...lastCell('gamaliel'), ladder: { shell: 'gamaliel' as const, defeats: [{ shell: 'lilith' as const, vows: {}, credited: 0 }], completions: [], reliquaries: {} } };
  const s = acted(advanceTo(gamaliel, 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  // Auto-swarm, version 54's, is off in every older save.
  return staysOn(acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT }));
};

/** `vows` as version 27 kept them: a list of ids, Vigil's place held by Unwalled. */
const listed = (vows: Vows): string[] => Object.keys(vows).map((v) => (v === 'vigil' ? 'unwalled' : v));

/** `state` as version 27 saved it: each list of vows (bound, for the next attempt, and each defeat's and completion's) a list of ids, with Unwalled for Vigil. */
function v27(state: GameState): string {
  const old = (d: Defeat) => ({ ...d, vows: listed(d.vows) });
  const ladder = { ...state.ladder, defeats: state.ladder.defeats.map(old), completions: state.ladder.completions.map(old) };
  return JSON.stringify({ format: 'hive', version: 27, revision: 1, savedAt: 0, state: { ...(encode(state) as object), vows: listed(state.vows), nextVows: listed(state.nextVows), ladder } });
}

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 28 of the save: vows in levels, Vigil for Unwalled (spec 06, Vows in levels; #444)', () => {
  it('reads Unwalled taken as Vigil I, and each other vow taken at level I', () => {
    const state = { ...onSamael(), vows: { adamant: 1, vigil: 1 }, nextVows: { vigil: 1, ascesis: 1 } };
    const loaded = load(v27(state));
    // The attempt begins again bound to no vow (version 37); those taken for the next are kept.
    expect(loaded.vows).toEqual({});
    expect(loaded.nextVows).toEqual({ vigil: 1, ascesis: 1 });
    expect(loaded).toEqual(begunAgain({ ...state, plan: { ...state.plan, planet: null } }));
  });

  it('counts a shell defeated under Unwalled as fulfilled under Vigil I: Vigil II open, and Votum still held', () => {
    const s = onSamael();
    const state = { ...s, ladder: { ...s.ladder, defeats: [...s.ladder.defeats, { shell: 'samael' as const, vows: { vigil: 1 }, credited: 0 }], completions: [{ shell: 'gamaliel' as const, vows: { vigil: 1, adamant: 1 }, credited: 0 }] } };
    const loaded = load(v27(state));
    expect(loaded.ladder).toEqual(everyHero(state.ladder));
    const marked = acted(loaded, { type: 'mark', shell: 'gamaliel', at: loaded.clock! });
    expect(vowReadout(marked)?.vows[1]).toMatchObject({ vow: 'vigil', open: 2 });
    expect(permits(marked, { type: 'takeVow', vow: 'vigil', level: 2 })).toBe(true);
    expect(achievementsHeld(loaded)).toEqual(['votum']);
  });

  it('keeps a save with no vow', () => {
    const state = onSamael();
    expect(load(v27(state))).toEqual(begunAgain({ ...state, plan: { ...state.plan, planet: null } }));
  });

  it('round-trips vows at their levels', () => {
    const state = { ...onSamael(), vows: { adamant: 2 }, nextVows: { adamant: 3, vigil: 2 } };
    const store = createSaveStore(fakeStorage());
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(28);
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
  });

  it('refuses a vow that is not one, or a level that is not whole and from I to III', () => {
    const state = onSamael();
    const store = createSaveStore(fakeStorage());
    const wrong: GameState[] = [
      { ...state, vows: { unwalled: 1 } as never },
      { ...state, nextVows: { adamant: 0 } },
      { ...state, nextVows: { adamant: 4 } },
      { ...state, vows: { vigil: 1.5 } },
      { ...state, nextVows: ['adamant'] as never },
      { ...state, ladder: { ...state.ladder, defeats: [{ shell: 'lilith', vows: { heat: 1 } as never, credited: 0 }] } },
    ];
    for (const s of wrong) expect(store.importText(JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode(s) }))).toEqual({ ok: false, refusal: 'unreadable' });
  });
});
