/** `permits` (#159): one engine answer to what the player may do now, the cadence and the action's own legality. */
import { describe, expect, it } from 'vitest';
import { apply, cellsWithin, initialState, isTargetable, keyOf, permits, reveal, signAffordable, SIGNS, type Action, type GameState, type Hex, type Intent, type Permit } from './engine';
import { away } from './focus';
import { D, ZERO } from './num';

const A: Hex = { q: 1, r: 0 };
const B: Hex = { q: 2, r: 0 };
/** Opened for the fixture: a free cell to place on and move to. */
const C: Hex = { q: 3, r: 0 };

const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
/** `s` as `apply` leaves it, every decan and Grimoire concept it shows revealed, so an action refused returns it unchanged. */
const settled = (s: GameState): GameState => apply(s, { type: 'setMute', on: s.mute, at: 0 });

/**
 * Tending with every action's representative intent legal where it can be:
 * in Albedo (so the signs open, #207), ☿ and ♀ unsealed, Sol on A and Luna on B with C free and allowance left
 * for it, no Conduit in the allowance, honey and royal jelly to spend, Aries I revealed,
 * a breather banked, a report shown, a habit, an unseen Grimoire entry, and
 * the Opening still to leave.
 */
function tending(): GameState {
  const s = initialState();
  const hive = { ...s.hive, maxRadius: 4, cells: { ...s.hive.cells, [keyOf(C)]: { kind: 'open' } as const }, allowance: { planets: { Sun: 3, Moon: 3 }, sigils: {} } };
  const opened = reveal({ ...s, hive, swarms: 1, unsealed: ['Mercury', 'Venus'], honey: D(1e12), royalJelly: D(1e6), revealedDecans: ['Aries I'], openingSeen: false });
  const laid = run(
    opened,
    { type: 'createHabit', name: 'Writing', planet: 'Mercury', at: 0 },
    { type: 'place', variety: 'Sol', cell: A, at: 0 },
    { type: 'place', variety: 'Luna', cell: B, at: 0 },
  );
  const report = run({ ...laid, banked: 300 }, { type: 'takeBreather', at: 0 }, { type: 'endBreather', at: 1000 }).report;
  return settled({ ...laid, banked: 300, report, grimoire: { appeared: ['Route'], seen: [] } });
}

const base = tending();
const habit = base.habits[0]!.id;
const free = C;
/** A qliphah to target that is not the target. */
const aim = cellsWithin(base.hive.maxRadius + 1).find((c) => isTargetable(base.hive, c) && keyOf(c) !== (base.hive.target && keyOf(base.hive.target)))!;
const sign = SIGNS.map((s) => s.name).find((s) => signAffordable(base, s))!;

const COLUMNS = {
  tending: base,
  focus: settled(apply(base, { type: 'beginFocus', habit, minutes: 25, at: 0 })),
  breather: settled(apply(base, { type: 'takeBreather', at: 0 })),
  bivouac: settled(apply(base, { type: 'swarm', at: 0 })),
  report: settled({ ...base, honesty: away(1200, ZERO, ZERO, null) }),
} satisfies Record<string, GameState>;

/** An expected answer: true, what it waits for, or refused. */
type Answer = 'ok' | 'focus' | 'breather' | 'bivouac' | 'report' | 'no';
const permit = (a: Answer): Permit => (a === 'ok' ? true : a === 'no' ? { refused: true } : { waits: a });

/** Every action type, its representative intent, and the answer in tending, focus, a breather, the bivouac and with a report owed. */
const TABLE: { readonly [T in Action['type']]: readonly [Extract<Intent, { type: T }>, Answer, Answer, Answer, Answer, Answer] } = {
  // Each row: the intent, then the answer in tending, focus, a breather, the bivouac and with a report owed.
  beginFocus: [{ type: 'beginFocus', habit, minutes: 25 }, 'ok', 'focus', 'breather', 'bivouac', 'report'],
  setPlan: [{ type: 'setPlan', length: 50 }, 'ok', 'focus', 'breather', 'bivouac', 'ok'],
  // The bivouac is in tending, so nothing runs there to end, pause or answer.
  endFocus: [{ type: 'endFocus' }, 'no', 'ok', 'no', 'no', 'no'],
  pause: [{ type: 'pause' }, 'no', 'ok', 'no', 'no', 'no'],
  resume: [{ type: 'resume' }, 'no', 'no', 'no', 'no', 'no'],
  answerHonesty: [{ type: 'answerHonesty', working: true }, 'no', 'no', 'no', 'no', 'ok'],
  // Beginning focus or a breather, or swarming, clears the report.
  dismiss: [{ type: 'dismiss' }, 'ok', 'no', 'no', 'no', 'report'],
  // A breather taken is no longer banked.
  takeBreather: [{ type: 'takeBreather' }, 'ok', 'focus', 'no', 'bivouac', 'report'],
  skipBreather: [{ type: 'skipBreather' }, 'ok', 'focus', 'no', 'bivouac', 'report'],
  endBreather: [{ type: 'endBreather' }, 'no', 'no', 'ok', 'no', 'no'],
  markSeen: [{ type: 'markSeen', concept: 'Route' }, 'ok', 'ok', 'ok', 'ok', 'ok'],
  createHabit: [{ type: 'createHabit', name: 'Reading', planet: 'Venus' }, 'ok', 'ok', 'ok', 'ok', 'ok'],
  renameHabit: [{ type: 'renameHabit', habit, name: 'Drafting' }, 'ok', 'ok', 'ok', 'ok', 'ok'],
  // The practice changes only in the bivouac.
  reattune: [{ type: 'reattune', habit, planet: 'Venus' }, 'no', 'no', 'no', 'ok', 'no'],
  setIntention: [{ type: 'setIntention', habit, minutes: 30 }, 'ok', 'ok', 'ok', 'ok', 'ok'],
  archiveHabit: [{ type: 'archiveHabit', habit }, 'ok', 'ok', 'ok', 'ok', 'ok'],
  // Not archived, so nothing to restore.
  restoreHabit: [{ type: 'restoreHabit', habit }, 'no', 'no', 'no', 'no', 'no'],
  hide: [{ type: 'hide' }, 'ok', 'ok', 'ok', 'ok', 'ok'],
  show: [{ type: 'show' }, 'ok', 'ok', 'ok', 'ok', 'ok'],
  // The bivouac holds the next hive, unfurnished: C is not free there, and there is nothing to move.
  place: [{ type: 'place', variety: 'Sol', cell: free }, 'ok', 'focus', 'breather', 'no', 'ok'],
  // No Conduit in the allowance, in any column.
  placeSigil: [{ type: 'placeSigil', sigil: 'Conduit', cell: free }, 'no', 'no', 'no', 'no', 'no'],
  move: [{ type: 'move', from: A, to: free }, 'ok', 'focus', 'breather', 'no', 'ok'],
  swap: [{ type: 'swap', a: A, b: B }, 'ok', 'focus', 'breather', 'no', 'ok'],
  remove: [{ type: 'remove', cell: A }, 'ok', 'focus', 'breather', 'no', 'ok'],
  target: [{ type: 'target', cell: aim }, 'ok', 'focus', 'breather', 'bivouac', 'report'],
  // Swarming leaves no honey, so neither is affordable in the bivouac.
  buyElement: [{ type: 'buyElement', element: 'Raw', max: false }, 'ok', 'focus', 'breather', 'no', 'report'],
  buySign: [{ type: 'buySign', sign, max: false }, 'ok', 'focus', 'breather', 'no', 'report'],
  buyDecan: [{ type: 'buyDecan', decan: 'Aries I', max: false }, 'ok', 'focus', 'breather', 'no', 'report'],
  // The Queen row is spent in the bivouac and nowhere else.
  buyQueen: [{ type: 'buyQueen', item: 'multiplier', max: false }, 'no', 'no', 'no', 'ok', 'no'],
  buyCheapestDecans: [{ type: 'buyCheapestDecans' }, 'ok', 'focus', 'breather', 'bivouac', 'report'],
  swarm: [{ type: 'swarm' }, 'ok', 'focus', 'breather', 'bivouac', 'report'],
  found: [{ type: 'found' }, 'no', 'no', 'no', 'ok', 'no'],
  // Vows are taken and set aside in the bivouac and nowhere else (spec 17).
  setVow: [{ type: 'setVow', vow: 'Weight', taken: true }, 'no', 'no', 'no', 'ok', 'no'],
  // The standing settings are open in the bivouac (ADR 0010). Each row sets a value other than the one held.
  setAutoBuy: [{ type: 'setAutoBuy', on: false }, 'ok', 'focus', 'breather', 'ok', 'report'],
  setAutoSwarm: [{ type: 'setAutoSwarm', setting: { on: true, threshold: D(100) } }, 'ok', 'focus', 'breather', 'ok', 'report'],
  setTithe: [{ type: 'setTithe', tithe: 'Heavy' }, 'ok', 'focus', 'breather', 'ok', 'report'],
  setOverrun: [{ type: 'setOverrun', on: false }, 'ok', 'ok', 'ok', 'ok', 'ok'],
  setMute: [{ type: 'setMute', on: true }, 'ok', 'ok', 'ok', 'ok', 'ok'],
  // No Stone made, so no finale to leave.
  seeFinale: [{ type: 'seeFinale' }, 'no', 'no', 'no', 'no', 'no'],
  seeOpening: [{ type: 'seeOpening' }, 'ok', 'ok', 'ok', 'ok', 'ok'],
};

const ROWS = Object.values(TABLE).flatMap(([intent, ...answers]) =>
  Object.entries(COLUMNS).map(([column, state], i) => ({ type: intent.type, column, intent, state, answer: answers[i]! })),
);

describe('permits', () => {
  it('the columns are the states they are named for', () => {
    expect(COLUMNS.focus.session.mode).toBe('focus');
    expect(COLUMNS.breather.session.mode).toBe('breather');
    expect(COLUMNS.bivouac.bivouac).toBe(true);
    expect(sign).toBeDefined();
    expect(aim).toBeDefined();
  });

  it.each(ROWS)('$type in $column: $answer', ({ intent, state, answer }) => {
    expect(permits(state, intent)).toEqual(permit(answer));
  });

  it.each(ROWS)('apply acts on $type in $column only when permitted', ({ intent, state, answer }) => {
    const applied = apply(state, { ...intent, at: 2000 } as Action);
    if (answer === 'ok') expect(applied).not.toBe(state);
    else expect(applied).toBe(state);
  });

  it('resume in a paused session', () => {
    const paused = apply(COLUMNS.focus, { type: 'pause', at: 0 });
    expect(permits(paused, { type: 'resume' })).toBe(true);
    expect(permits(paused, { type: 'pause' })).toEqual({ refused: true });
  });

  it('a setting set to the value it holds is permitted, and changes nothing', () => {
    expect(permits(base, { type: 'setAutoBuy', on: base.autoBuy })).toBe(true);
    expect(apply(base, { type: 'setAutoBuy', on: base.autoBuy, at: 0 })).toBe(base);
  });
});

describe('a refusal', () => {
  it('a cell that is not free: placing on a glyph', () => {
    expect(permits(base, { type: 'place', variety: 'Sol', cell: B })).toEqual({ refused: true });
    expect(permits(base, { type: 'move', from: A, to: B })).toEqual({ refused: true });
  });

  it('an unaffordable sign', () => {
    expect(permits({ ...base, honey: ZERO }, { type: 'buySign', sign, max: false })).toEqual({ refused: true });
  });

  it('no allowance left', () => {
    const spent = { ...base, hive: { ...base.hive, allowance: { ...base.hive.allowance, planets: { ...base.hive.allowance.planets, Sun: 1 } } } };
    expect(permits(spent, { type: 'place', variety: 'Sol', cell: free })).toEqual({ refused: true });
  });

  it('a cell that is not targetable', () => {
    expect(permits(base, { type: 'target', cell: A })).toEqual({ refused: true });
  });
});

describe('auto-buy (#159)', () => {
  it('waits outside tending, except in the bivouac', () => {
    for (const column of ['focus', 'breather', 'report'] as const) {
      const s = { ...COLUMNS[column], autoBuy: false };
      expect(apply(s, { type: 'setAutoBuy', on: true, at: 0 }).autoBuy).toBe(false);
    }
    for (const column of ['tending', 'bivouac'] as const) {
      expect(apply({ ...COLUMNS[column], autoBuy: false }, { type: 'setAutoBuy', on: true, at: 0 }).autoBuy).toBe(true);
    }
  });
});
