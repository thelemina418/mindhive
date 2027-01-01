/** The story's telling and the tutorial's cards (spec 10, The story, The cards; ADR 0042): what is owed when, each told once. */
import { describe, expect, it } from 'vitest';
import { acted } from './cadence.test-helper';
import { advanceTo, cardShown, hallOwed, heartOf, initialState, mayReread, permits, queenWaits, shellOf, showsComb, storyOwed, TUNING, type GameState } from './engine';
import { PAIRS } from './ability-state';
import { D } from './num';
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
    expect(hallOwed(met)).toBe('crossroads');
    const home = acted(met, { type: 'hearStory', at: 0 });
    expect(home.told).toEqual(['propylaia-after', 'crossroads']);
    expect([hallOwed(home), permits(home, { type: 'hearStory' }) === true]).toEqual([null, false]);
  });

  it('tells what the crossroads are to a hive past the Gate already, and to none before it or in a session', () => {
    expect(hallOwed(begun())).toBeNull();
    const past = acted(freed(begun()), { type: 'hearStory', at: 0 }, { type: 'hearStory', at: 0 });
    expect(hallOwed(acted(past, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }))).toBeNull();
    expect([mayReread(past, 'crossroads'), mayReread(acted(past, { type: 'hearStory', at: 0 }), 'crossroads')]).toEqual([false, true]);
  });

  it('tells of the old comb once it is restored, after what the crossroads are, and to a save that had the slot before', () => {
    const past = acted(freed(begun()), { type: 'hearStory', at: 0 }, { type: 'hearStory', at: 0 });
    const both: GameState = { ...past, second: { hive: null, swapsAt: 'fall', slot: 0 } };
    expect(hallOwed(both)).toBe('crossroads');
    const home = acted(both, { type: 'hearStory', at: 0 });
    expect([hallOwed(home), mayReread(home, 'comb')]).toEqual(['comb', false]);
    const told = acted(home, { type: 'hearStory', at: 0 });
    expect([hallOwed(told), mayReread(told, 'comb')]).toEqual([null, true]);
  });

  it('shows the old comb from the second hollow freed, or once the jelly covers it', () => {
    const one = freed(begun());
    const two: GameState = { ...one, ladder: { ...one.ladder, defeats: [...one.ladder.defeats, { ...one.ladder.defeats[0]!, shell: 'lilith' }] } };
    const with45 = (s: GameState): GameState => ({ ...s, jelly: D(TUNING.second.price) });
    expect([one, with45(one), two, begun()].map(showsComb)).toEqual([false, true, true, false]);
    expect(showsComb({ ...two, second: { hive: null, swapsAt: 'fall', slot: 0 } })).toBe(false);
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
    // What the honey covers is bought first.
    expect(cardShown(begun())).toBe('raise');
    expect(cardShown({ ...begun(), honey: D(60) })).toBe('focus');
    expect(cardShown(acted(begun(), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }))).toBeNull();
  });

  it('shows what tending is for after the first session, then a breather while one waits, until one is taken or five sessions are done', () => {
    expect(cardShown(after(1, { banked: 300, honey: D(1e4) }))).toBe('tend');
    expect(cardShown(after(2, { banked: null }))).toBeNull();
    expect(cardShown(after(2, { banked: 300, honey: D(1) }))).toBe('breather');
    // Honey to spend comes first: a breather earned never takes its card's place.
    expect(cardShown(after(2, { banked: 300, honey: D(1e4) }))).toBe('tend');
    expect(cardShown(after(5, { banked: 300 }))).toBeNull();
    const taken = after(2, { banked: 300 });
    expect(cardShown({ ...taken, history: [...taken.history, { kind: 'breather', at: 0, seconds: 60 }] })).toBeNull();
  });

  it('shows none while the honesty report waits, whose session isn’t counted until it is answered', () => {
    const owed = after(1, { banked: 300, honey: D(1e4), honesty: { seconds: 3600, planets: { Sun: 3600 } } });
    expect(cardShown(owed)).toBeNull();
    const answered = acted(owed, { type: 'answerHonesty', working: false, at: 200_000 });
    expect([answered.honesty, cardShown(answered)]).toEqual([null, 'tend']);
  });

  it('sends the player back to their work once the first honey is spent (#681)', () => {
    expect(cardShown(after(1, { honey: D(1) }))).toBe('again');
    expect(cardShown(after(2, { honey: D(1), banked: null }))).toBeNull();
  });

  it('asks for the first royal jelly to be given, before Galleria’s first session as after it, until some is (#681)', () => {
    const landed = acted({ ...freed(after(3)), jelly: D(15), told: ['propylaia-before', 'propylaia-after', 'warrior-met', 'crossroads'] }, { type: 'swarm', at: 200_000 });
    expect(landed.ladder.shell).toBe('lilith');
    expect(cardShown(landed)).toBe('queen');
    expect(cardShown({ ...landed, jelly: D(1) })).not.toBe('queen');
    const given = acted(landed, { type: 'buyPower', power: 'Mars', at: 200_000 });
    // The Chandlery stands from the landing: what the next card asks for is its next level.
    expect(given.buildings.chandlery.level).toBe(1);
    expect(cardShown(given)).toBe('wax');
    expect(cardShown(acted({ ...given, honey: D(1e4) }, { type: 'raise', building: 'chandlery', at: 200_000 }))).toBeNull();
  });

  it('asks for the first Work once the Lodge allows one, after two sessions, until one is placed (#688)', () => {
    const lodge = (s: GameState, level: number): GameState => ({ ...s, buildings: { ...s.buildings, lodge: { ...s.buildings.lodge, level } } });
    expect(cardShown(lodge(after(1, { honey: D(1) }), 3))).toBe('again');
    expect(cardShown(lodge(after(2, { banked: 300, honey: D(1) }), 2))).toBe('breather');
    const may = lodge(after(2, { banked: 300 }), 3);
    expect(cardShown(may)).toBe('works');
    const cell = Object.keys(may.map.cells).find((c) => permits(may, { type: 'orderWork', cell: c, kind: 'granary' }) === true)!;
    expect(cardShown({ ...acted(may, { type: 'orderWork', cell, kind: 'granary', at: 200_000 }), honey: D(1) })).toBe('breather');
  });

  it('counts the powers the first royal jelly would raise, and none once any is given (#688)', () => {
    const s = { ...freed(after(3)), jelly: D(15) };
    expect([queenWaits(s), queenWaits({ ...s, jelly: D(9) }), queenWaits({ ...s, jelly: D(4) })]).toEqual([3, 1, 0]);
    expect(queenWaits(acted(s, { type: 'buyPower', power: 'Mars', at: 200_000 }))).toBe(0);
  });

  it('shows how to swarm once the first hollow is freed, and never again', () => {
    expect(cardShown(freed(after(3)))).toBe('swarm');
    const s = freed(after(3));
    expect(cardShown({ ...s, ladder: { ...s.ladder, defeats: [...s.ladder.defeats, ...s.ladder.defeats] } })).toBeNull();
  });

  it('tells of planet levels once, in the tending after the first is reached, or after the second session where the first reached it', () => {
    const lasted = (each: number, sessions: number): GameState => {
      const s = after(sessions);
      return { ...s, planetTime: { Sun: each * sessions, Moon: each * sessions }, history: s.history.map((h) => (h.kind === 'session' ? { ...h, credited: each } : h)) };
    };
    expect(cardShown({ ...lasted(1800, 1), honey: D(1e4) })).toBe('tend');
    expect(cardShown(lasted(1800, 2))).toBe('planets');
    expect(cardShown(lasted(1800, 3))).toBeNull();
    expect([2, 3, 4].map((n) => cardShown(lasted(600, n)))).toEqual([null, 'planets', null]);
  });

  /** A hive on `shell` for the first time, with none of `building`. */
  const on = (shell: 'lilith' | 'gamaliel' | 'samael', more: Partial<GameState> = {}): GameState => {
    const s = after(6);
    return { ...s, ladder: { ...s.ladder, shell, defeats: [{ shell: 'propylaia', vow: 0, credited: 0 }] }, map: { ...s.map, cells: {} }, ...more };
  };

  it.each([['wax', 'lilith', 'chandlery'], ['veiled', 'gamaliel', 'shrine'], ['pollen', 'samael', 'dance floor']] as const)('shows %s on %s until the %s is raised past the level it lands with, and never once that hollow has been freed', (card, shell, building) => {
    const s = on(shell);
    expect(cardShown({ ...s, buildings: { ...s.buildings, [building]: { level: 1 } } })).toBe(card);
    expect(cardShown({ ...s, buildings: { ...s.buildings, [building]: { level: 2 } } })).toBeNull();
    expect(cardShown({ ...s, buildings: { ...s.buildings, [building]: { level: 1 } }, ladder: { ...s.ladder, defeats: [...s.ladder.defeats, { shell, vow: 0, credited: 0 }] } })).toBeNull();
  });

  it('shows how to take an ability once the pollen covers the first one offered, until one is taken', () => {
    const s = on('samael');
    const offered = { ...s, buildings: { ...s.buildings, 'dance floor': { level: 2 }, armoury: { level: TUNING.abilities.level } } };
    expect(cardShown({ ...offered, pollen: D(TUNING.abilities.price - 1) })).toBeNull();
    const ready = { ...offered, pollen: D(2 * TUNING.abilities.price) };
    expect(cardShown(ready)).toBe('ability');
    expect(cardShown(acted(ready, { type: 'takeAbility', ability: PAIRS.armoury[0], at: 0 }))).toBeNull();
  });

  it('says what a stall is on the first hollow, while the Armoury is full and the honey is there to raise it', () => {
    const s = after(6);
    const still = { ...s, honey: D(1e6), hive: { ...s.hive, played: 5000, gained: null, lost: null } };
    const bare = { ...still, buildings: { ...still.buildings, armoury: { level: 0 } }, hive: { ...still.hive, trained: { ...still.hive.trained, soldiers: 0 } } };
    expect(cardShown(bare)).toBe('stalled');
    expect(cardShown(acted(bare, { type: 'raise', building: 'armoury', at: 120_000 }))).toBeNull();
    expect(cardShown({ ...bare, honey: D(0) })).toBeNull();
    expect(cardShown({ ...bare, hive: { ...bare.hive, gained: 4900 } })).toBeNull();
    expect(cardShown({ ...bare, ladder: { ...bare.ladder, defeats: [{ shell: 'propylaia', vow: 0, credited: 0 }] } })).toBeNull();
  });

});
