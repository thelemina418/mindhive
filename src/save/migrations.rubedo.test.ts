/** Saves across spec 08 (Rubedo, #50): a version-18 save with the Abyss crossed loads straight into Rubedo. */
import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { fakeStorage, KEY } from './store.test-helper';
import { arcOf, goal } from '../engine/engine';
import { besideSupernals } from '../engine/abyss.test-helper';

/**
 * A game just past the crossing, as version 18 wrote it. A field a later
 * version adds is filled in by its migration, so the blob is marked 18.
 */
function crossedV18(): string {
  const state = { ...besideSupernals().state, abyssCrossed: true };
  const blob = JSON.parse(createSaveStore(fakeStorage()).exportText(state));
  return JSON.stringify({ ...blob, version: 18 });
}

describe('a version-18 save with the Abyss crossed', () => {
  it('loads straight into Rubedo, its Goal read from the Rubedo list', () => {
    const loaded = createSaveStore(fakeStorage({ [KEY]: crossedV18() })).load()!;
    expect(arcOf(loaded)).toBe('Rubedo');
    expect(loaded.hive.maxRadius).toBe(4);
    expect(goal(loaded)).toBe('Place Sol where its qi reaches the Heart');
  });

  it('imports into Rubedo', () => {
    const imported = createSaveStore(fakeStorage()).importText(crossedV18());
    expect(imported.ok && arcOf(imported.state)).toBe('Rubedo');
  });
});
