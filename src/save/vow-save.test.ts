import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { importBuilt } from './built-import';
import { advanceTo, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { BUILT_V30, fakeStorage } from './store.test-helper';

const MIN = 60_000;
const AT = 15 * MIN;

/** Gamaliel on her last cell after a defeat of Lilith, fallen in a 15-minute session, the report dismissed and the hive swarmed, Adamant and Ascesis taken: in the bivouac. */
const vowed = (): GameState => {
  const gamaliel = { ...lastCell('gamaliel'), ladder: { shell: 'gamaliel' as const, defeats: [{ shell: 'lilith' as const, vows: [], credited: 0 }] } };
  const s = acted(advanceTo(gamaliel, 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  const b = acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT }, { type: 'swarm', at: AT });
  return acted(b, { type: 'takeVow', vow: 'adamant', at: AT }, { type: 'takeVow', vow: 'ascesis', at: AT });
};

const saved = (state: GameState) => JSON.stringify({ format: 'hive', version: 9, revision: 1, savedAt: 0, state: encode(state) });

describe('version 9 of the save: the vows', () => {
  it('keeps the vows taken in the bivouac, and those bound to the attempt after', () => {
    const b = vowed();
    expect(b.bivouac?.vows).toEqual(['adamant', 'ascesis']);
    const store = createSaveStore(fakeStorage());
    expect(store.importText(store.exportText(b))).toEqual({ ok: true, state: b });
    const left = acted(b, { type: 'leaveBivouac', at: AT });
    expect(left.vows).toEqual(['adamant', 'ascesis']);
    expect(store.importText(store.exportText(left))).toEqual({ ok: true, state: left });
  });

  it('refuses a vow that is not one, or one taken twice', () => {
    const b = vowed();
    const left = acted(b, { type: 'leaveBivouac', at: AT });
    const wrong: GameState[] = [
      { ...b, bivouac: { ...b.bivouac!, vows: ['heat'] as never } },
      { ...b, bivouac: { ...b.bivouac!, vows: ['adamant', 'adamant'] } },
      { ...left, vows: ['thin brood'] as never },
      { ...left, ladder: { ...left.ladder, defeats: [...left.ladder.defeats, { shell: 'samael', vows: ['no forts'] as never, credited: 0 }] } },
    ];
    for (const state of wrong) expect(createSaveStore(fakeStorage()).importText(saved(state))).toEqual({ ok: false, refusal: 'unreadable' });
  });

  it('imports a built save bound to no vows', () => {
    expect(importBuilt(JSON.parse(BUILT_V30)).vows).toEqual([]);
  });
});
