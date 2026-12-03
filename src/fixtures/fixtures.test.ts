import { describe, expect, it } from 'vitest';
import { FIXTURES, saveText } from './fixtures';
import { createSaveStore } from '../save/store';
import { fakeStorage, KEY } from '../save/store.test-helper';
import { ARC_ORDER, arcOf } from '../engine/arc';

describe('the layout fixtures (#147)', () => {
  it('has one named for every arc, in that arc', () => {
    for (const arc of ARC_ORDER) expect(arcOf(FIXTURES[arc.toLowerCase()]!()), arc).toBe(arc);
  });

  it('has a focus session, a breather and a bivouac, each in its mode', () => {
    expect(FIXTURES.focus!().session.mode).toBe('focus');
    expect(FIXTURES.breather!().breather).not.toBeNull();
    expect(FIXTURES.breather!().session.mode).toBe('breather');
    expect(FIXTURES.bivouac!().bivouac).toBe(true);
  });

  it.each(Object.keys(FIXTURES))('%s loads back from its save text unchanged, its Opening left', (name) => {
    const state = FIXTURES[name]!();
    const loaded = createSaveStore(fakeStorage({ [KEY]: saveText(state) })).load();
    expect(loaded).toEqual(state);
    expect(loaded!.openingSeen).toBe(true);
  });
});
