/** The story's telling and the tutorial's cards (spec 10, The story, The cards; ADR 0042): what is owed when, each told once. */
import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { advanceTo, cardShown, hallOwed, heartOf, initialState, mayReread, permits, shellOf, storyOwed, type GameState } from './engine';
import { SHELLS, shellById } from './shells';
import type { StoryId } from './story';

const begun = (): GameState => acted(advanceTo(initialState(5), 0), { type: 'seeOpening', at: 0 });

/** `s` with its shell's heart taken, as its defeat leaves it. */
function freed(s: GameState): GameState {
  const heart = heartOf(shellOf(s));
  const cells = { ...s.map.cells, [heart]: { ...s.map.cells[heart]!, side: 'hive' as const } };
  return { ...s, map: { ...s.map, cells }, ladder: { ...s.ladder, defeats: [{ shell: s.ladder.shell, vow: 0, credited: s.credited }] } };
}

describe('the story', () => {
  it('owes nothing of the Gate until its heart is held, then what comes after it, once', () => {
    expect(storyOwed(begun())).toBeNull();
    const s = freed(begun());
    expect(storyOwed(s)).toBe('propylaia-after');
    const heard = acted(s, { type: 'hearStory', at: 0 });
    expect(heard.told).toEqual(['propylaia-after']);
    // Then the Hero found there, whose joining is what is kept of it.
    expect(storyOwed(heard)).toBe('warrior-met');
    const met = acted(heard, { type: 'hearStory', at: 0 });
    expect([met.told, met.heroes.picked]).toEqual([['propylaia-after'], ['warrior']]);
    expect(storyOwed(met)).toBeNull();
    // Then what the crossroads are, as they are opened.
    expect(hallOwed(met)).toBe(true);
    const home = acted(met, { type: 'hearStory', at: 0 });
    expect(home.told).toEqual(['propylaia-after', 'crossroads']);
    expect([hallOwed(home), permits(home, { type: 'hearStory' }) === true]).toEqual([false, false]);
  });

  it('tells what the crossroads are to a hive past the Gate already, and to none before it or in a session', () => {
    expect(hallOwed(begun())).toBe(false);
    const past = acted(freed(begun()), { type: 'hearStory', at: 0 }, { type: 'hearStory', at: 0 });
    expect(hallOwed(acted(past, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }))).toBe(false);
    expect([mayReread(past, 'crossroads'), mayReread(acted(past, { type: 'hearStory', at: 0 }), 'crossroads')]).toEqual([false, true]);
  });

  it('tells of a hollow as the hive comes to it, before the Hero met there, and not once it has been freed', () => {
    const past = acted(freed(begun()), { type: 'hearStory', at: 0 }, { type: 'hearStory', at: 0 });
    const there = acted(past, { type: 'swarm', at: 0 });
    expect([there.ladder.shell, storyOwed(there)]).toEqual(['lilith', 'lilith-before']);
    expect([mayReread(there, 'lilith-before'), mayReread(there, 'lilith-after')]).toEqual([false, false]);
    const heard = acted(there, { type: 'hearStory', at: 0 });
    expect([heard.told, storyOwed(heard)]).toEqual([['propylaia-after', 'lilith-before'], null]);
    expect(mayReread(heard, 'lilith-before')).toBe(true);
    const won = freed(heard);
    const both = { ...won, ladder: { ...won.ladder, defeats: [...heard.ladder.defeats, ...won.ladder.defeats] } };
    expect(storyOwed(both)).toBe('lilith-after');
    // Freed once, a fresh one of it tells nothing before.
    expect(storyOwed({ ...there, ladder: { ...there.ladder, defeats: both.ladder.defeats, reliquaries: {} }, heroes: { ...there.heroes, picked: ['warrior', 'architect'] } })).toBeNull();
  });

  it('tells of every hollow to Mellivora, before it and after it is freed, and of none past it yet (#347)', () => {
    const base = freed(begun());
    const all = { ...base, heroes: { ...base.heroes, picked: ['warrior', 'architect', 'matriarch'] as const } };
    for (const { id } of SHELLS.filter((s) => s.place >= 0 && s.place <= shellById('ghagsheblah').place)) {
      const there = { ...all, ladder: { ...all.ladder, shell: id }, map: { ...all.map, cells: {} } };
      expect(storyOwed(there)).toBe(`${id}-before`);
      expect(storyOwed(freed({ ...there, told: [`${id}-before` as StoryId] }))).toBe(`${id}-after`);
    }
    expect(storyOwed({ ...all, ladder: { ...all.ladder, shell: 'choronzon' }, map: { ...all.map, cells: {} } })).toBeNull();
  });

  it('waits for the Opening, for a session to end and for its report to be closed', () => {
    const s = freed(begun());
    expect(storyOwed({ ...s, openingSeen: false })).toBeNull();
    const focus = acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
    expect(storyOwed(focus)).toBeNull();
    const ended = acted(focus, { type: 'endFocus', at: 120_000 });
    expect(ended.report).not.toBeNull();
    expect(storyOwed(ended)).toBeNull();
    expect(storyOwed(acted(ended, { type: 'dismiss', at: 120_000 }))).toBe('propylaia-after');
  });

  it('lets what a freed hollow told and a Hero’s meeting be read again, and no other', () => {
    expect(mayReread(begun(), 'propylaia-after')).toBe(false);
    expect(mayReread(freed(begun()), 'propylaia-after')).toBe(true);
    expect(mayReread(freed(begun()), 'warrior-met')).toBe(false);
    expect(mayReread(acted(freed(begun()), { type: 'hearStory', at: 0 }, { type: 'hearStory', at: 0 }), 'warrior-met')).toBe(true);
  });
});

describe('the cards', () => {
  const after = (sessions: number, more: Partial<GameState> = {}): GameState => {
    const one = acted(begun(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }, { type: 'endFocus', at: 120_000 }, { type: 'dismiss', at: 120_000 });
    return { ...one, history: Array.from({ length: sessions }, () => one.history[0]!), ...more };
  };

  it('shows how to begin until the first session, and nothing during it', () => {
    expect(cardShown(begun())).toBe('focus');
    expect(cardShown(acted(begun(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }))).toBeNull();
  });

  it('shows what tending is for after the first session, then a breather while one waits, until one is taken or five sessions are done', () => {
    expect(cardShown(after(1, { banked: 300 }))).toBe('tend');
    expect(cardShown(after(2, { banked: null }))).toBeNull();
    expect(cardShown(after(2, { banked: 300 }))).toBe('breather');
    expect(cardShown(after(5, { banked: 300 }))).toBeNull();
    const taken = after(2, { banked: 300 });
    expect(cardShown({ ...taken, history: [...taken.history, { kind: 'breather', at: 0, seconds: 60 }] })).toBeNull();
  });

  it('shows how to swarm once the first hollow is freed, and never again', () => {
    expect(cardShown(freed(after(3)))).toBe('swarm');
    const s = freed(after(3));
    expect(cardShown({ ...s, ladder: { ...s.ladder, defeats: [...s.ladder.defeats, ...s.ladder.defeats] } })).toBeNull();
  });
});
