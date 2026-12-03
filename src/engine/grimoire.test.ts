import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, grimoireEntries, hasUnseen, initialState, reveal, type Action, type CellState, type GameState, type Variety } from './engine';
import { D } from './num';
import { startFocus } from './focus.test-helper';
import { edited, scenario } from './scenario.test-helper';

/** The appeared entries, in order: every entry but the Opening, which is always first (#85). */
const appeared = (s: GameState) => grimoireEntries(s).map((e) => e.concept).filter((c) => c !== 'Opening');

describe('the Grimoire', () => {
  it('has the Opening, seen, then Heart, Qliphoth, Element lock and Sanctum appeared, unseen, in a fresh game, and nothing else', () => {
    // Every first hive holds a locked qliphah and both sanctums in ring 2, within the map.
    expect(grimoireEntries(initialState())).toEqual([
      { concept: 'Opening', seen: true },
      { concept: 'Heart', seen: false },
      { concept: 'Qliphoth', seen: false },
      { concept: 'Element lock', seen: false },
      { concept: 'Sanctum', seen: false },
    ]);
  });

  describe('Element lock', () => {
    /** A fresh game whose hive is reshaped by `cell` before anything is revealed, as no generated hive is (`edited`). */
    const reshaped = (cell: (k: string, c: CellState) => CellState): GameState =>
      scenario(
        edited((s) => ({
          ...s,
          hive: { ...s.hive, cells: Object.fromEntries(Object.entries(s.hive.cells).map(([k, c]) => [k, cell(k, c)])) },
          grimoire: { appeared: ['Heart', 'Qliphoth'], seen: [] },
        })),
      );
    const unlocked = (_: string, c: CellState): CellState => (c.kind === 'sealed' ? { ...c, lock: null } : c);

    it('does not appear while no locked qliphah lies within the map', () => {
      expect(appeared(reveal(reshaped(unlocked)))).toEqual(['Heart', 'Qliphoth', 'Sanctum']);
    });

    it('does not appear for a locked qliphah beyond the arc’s radius', () => {
      const beyond = reshaped((k, c) =>
        k === '3,0' ? { kind: 'sealed', sanctum: null, resistance: D(1e11), lock: 'Water' } : unlocked(k, c),
      );
      expect(appeared(reveal(beyond))).toEqual(['Heart', 'Qliphoth', 'Sanctum']);
    });

    it('appears with the first locked qliphah within the map', () => {
      const one = reshaped((k, c) => (k === '0,2' && c.kind === 'sealed' ? { ...c, lock: 'Earth' } : unlocked(k, c)));
      expect(appeared(reveal(one))).toEqual(['Heart', 'Qliphoth', 'Element lock', 'Sanctum']);
    });
  });

  const A = { q: 1, r: 0 };
  const B = { q: 2, r: 0 };
  const place = (variety: Variety, cell: typeof A): Action => ({ type: 'place', variety, cell, at: 0 });
  const run = (s: GameState, ...actions: Action[]): GameState => actions.reduce(apply, s);
  /** Sol on B behind Luna on A: routed, tinted Water at the Heart, Samekh active, Tide fixed in focus. */
  const lunaPuzzle = () => run(initialState(), place('Sol', B), place('Luna', A));
  /** A visible focus session of `seconds` on `s`, ended and dismissed back to tending. */
  const focusFor = (s: GameState, seconds: number) => {
    const ended = apply(advance(startFocus(s, 0), seconds, 'focus'), { type: 'endFocus', at: seconds * 1000 });
    return apply(ended, { type: 'dismiss', at: seconds * 1000 });
  };

  it('reveals Sun on the first placement of a ☉ glyph, and Moon on the first ☽', () => {
    const sun = apply(initialState(), { type: 'place', variety: 'Sol', cell: B, at: 0 });
    expect(appeared(sun)).toEqual(['Heart', 'Qliphoth', 'Element lock', 'Sanctum', 'Sun']);
    const moon = apply(sun, { type: 'place', variety: 'Luna', cell: A, at: 0 });
    expect(appeared(moon)).toContain('Moon');
  });

  it('never removes an entry once revealed', () => {
    const placed = apply(initialState(), { type: 'place', variety: 'Sol', cell: B, at: 0 });
    const removed = apply(placed, { type: 'remove', cell: B, at: 0 });
    expect(appeared(removed)).toContain('Sun');
  });

  it('reveals Route on the first source whose qi reaches the Heart, not on a stranded one', () => {
    const stranded = run(initialState(), place('Sol', B));
    expect(appeared(stranded)).not.toContain('Route');
    expect(appeared(run(initialState(), place('Sol', A)))).toContain('Route');
  });

  it('reveals Paths on the first active path, with no Tint while the qi arrives raw', () => {
    // Sol on A routes raw; Luna behind it on B joins its component: Samekh.
    const s = run(initialState(), place('Sol', A), place('Luna', B));
    expect(appeared(s)).toContain('Paths');
    expect(appeared(s)).not.toContain('Tint');
  });

  it('reveals the Tree with Paths, and in a save where Paths appeared before it, on the next reveal (#96)', () => {
    const s = run(initialState(), place('Sol', A), place('Luna', B));
    expect(appeared(s).slice(-3)).toEqual(['Paths', 'Tree', 'Samekh']);
    expect(appeared(run(initialState(), place('Sol', A)))).not.toContain('Tree');
    // An older save: Paths appeared, the Tree not, and no path active now.
    const older = scenario(edited((s) => ({ ...s, grimoire: { appeared: ['Heart', 'Paths'], seen: [] } })));
    expect(appeared(reveal(older))).toContain('Tree');
  });

  // The first fed Luna gives the hive its first target, so Conquest and Tithe appear with it.
  it('reveals Tint on the first tinted qi at the Heart', () => {
    expect(appeared(lunaPuzzle())).toEqual(['Heart', 'Qliphoth', 'Element lock', 'Sanctum', 'Conquest', 'Tithe', 'Sun', 'Moon', 'Route', 'Tint', 'Paths', 'Tree', 'Samekh']);
  });

  it('reveals Tide on the first Tide fixed in focus, through advance', () => {
    const focusing = startFocus(lunaPuzzle(), 0);
    expect(appeared(focusing)).not.toContain('Tide');
    expect(appeared(advance(focusing, 10, 'focus'))).toContain('Tide');
  });

  it('reveals Tide through advanceTo as well', () => {
    const focusing = advanceTo(startFocus(lunaPuzzle(), 0), 0);
    expect(appeared(advanceTo(focusing, 10_000))).toContain('Tide');
  });

  it('reveals Breather at the first session long enough to bank one: a timed plan as it begins', () => {
    expect(appeared(startFocus(initialState(), 0, 10))).toContain('Breather');
  });

  it('reveals Breather in an untimed session once it has run long enough to bank one', () => {
    const untimed = (s: GameState) => apply(s, { type: 'beginFocus', habit: s.habits[0]!.id, minutes: null, at: 0 });
    const begun = untimed(apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }));
    expect(appeared(begun)).not.toContain('Breather');
    expect(appeared(advance(begun, 599, 'focus'))).not.toContain('Breather');
    expect(appeared(advance(begun, 600, 'focus'))).toContain('Breather');
  });

  it('reveals Breather on the first breather banked, and keeps it once taken', () => {
    const begun = apply(apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 }), { type: 'beginFocus', habit: 'h1', minutes: null, at: 0 });
    const short = apply(apply(advance(begun, 60, 'focus'), { type: 'endFocus', at: 60_000 }), { type: 'dismiss', at: 60_000 });
    expect(appeared(short)).not.toContain('Breather');
    const banked = focusFor(initialState(), 600);
    expect(banked.banked).not.toBeNull();
    expect(appeared(banked)).toContain('Breather');
    const taken = apply(banked, { type: 'takeBreather', at: 700_000 });
    expect(taken.banked).toBeNull();
    expect(appeared(taken)).toContain('Breather');
  });

  it('reveals Away time with the first honesty report, and keeps it once answered', () => {
    let s = advanceTo(startFocus(initialState(), 0, 10), 0);
    s = apply(s, { type: 'hide', at: 0 });
    s = advanceTo(s, 5 * 60_000);
    expect(appeared(s)).not.toContain('Away time');
    s = advanceTo(s, 15 * 60_000);
    s = apply(apply(s, { type: 'show', at: 15 * 60_000 }), { type: 'endFocus', at: 15 * 60_000 });
    expect(s.honesty).not.toBeNull();
    expect(appeared(s)).toContain('Away time');
    expect(appeared(apply(s, { type: 'answerHonesty', working: true, at: 15 * 60_000 }))).toContain('Away time');
  });

  it('reveals the variety-to-come entry for ☉ at ☉ level 3, and for its levels 7 and 12', () => {
    // ☉ levels from all credited focus, by its own table (spec 14): level 3 at 5.5 hours, 7 at 34, 12 at 140.
    // The session is on no habit and no Hour, so only ☉ is credited.
    const begin = () => apply(initialState(), { type: 'beginFocus', habit: null, minutes: 180, hour: null, at: 0 });
    const at = (hours: number) => appeared(advance(begin(), hours * 3600, 'focus'));
    expect(at(5.4)).not.toContain('Sun 3');
    expect(at(5.5)).toContain('Sun 3');
    expect(at(5.5)).not.toContain('Moon 3');
    expect(at(5.5)).not.toContain('Sun 7');
    const late = (s: GameState, hours: number) => advance(s, hours * 3600, 'focus');
    let s = late(begin(), 5.5);
    for (const [level, hours] of [[7, 28.5], [12, 106]] as const) {
      expect(appeared(s)).not.toContain(`Sun ${level}`);
      s = late(s, hours);
      expect(appeared(s)).toContain(`Sun ${level}`);
    }
  });

  it('reveals each entry once, in the order it appeared', () => {
    const s = advance(startFocus(lunaPuzzle(), 0), 60, 'focus');
    const concepts = appeared(advance(s, 60, 'focus'));
    expect(new Set(concepts).size).toBe(concepts.length);
  });

  it('returns the very same state when an action changes nothing', () => {
    const s = initialState();
    expect(apply(s, { type: 'dismiss', at: 0 })).toBe(s);
  });

  describe('markSeen', () => {
    it('marks an opened entry as seen; the unseen dot clears once every appeared entry is', () => {
      let s = run(initialState(), place('Sol', B));
      expect(hasUnseen(s)).toBe(true);
      s = apply(s, { type: 'markSeen', concept: 'Heart', at: 0 });
      expect(grimoireEntries(s).find((e) => e.concept === 'Heart')).toEqual({ concept: 'Heart', seen: true });
      s = apply(s, { type: 'markSeen', concept: 'Qliphoth', at: 0 });
      s = apply(s, { type: 'markSeen', concept: 'Element lock', at: 0 });
      s = apply(s, { type: 'markSeen', concept: 'Sanctum', at: 0 });
      expect(hasUnseen(s)).toBe(true);
      s = apply(s, { type: 'markSeen', concept: 'Sun', at: 0 });
      expect(hasUnseen(s)).toBe(false);
      // A new concept brings the dot back.
      s = run(s, place('Luna', A));
      expect(hasUnseen(s)).toBe(true);
    });

    it('works in any mode, and ignores an entry not yet appeared or already seen', () => {
      const focusing = startFocus(initialState(), 0);
      // A 25-minute session discloses the Breather too (#91).
      const opened = (['Heart', 'Qliphoth', 'Element lock', 'Sanctum', 'Breather'] as const).reduce((s, concept) => apply(s, { type: 'markSeen', concept, at: 0 }), focusing);
      expect(hasUnseen(opened)).toBe(false);
      const s = initialState();
      expect(apply(s, { type: 'markSeen', concept: 'Tide', at: 0 })).toBe(s);
      const seen = apply(s, { type: 'markSeen', concept: 'Heart', at: 0 });
      expect(apply(seen, { type: 'markSeen', concept: 'Heart', at: 0 })).toBe(seen);
    });
  });
});
