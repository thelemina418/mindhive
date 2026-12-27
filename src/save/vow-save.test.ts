import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { importBuilt } from './built-import';
import { advanceTo, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { BUILT_V30, fakeStorage } from './store.test-helper';

const MIN = 60_000;
const AT = 15 * MIN;

/** Gamaliel on her last cell after a defeat of Lilith, fallen in a 15-minute session, the hive swarmed by itself to Samael, the report dismissed, Gamaliel marked, and Adamant and Ascesis taken for the next attempt: in tending. */
const vowed = (): GameState => {
  const gamaliel = { ...lastCell('gamaliel'), ladder: { shell: 'gamaliel' as const, defeats: [{ shell: 'lilith' as const, vows: {}, credited: 0 }], completions: [], reliquaries: {} } };
  const s = acted(advanceTo(gamaliel, 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
  const b = acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT });
  return acted(b, { type: 'mark', shell: 'gamaliel', at: AT }, { type: 'takeVow', vow: 'adamant', level: 1, at: AT }, { type: 'takeVow', vow: 'ascesis', level: 1, at: AT });
};

const saved = (state: GameState) => JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode(state) });

describe('version 9 of the save: the vows', () => {
  it('keeps the vows taken for the next attempt, and those bound to it after the swarm', () => {
    const b = vowed();
    expect(b.nextVows).toEqual({ adamant: 1, ascesis: 1 });
    const store = createSaveStore(fakeStorage());
    expect(store.importText(store.exportText(b))).toEqual({ ok: true, state: b });
    const left = acted(b, { type: 'swarm', at: AT });
    expect(left.vows).toEqual({ adamant: 1, ascesis: 1 });
    expect(store.importText(store.exportText(left))).toEqual({ ok: true, state: left });
  });

  it('refuses a vow that is not one, or one at no level', () => {
    const b = vowed();
    const left = acted(b, { type: 'swarm', at: AT });
    const wrong: GameState[] = [
      { ...b, nextVows: { heat: 1 } as never },
      { ...b, nextVows: { adamant: null } as never },
      { ...left, vows: { 'thin brood': 1 } as never },
      { ...left, ladder: { ...left.ladder, defeats: [...left.ladder.defeats, { shell: 'samael', vows: { 'no forts': 1 } as never, credited: 0 }] } },
    ];
    for (const state of wrong) expect(createSaveStore(fakeStorage()).importText(saved(state))).toEqual({ ok: false, refusal: 'unreadable' });
  });

  it('imports a built save bound to no vows', () => {
    expect(importBuilt(JSON.parse(BUILT_V30)).vows).toEqual({});
  });
});
