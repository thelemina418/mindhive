import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { importBuilt } from './built-import';
import { achievementsHeld, advanceTo, demonsOf, shellOf, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { lastCell, withSecond } from '../engine/ground.test-helper';
import { BUILT_V30, fakeStorage } from './store.test-helper';

const MIN = 60_000;
const AT = 15 * MIN;

/** Gamaliel on her last cell after a defeat of Lilith, fallen in a 15-minute session and the report dismissed, Gamaliel marked, and the vow taken for the next attempt: in tending. */
const vowed = (): GameState => {
  const gamaliel = { ...lastCell('gamaliel'), ladder: { shell: 'gamaliel' as const, defeats: [{ shell: 'lilith' as const, vow: 0, credited: 0 }], completions: [], reliquaries: {} } };
  const s = acted(advanceTo(gamaliel, 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT }, { type: 'mark', shell: 'gamaliel', at: AT }, { type: 'takeVow', at: AT });
};

const saved = (state: unknown, version = SAVE_VERSION) => JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state as GameState) });
const read = (text: string) => createSaveStore(fakeStorage()).importText(text);

/** `s`'s hive as version 61 kept it: bound to `vows`, `nextVows` taken for the next, and no demon on its way back. */
function v61(s: Record<string, any>, vows: unknown, nextVows: unknown): Record<string, any> {
  const { vow: _v, nextVow: _n, hive, ...rest } = s;
  const { returning: _r, ...life } = hive;
  return { ...rest, hive: life, vows, nextVows };
}

describe('version 62 of the save: one vow, in rising levels (spec 09, Made exact; #623)', () => {
  it('keeps the vow taken, the one bound after the swarm, and the demons on their way back', () => {
    const b = vowed();
    expect([b.vow, b.nextVow]).toEqual([0, true]);
    expect(read(saved(b))).toEqual({ ok: true, state: b });
    const left = acted(b, { type: 'swarm', at: AT });
    expect([left.vow, left.nextVow]).toEqual([1, true]);
    const back = { ...left, vow: 6, hive: { ...left.hive, returning: { [Object.keys(demonsOf(shellOf(left)))[0]!]: 299 } } };
    for (const state of [left, back]) expect(read(saved(state))).toEqual({ ok: true, state });
  });

  it('adds up the levels of the vows a shell fell under, no higher than VI, so what they earned stays', () => {
    const s = vowed();
    const fell = (vows: Record<string, number>) => ({ shell: 'lilith', vows, credited: 0 });
    const old = { ...v61(s, { adamant: 2 }, { vigil: 1 }), ladder: { ...s.ladder, defeats: [fell({}), fell({ vigil: 2 }), fell({ adamant: 1, vigil: 1, ascesis: 1 }), fell({ adamant: 3, vigil: 3, ascesis: 1 })], completions: [fell({ ascesis: 1 })] } };
    const { state } = read(saved(old, 61)) as { state: GameState };
    expect(state.ladder.defeats.map((d) => d.vow)).toEqual([0, 2, 3, 6]);
    expect(state.ladder.completions.map((d) => d.vow)).toEqual([1]);
    expect(achievementsHeld(state)).toEqual(expect.arrayContaining(['votum', 'triplex']));
    // The hive under way plays on with none: its ground was laid without one.
    expect([state.vow, state.nextVow, state.hive.returning]).toEqual([0, true, {}]);
  });

  it('does the same for the hive at rest', () => {
    const s = withSecond(lastCell(), 'gamaliel');
    const old = { ...v61(s, {}, {}), second: { ...s.second, hive: v61(s.second!.hive!, { vigil: 1 }, { adamant: 2 }) } };
    expect(read(saved(old, 61))).toEqual({ ok: true, state: { ...s, told: [], second: { ...s.second, hive: { ...s.second!.hive!, vow: 0, nextVow: true } } } });
  });

  it('refuses a level that is not one, and a demon coming back to no cell', () => {
    const b = vowed();
    const at = (vow: unknown) => ({ ...b, ladder: { ...b.ladder, defeats: [{ shell: 'samael', vow, credited: 0 }] } });
    for (const wrong of [{ ...b, vow: 7 }, { ...b, vow: 1.5 }, { ...b, vow: undefined }, { ...b, nextVow: 1 }, at(-1), at({}), { ...b, hive: { ...b.hive, returning: { '99,99': 3 } } }]) expect(read(saved(wrong))).toEqual({ ok: false, refusal: 'unreadable' });
    for (const [vows, nextVows] of [[{ heat: 1 }, {}], [{}, { adamant: 4 }], [{ vigil: 1.5 }, {}]]) expect(read(saved(v61(b, vows, nextVows), 61))).toEqual({ ok: false, refusal: 'unreadable' });
  });

  it('imports a built save bound to no vow', () => {
    expect(importBuilt(JSON.parse(BUILT_V30))).toMatchObject({ vow: 0, nextVow: false });
  });
});
