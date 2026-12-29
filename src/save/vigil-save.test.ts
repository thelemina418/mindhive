import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { achievementsHeld, advanceTo, vowReadout, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

const MIN = 60_000;
const AT = 15 * MIN;

/** Gamaliel on her last cell after a defeat of Lilith, fallen in a 15-minute session, the report dismissed and the hive swarmed to Samael: in tending, the vow shown. */
const onSamael = (): GameState => {
  const gamaliel = { ...lastCell('gamaliel'), ladder: { shell: 'gamaliel' as const, defeats: [{ shell: 'lilith' as const, vow: 0, credited: 0 }], completions: [], reliquaries: {} } };
  const s = acted(advanceTo(gamaliel, 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT }, { type: 'swarm', at: AT });
};

/** `onSamael` as version 27 saved it, its lists of vows' ids given: those bound, those taken for the next attempt, and those each defeat and completion fell under. */
function v27(vows: readonly string[], nextVows: readonly string[], fell: readonly { shell: string; vows: readonly string[] }[] = [], completions: typeof fell = []): string {
  const { vow: _v, nextVow: _n, ...state } = encode(onSamael()) as Record<string, any>;
  const at = (d: { shell: string }) => ({ ...d, credited: 0 });
  return JSON.stringify({ format: 'hive', version: 27, revision: 1, savedAt: 0, state: { ...state, vows, nextVows, ladder: { ...state.ladder, defeats: fell.map(at), completions: completions.map(at) } } });
}

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 28 of the save: vows in levels, Vigil for Unwalled (spec 06, Vows in levels; #444)', () => {
  it('reads Unwalled as a vow like any other, which version 62 counts', () => {
    const loaded = load(v27(['adamant', 'unwalled'], ['unwalled', 'ascesis'], [{ shell: 'lilith', vows: [] }, { shell: 'samael', vows: ['unwalled'] }], [{ shell: 'gamaliel', vows: ['unwalled', 'adamant'] }]));
    // The attempt begins again bound to no vow (version 37); one taken for the next is kept.
    expect([loaded.vow, loaded.nextVow]).toEqual([0, true]);
    expect(loaded.ladder.defeats.map((d) => d.vow)).toEqual([0, 1]);
    expect(loaded.ladder.completions.map((d) => d.vow)).toEqual([2]);
    expect(achievementsHeld(loaded)).toEqual(['votum']);
    expect(vowReadout(acted(loaded, { type: 'mark', shell: 'samael', at: loaded.clock! }))).toMatchObject({ beaten: true, next: 2 });
  });

  it('keeps a save with no vow', () => {
    const loaded = load(v27([], [], [{ shell: 'lilith', vows: [] }]));
    expect([loaded.vow, loaded.nextVow, loaded.ladder.defeats[0]!.vow]).toEqual([0, false, 0]);
  });

  it('refuses a vow that never was', () => {
    for (const text of [v27([], ['heat']), v27([], [], [{ shell: 'lilith', vows: ['heat'] }])]) expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
  });
});
