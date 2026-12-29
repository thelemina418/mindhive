/** The story's telling and the tutorial's cards (spec 10, The story, The cards; ADR 0042): what is owed when, each told once. */
import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { advanceTo, cardShown, heartOf, initialState, mayReread, permits, shellOf, storyOwed, type GameState } from './engine';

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
    expect(storyOwed(heard)).toBeNull();
    expect(permits(heard, { type: 'hearStory' })).not.toBe(true);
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

  it('lets what a freed hollow told be read again, and no other', () => {
    expect(mayReread(begun(), 'propylaia-after')).toBe(false);
    expect(mayReread(freed(begun()), 'propylaia-after')).toBe(true);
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
