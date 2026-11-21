import { describe, expect, it } from 'vitest';
import { CONCEPTS, MILESTONES, PLANET_SYMBOL, type Concept, type Planet } from '../engine/engine';
import { entryFor } from './Grimoire';

// philosophy.md, Words rule 4 (as in copy.test.ts).
const BANNED = [
  'unlock', 'boost', 'enhance', 'powerful', 'synergy', 'seamless', 'journey',
  'unleash', 'harness', 'empower', 'optimize', 'level up', 'amazing',
];

/** Every concept the engine can reveal: the fixed ones, and each planet's milestone entries. */
const ALL: Concept[] = [
  ...CONCEPTS,
  ...(Object.keys(PLANET_SYMBOL) as Planet[]).flatMap((p) => MILESTONES.map((m): Concept => `${p} ${m}`)),
];

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

describe('Grimoire entries', () => {
  for (const concept of ALL) {
    it(`${concept} has a title and a body of at most 80 words, with no banned word or exclamation mark`, () => {
      const { title, body } = entryFor(concept);
      expect(title).not.toBe('');
      expect(words(body)).toBeGreaterThan(0);
      expect(words(body)).toBeLessThanOrEqual(80);
      for (const text of [title, body]) {
        expect(text).not.toContain('!');
        for (const w of BANNED) expect(text.toLowerCase()).not.toContain(w);
      }
    });
  }

  it('names the planet and the level in a variety-to-come entry', () => {
    const { title, body } = entryFor('Sun 3');
    expect(title).toBe('☉ Sun · Lv 3');
    expect(body).toContain('☉');
  });

  it('draws a small diagram for the entries a picture helps', () => {
    for (const concept of ['Heart', 'Route', 'Tint', 'Paths'] as const) expect(entryFor(concept).diagram, concept).toBeTruthy();
  });
});
